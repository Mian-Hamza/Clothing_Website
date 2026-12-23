import { pool, query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { cleanString } from "../utils/validators.js";
import { parseId, parsePagination, slugify, uniqueSlug, escapeLike } from "../utils/helpers.js";
import { loadProductDetails } from "./product.controller.js";

const FIT_TYPES = ["slim", "regular", "relaxed", "oversized"];
const GARMENTS = ["upper_body", "lower_body", "dress", "accessory"];

// ---------- validation helpers ----------
const num = (v, label, { min = 0, max = 10_000_000 } = {}) => {
  const n = Number(v);
  if (v === "" || v === null || !Number.isFinite(n) || n < min || n > max) {
    throw new HttpError(400, `Invalid ${label}`);
  }
  return Math.round(n * 100) / 100;
};
const bool = (v) => v === true || v === "true";

const parseProductBody = (b, partial = false) => {
  const out = {};

  if (!partial || b.name !== undefined) {
    const name = cleanString(b.name, 200);
    if (name.length < 2) throw new HttpError(400, "Product name is required");
    out.name = name;
  }
  if (!partial || b.price !== undefined) out.price = num(b.price, "price");

  if (b.compare_at_price !== undefined) {
    out.compare_at_price =
      b.compare_at_price === null || b.compare_at_price === ""
        ? null
        : num(b.compare_at_price, "compare-at price");
  }
  if (b.description !== undefined) out.description = cleanString(b.description, 5000) || null;
  if (b.fabric !== undefined) out.fabric = cleanString(b.fabric, 150) || null;
    if (b.care !== undefined) out.care = cleanString(b.care, 3000) || null;

  if (b.fit_type !== undefined) {
    if (!FIT_TYPES.includes(b.fit_type)) throw new HttpError(400, "Invalid fit type");
    out.fit_type = b.fit_type;
  }
  if (b.garment_category !== undefined) {
    if (!GARMENTS.includes(b.garment_category)) throw new HttpError(400, "Invalid garment category");
    out.garment_category = b.garment_category;
  }
  if (b.category_id !== undefined) {
    out.category_id = b.category_id === null || b.category_id === "" ? null : parseId(b.category_id, "category");
  }
  for (const flag of ["tryon_enabled", "is_featured", "is_active"]) {
    if (b[flag] !== undefined) out[flag] = bool(b[flag]);
  }
  return out;
};

const parseImages = (list) => {
  if (!Array.isArray(list)) throw new HttpError(400, "images must be an array");
  if (list.length > 12) throw new HttpError(400, "Maximum 12 images per product");
  const images = list.map((img, i) => {
    const url = cleanString(img.url, 500);
    if (!(url.startsWith("/uploads/") || url.startsWith("https://"))) {
      throw new HttpError(400, "Invalid image URL");
    }
        return {
      url,
      alt_text: cleanString(img.alt_text, 200) || null,
      color: cleanString(img.color, 50) || null,
      is_primary: bool(img.is_primary),
      sort_order: i,
    };
  });
  if (images.length && !images.some((i) => i.is_primary)) images[0].is_primary = true;
  // only one primary
  let seen = false;
  images.forEach((i) => {
    if (i.is_primary && seen) i.is_primary = false;
    if (i.is_primary) seen = true;
  });
  return images;
};

const HEX = /^#[0-9a-fA-F]{6}$/;

const parseVariants = (list) => {
  if (!Array.isArray(list)) throw new HttpError(400, "variants must be an array");
  const seen = new Set();
  return list.map((v) => {
    const size = cleanString(v.size, 20);
    const color = cleanString(v.color, 50) || "Default";
    if (!size) throw new HttpError(400, "Every variant needs a size");
    const key = `${size}|${color}`;
    if (seen.has(key)) throw new HttpError(400, `Duplicate variant: ${size} / ${color}`);
    seen.add(key);
    return {
      size,
      color,
            color_hex: HEX.test(String(v.color_hex || "").trim()) ? String(v.color_hex).trim().toUpperCase() : null,
      sku: cleanString(v.sku, 60) || null,
      stock: Math.floor(num(v.stock ?? 0, "stock", { max: 100000 })),
      price_override:
        v.price_override === undefined || v.price_override === null || v.price_override === ""
          ? null
          : num(v.price_override, "price override"),
    };
  });
};

const parseSizeChart = (list) => {
  if (!Array.isArray(list)) throw new HttpError(400, "size_chart must be an array");
  const opt = (v, label) => (v === undefined || v === null || v === "" ? null : num(v, label, { max: 300 }));
  return list.map((r, i) => {
    const size_label = cleanString(r.size_label, 20);
    if (!size_label) throw new HttpError(400, "Every size chart row needs a size label");
    return {
      size_label,
      chest_cm: opt(r.chest_cm, "chest"),
      waist_cm: opt(r.waist_cm, "waist"),
      hip_cm: opt(r.hip_cm, "hip"),
      shoulder_cm: opt(r.shoulder_cm, "shoulder"),
      sleeve_cm: opt(r.sleeve_cm, "sleeve"),
      length_cm: opt(r.length_cm, "length"),
      inseam_cm: opt(r.inseam_cm, "inseam"),
      sort_order: i,
    };
  });
};

// ---------- writers (run inside a transaction) ----------
const saveImages = async (client, productId, images) => {
  await client.query("DELETE FROM product_images WHERE product_id = $1", [productId]);
  for (const img of images) {
        await client.query(
      `INSERT INTO product_images (product_id, url, alt_text, color, is_primary, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [productId, img.url, img.alt_text, img.color, img.is_primary, img.sort_order]
    );
  }
};

const saveVariants = async (client, productId, slug, variants) => {
  for (const v of variants) {
    const generatedSku = `${slug}-${v.size}-${v.color}`.toUpperCase().replace(/[^A-Z0-9]+/g, "-");
     await client.query(
      `INSERT INTO product_variants (product_id, size, color, sku, stock, price_override, color_hex)
       VALUES ($1,$2,$3, COALESCE($4,$5), $6, $7, $8)
       ON CONFLICT (product_id, size, color) DO UPDATE
         SET stock          = EXCLUDED.stock,
             price_override = EXCLUDED.price_override,
             color_hex      = EXCLUDED.color_hex,
             sku            = COALESCE($4, product_variants.sku),
             is_active      = TRUE`,
      [productId, v.size, v.color, v.sku, generatedSku, v.stock, v.price_override, v.color_hex]
    );
  }
  // Variants removed in the editor are deactivated (kept for old orders)
  const keys = variants.map((v) => `${v.size}|${v.color}`);
  await client.query(
    `UPDATE product_variants SET is_active = FALSE
      WHERE product_id = $1 AND (size || '|' || color) <> ALL($2::text[])`,
    [productId, keys]
  );
};

const saveSizeChart = async (client, productId, rows) => {
  await client.query("DELETE FROM size_charts WHERE product_id = $1", [productId]);
  for (const r of rows) {
    await client.query(
      `INSERT INTO size_charts
         (product_id, size_label, chest_cm, waist_cm, hip_cm, shoulder_cm, sleeve_cm, length_cm, inseam_cm, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [productId, r.size_label, r.chest_cm, r.waist_cm, r.hip_cm, r.shoulder_cm,
       r.sleeve_cm, r.length_cm, r.inseam_cm, r.sort_order]
    );
  }
};

const withTransaction = async (fn) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

const getFullProductById = async (id) => {
  const { rows } = await query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.id = $1`,
    [id]
  );
  if (!rows[0]) throw new HttpError(404, "Product not found");
  return loadProductDetails(rows[0]);
};

// ---------- handlers ----------

// GET /api/admin/products?search=&category_id=&status=active|inactive&page=
export const adminListProducts = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, 20, 100);
  const where = ["TRUE"];
  const params = [];
  const add = (v) => {
    params.push(v);
    return `$${params.length}`;
  };

  if (req.query.search) {
    where.push(`p.name ILIKE ${add(`%${escapeLike(String(req.query.search).slice(0, 80))}%`)}`);
  }
  if (req.query.category_id) where.push(`p.category_id = ${add(parseId(req.query.category_id, "category"))}`);
  if (req.query.status === "active") where.push("p.is_active = TRUE");
  if (req.query.status === "inactive") where.push("p.is_active = FALSE");

  const limitPh = add(limit);
  const offsetPh = add(offset);

  const { rows } = await query(
    `SELECT p.id, p.name, p.slug, p.price, p.compare_at_price, p.is_active, p.is_featured,
            p.tryon_enabled, p.created_at, c.name AS category_name,
            (SELECT url FROM product_images i WHERE i.product_id = p.id
              ORDER BY i.is_primary DESC, i.sort_order, i.id LIMIT 1) AS image_url,
            COALESCE((SELECT SUM(v.stock) FROM product_variants v
                       WHERE v.product_id = p.id AND v.is_active), 0)::int AS total_stock,
            COUNT(*) OVER()::int AS total_count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${where.join(" AND ")}
      ORDER BY p.created_at DESC
      LIMIT ${limitPh} OFFSET ${offsetPh}`,
    params
  );
  const total = rows[0]?.total_count ?? 0;
  res.json({
    products: rows.map(({ total_count, ...p }) => p),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// GET /api/admin/products/:id
export const adminGetProduct = asyncHandler(async (req, res) => {
  res.json({ product: await getFullProductById(parseId(req.params.id)) });
});

// POST /api/admin/products
export const adminCreateProduct = asyncHandler(async (req, res) => {
  const data = parseProductBody(req.body);
  const images = parseImages(req.body.images ?? []);
  const variants = parseVariants(req.body.variants ?? []);
  if (variants.length === 0) throw new HttpError(400, "Add at least one size variant");
  const chart = parseSizeChart(req.body.size_chart ?? []);

  const id = await withTransaction(async (client) => {
    const slug = await uniqueSlug(client, "products", slugify(data.name));
    const cols = ["slug", ...Object.keys(data)];
    const vals = [slug, ...Object.values(data)];
    const placeholders = cols.map((_, i) => `$${i + 1}`);

    const { rows } = await client.query(
      `INSERT INTO products (${cols.join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING id`,
      vals
    );
    const productId = rows[0].id;

    await saveImages(client, productId, images);
    await saveVariants(client, productId, slug, variants);
    await saveSizeChart(client, productId, chart);
    return productId;
  });

  res.status(201).json({ product: await getFullProductById(id) });
});

// PUT /api/admin/products/:id
// Send only what changed. Sending "images", "variants" or "size_chart" replaces that whole list.
export const adminUpdateProduct = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const data = parseProductBody(req.body, true);
  const images = req.body.images !== undefined ? parseImages(req.body.images) : null;
  const variants = req.body.variants !== undefined ? parseVariants(req.body.variants) : null;
  const chart = req.body.size_chart !== undefined ? parseSizeChart(req.body.size_chart) : null;
  if (variants && variants.length === 0) throw new HttpError(400, "A product needs at least one size variant");

  await withTransaction(async (client) => {
    const { rows } = await client.query("SELECT slug FROM products WHERE id = $1 FOR UPDATE", [id]);
    if (!rows[0]) throw new HttpError(404, "Product not found");

    const keys = Object.keys(data);
    if (keys.length) {
      const sets = keys.map((k, i) => `${k} = $${i + 1}`);
      await client.query(`UPDATE products SET ${sets.join(", ")} WHERE id = $${keys.length + 1}`, [
        ...Object.values(data),
        id,
      ]);
    }
    if (images) await saveImages(client, id, images);
    if (variants) await saveVariants(client, id, rows[0].slug, variants);
    if (chart) await saveSizeChart(client, id, chart);
  });

  res.json({ product: await getFullProductById(id) });
});

// DELETE /api/admin/products/:id
export const adminDeleteProduct = asyncHandler(async (req, res) => {
  const { rowCount } = await query("DELETE FROM products WHERE id = $1", [parseId(req.params.id)]);
  if (!rowCount) throw new HttpError(404, "Product not found");
  res.json({ message: "Product deleted" });
});

// PATCH /api/admin/variants/:id/stock   { "stock": 20 }
export const adminUpdateStock = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const stock = Math.floor(num(req.body.stock, "stock", { max: 100000 }));
  const { rows } = await query(
    "UPDATE product_variants SET stock = $1 WHERE id = $2 RETURNING id, product_id, size, color, stock",
    [stock, id]
  );
  if (!rows[0]) throw new HttpError(404, "Variant not found");
  res.json({ variant: rows[0] });
});