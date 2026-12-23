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
export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const where = ["p.is_active = TRUE"];
  const params = [];
  const add = (v) => {
    params.push(v);
    return `$${params.length}`;
  };

  if (req.query.category) where.push(`c.slug = ${add(String(req.query.category))}`);

  if (req.query.search) {
    const ph = add(`%${escapeLike(String(req.query.search).slice(0, 80))}%`);
    where.push(`(p.name ILIKE ${ph} OR p.description ILIKE ${ph} OR p.fabric ILIKE ${ph})`);
  }

  const min = Number(req.query.min_price);
  const max = Number(req.query.max_price);
  if (req.query.min_price && Number.isFinite(min)) where.push(`p.price >= ${add(min)}`);
  if (req.query.max_price && Number.isFinite(max)) where.push(`p.price <= ${add(max)}`);

  if (req.query.featured === "true") where.push("p.is_featured = TRUE");

  if (req.query.size) {
    where.push(
      `EXISTS (SELECT 1 FROM product_variants v
                WHERE v.product_id = p.id AND v.is_active AND v.stock > 0
                  AND v.size = ${add(String(req.query.size))})`
    );
  }

  const orderBy = SORTS[req.query.sort] || SORTS.newest;
  const limitPh = add(limit);
  const offsetPh = add(offset);

  const { rows } = await query(
    `SELECT p.id, p.name, p.slug, p.price, p.compare_at_price, p.fabric, p.fit_type,
            p.garment_category, p.tryon_enabled, p.is_featured,
            c.name AS category_name, c.slug AS category_slug,
            (SELECT url FROM product_images i WHERE i.product_id = p.id
              ORDER BY i.is_primary DESC, i.sort_order, i.id LIMIT 1) AS image_url,
            (SELECT url FROM product_images i WHERE i.product_id = p.id
              ORDER BY i.is_primary DESC, i.sort_order, i.id OFFSET 1 LIMIT 1) AS hover_image_url,
            COALESCE((SELECT SUM(v.stock) FROM product_variants v
                       WHERE v.product_id = p.id AND v.is_active), 0)::int AS total_stock,
            COALESCE((SELECT json_agg(DISTINCT v.color) FROM product_variants v
                       WHERE v.product_id = p.id AND v.is_active), '[]'::json) AS colors,
                                   COALESCE((SELECT ROUND(AVG(r.rating)::numeric, 1) FROM reviews r
                       WHERE r.product_id = p.id AND NOT r.is_hidden), 0)::float AS rating_avg,
            (SELECT COUNT(*)::int FROM reviews r WHERE r.product_id = p.id AND NOT r.is_hidden) AS rating_count,
            COUNT(*) OVER()::int AS total_count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${where.join(" AND ")}
      ORDER BY ${orderBy}
      LIMIT ${limitPh} OFFSET ${offsetPh}`,
    params
  );

  const total = rows[0]?.total_count ?? 0;
  const products = rows.map(({ total_count, ...p }) => p);

  res.json({
    products,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// Shared loader: images, variants, size chart for one product row
export const loadProductDetails = async (product) => {
  const [images, variants, ownChart] = await Promise.all([
        query(
      `SELECT id, url, alt_text, color, is_primary, sort_order FROM product_images
        WHERE product_id = $1 ORDER BY is_primary DESC, sort_order, id`,
      [product.id]
    ),
    query(
            `SELECT id, size, color, color_hex, sku, stock, price_override FROM product_variants
        WHERE product_id = $1 AND is_active = TRUE ORDER BY id`,
      [product.id]
    ),
    query(
      `SELECT size_label, chest_cm, waist_cm, hip_cm, shoulder_cm, sleeve_cm, length_cm, inseam_cm
         FROM size_charts WHERE product_id = $1 ORDER BY sort_order, id`,
      [product.id]
    ),
  ]);

  let sizeChart = ownChart.rows;
  if (sizeChart.length === 0 && product.category_id) {
    const fallback = await query(
      `SELECT size_label, chest_cm, waist_cm, hip_cm, shoulder_cm, sleeve_cm, length_cm, inseam_cm
         FROM size_charts WHERE category_id = $1 AND product_id IS NULL ORDER BY sort_order, id`,
      [product.category_id]
    );
    sizeChart = fallback.rows;
  }

  return { ...product, images: images.rows, variants: variants.rows, size_chart: sizeChart };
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
  if (!rows[0]) throw new HttpError(404, "Product not found");
  res.json({ product: await loadProductDetails(rows[0]) });
});