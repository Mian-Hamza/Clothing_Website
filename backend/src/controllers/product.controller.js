
import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { parsePagination, escapeLike } from "../utils/helpers.js";

const SORTS = {
  newest: "p.created_at DESC",
  price_asc: "p.price ASC",
  price_desc: "p.price DESC",
  name: "p.name ASC",
};

// GET /api/products?category=men&search=linen&min_price=1000&max_price=9000&size=M&featured=true&sort=price_asc&page=1&limit=12
// Returns one row per product AND colour, so every colour of a product gets its own card.
export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const where = ["p.is_active = TRUE"];
  const params = [];

  const add = (v) => {
    params.push(v);
    return `$${params.length}`;
  };

  if (req.query.category) {
    where.push(`cat.slug = ${add(String(req.query.category))}`);
  }

  if (req.query.search) {
    const ph = add(`%${escapeLike(String(req.query.search).slice(0, 80))}%`);
    where.push(
      `(p.name ILIKE ${ph} OR p.description ILIKE ${ph} OR p.fabric ILIKE ${ph})`
    );
  }

  const min = Number(req.query.min_price);
  const max = Number(req.query.max_price);

  if (req.query.min_price && Number.isFinite(min)) {
    where.push(`p.price >= ${add(min)}`);
  }

  if (req.query.max_price && Number.isFinite(max)) {
    where.push(`p.price <= ${add(max)}`);
  }

  if (req.query.featured === "true") {
    where.push("p.is_featured = TRUE");
  }

  // The size must be in stock in THIS colour.
  if (req.query.size) {
    where.push(
      `EXISTS (
        SELECT 1
          FROM product_variants v
         WHERE v.product_id = p.id
           AND v.is_active
           AND v.stock > 0
           AND v.size = ${add(String(req.query.size))}
           AND (col.color IS NULL OR v.color = col.color)
      )`
    );
  }

  const orderBy = SORTS[req.query.sort] || SORTS.newest;
  const limitPh = add(limit);
  const offsetPh = add(offset);

  const { rows } = await query(
    `WITH col AS (
       SELECT v.product_id, v.color,
              (ARRAY_AGG(v.color_hex ORDER BY (v.color_hex IS NULL), v.id))[1] AS color_hex,
              SUM(v.stock)::int AS stock,
              MIN(v.id) AS first_variant_id
         FROM product_variants v
        WHERE v.is_active
        GROUP BY v.product_id, v.color
     )
     SELECT p.id, p.name, p.slug, p.price, p.compare_at_price, p.fabric, p.fit_type,
            p.garment_category, p.tryon_enabled, p.is_featured,
            cat.name AS category_name, cat.slug AS category_slug,
            col.color, col.color_hex,

            -- Photo of this colour first, then shared photos, then anything.
            (SELECT i.url
               FROM product_images i
              WHERE i.product_id = p.id
              ORDER BY CASE
                         WHEN lower(i.color) = lower(col.color) THEN 0
                         WHEN i.color IS NULL THEN 1
                         ELSE 2
                       END,
                       i.is_primary DESC, i.sort_order, i.id
              LIMIT 1) AS image_url,

            -- Every photo of this colour, then shared photos: for the card's image slider (max 6).
            COALESCE(
              (SELECT json_agg(
                        x.url
                        ORDER BY x.rk, x.is_primary DESC, x.sort_order, x.id
                      )
                 FROM (
                   SELECT i.url, i.is_primary, i.sort_order, i.id,
                          CASE
                            WHEN lower(i.color) = lower(col.color) THEN 0
                            ELSE 1
                          END AS rk
                     FROM product_images i
                    WHERE i.product_id = p.id
                      AND (
                        col.color IS NULL
                        OR i.color IS NULL
                        OR lower(i.color) = lower(col.color)
                      )
                    ORDER BY rk, i.is_primary DESC, i.sort_order, i.id
                    LIMIT 20
                 ) x),
              '[]'::json
            ) AS images,

            COALESCE(col.stock, 0) AS total_stock,

            COALESCE(
              (SELECT json_agg(
                        json_build_object(
                          'name', c2.color,
                          'hex', c2.color_hex,
                          'in_stock', c2.stock > 0
                        )
                        ORDER BY c2.first_variant_id
                      )
                 FROM col c2
                WHERE c2.product_id = p.id),
              '[]'::json
            ) AS colors,

            COALESCE(
              (SELECT ROUND(AVG(r.rating)::numeric, 1)
                 FROM reviews r
                WHERE r.product_id = p.id
                  AND NOT r.is_hidden),
              0
            )::float AS rating_avg,

            (SELECT COUNT(*)::int
               FROM reviews r
              WHERE r.product_id = p.id
                AND NOT r.is_hidden) AS rating_count,

            COUNT(*) OVER()::int AS total_count

       FROM products p
       LEFT JOIN categories cat ON cat.id = p.category_id
       LEFT JOIN col ON col.product_id = p.id

      WHERE ${where.join(" AND ")}

      ORDER BY ${orderBy}, p.id, COALESCE(col.first_variant_id, 0)
      LIMIT ${limitPh} OFFSET ${offsetPh}`,
    params
  );

  const total = rows[0]?.total_count ?? 0;
  const products = rows.map(({ total_count, ...p }) => p);

  res.json({
    products,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// Shared loader: images, variants, size chart for one product row.
export const loadProductDetails = async (product) => {
  const [images, variants, ownChart] = await Promise.all([
    query(
      `SELECT id, url, alt_text, color, is_primary, sort_order
         FROM product_images
        WHERE product_id = $1
        ORDER BY is_primary DESC, sort_order, id`,
      [product.id]
    ),

    query(
      `SELECT id, size, color, color_hex, sku, stock, price_override
         FROM product_variants
        WHERE product_id = $1 AND is_active = TRUE
        ORDER BY id`,
      [product.id]
    ),

    query(
      `SELECT size_label, chest_cm, waist_cm, hip_cm, shoulder_cm,
              sleeve_cm, length_cm, inseam_cm
         FROM size_charts
        WHERE product_id = $1
        ORDER BY sort_order, id`,
      [product.id]
    ),
  ]);

  let sizeChart = ownChart.rows;

  if (sizeChart.length === 0 && product.category_id) {
    const fallback = await query(
      `SELECT size_label, chest_cm, waist_cm, hip_cm, shoulder_cm,
              sleeve_cm, length_cm, inseam_cm
         FROM size_charts
        WHERE category_id = $1 AND product_id IS NULL
        ORDER BY sort_order, id`,
      [product.category_id]
    );

    sizeChart = fallback.rows;
  }

  return {
    ...product,
    images: images.rows,
    variants: variants.rows,
    size_chart: sizeChart,
  };
};

// GET /api/products/:slug
export const getProductBySlug = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.slug = $1 AND p.is_active = TRUE`,
    [req.params.slug]
  );

  if (!rows[0]) {
    throw new HttpError(404, "Product not found");
  }

  res.json({
    product: await loadProductDetails(rows[0]),
  });
});
