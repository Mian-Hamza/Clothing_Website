import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { cleanString } from "../utils/validators.js";
import { parseId, slugify, uniqueSlug } from "../utils/helpers.js";

// GET /api/categories (public)
export const listCategories = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT c.id, c.name, c.slug, c.description, c.image_url,
            COALESCE(SUM(GREATEST(
              (SELECT COUNT(DISTINCT v.color) FROM product_variants v
                WHERE v.product_id = p.id AND v.is_active), 1)
            ) FILTER (WHERE p.is_active), 0)::int AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
      WHERE c.is_active = TRUE
      GROUP BY c.id
      ORDER BY c.name`
  );
  res.json({ categories: rows });
});

// GET /api/categories/admin/all
export const listAllCategories = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT c.*, COUNT(p.id)::int AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.name`
  );
  res.json({ categories: rows });
});

// POST /api/categories
export const createCategory = asyncHandler(async (req, res) => {
  const name = cleanString(req.body.name, 100);
  if (name.length < 2) throw new HttpError(400, "Category name is required");
  const description = cleanString(req.body.description, 1000) || null;
  const imageUrl = cleanString(req.body.image_url, 500) || null;
  const slug = await uniqueSlug({ query }, "categories", slugify(name));

  const { rows } = await query(
    `INSERT INTO categories (name, slug, description, image_url)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [name, slug, description, imageUrl]
  );
  res.status(201).json({ category: rows[0] });
});

// PUT /api/categories/:id
export const updateCategory = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const name = req.body.name !== undefined ? cleanString(req.body.name, 100) : null;
  if (name !== null && name.length < 2) throw new HttpError(400, "Category name is required");
  const description = req.body.description !== undefined ? cleanString(req.body.description, 1000) : null;
  const imageUrl = req.body.image_url !== undefined ? cleanString(req.body.image_url, 500) : null;
  const isActive = typeof req.body.is_active === "boolean" ? req.body.is_active : null;

  const { rows } = await query(
    `UPDATE categories
        SET name        = COALESCE($1, name),
            description = COALESCE($2, description),
            image_url   = COALESCE($3, image_url),
            is_active   = COALESCE($4, is_active)
      WHERE id = $5
      RETURNING *`,
    [name, description, imageUrl, isActive, id]
  );
  if (!rows[0]) throw new HttpError(404, "Category not found");
  res.json({ category: rows[0] });
});

// DELETE /api/categories/:id
export const deleteCategory = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const used = await query("SELECT COUNT(*)::int AS n FROM products WHERE category_id = $1", [id]);
  if (used.rows[0].n > 0) {
    throw new HttpError(409, "This category still has products. Move or delete them first.");
  }
  const { rowCount } = await query("DELETE FROM categories WHERE id = $1", [id]);
  if (!rowCount) throw new HttpError(404, "Category not found");
  res.json({ message: "Category deleted" });
});