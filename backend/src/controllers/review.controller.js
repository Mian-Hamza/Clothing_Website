import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { cleanString } from "../utils/validators.js";
import { parseId, parsePagination, escapeLike } from "../utils/helpers.js";

// "Ali Khan" -> "Ali K."
const publicName = (full) => {
  const parts = String(full || "Customer").trim().split(/\s+/);
  const last = parts.length > 1 ? ` ${parts[parts.length - 1][0].toUpperCase()}.` : "";
  return `${parts[0] || "Customer"}${last}`;
};

const getProduct = async (slug) => {
  const { rows } = await query("SELECT id, name FROM products WHERE slug = $1 AND is_active = TRUE", [slug]);
  if (!rows[0]) throw new HttpError(404, "Product not found");
  return rows[0];
};

// the customer's latest delivered order that contains this product
const deliveredOrderId = async (userId, productId) => {
  const { rows } = await query(
    `SELECT o.id FROM orders o JOIN order_items oi ON oi.order_id = o.id
      WHERE o.user_id = $1 AND oi.product_id = $2 AND o.status = 'delivered'
      ORDER BY o.created_at DESC LIMIT 1`,
    [userId, productId]
  );
  return rows[0]?.id ?? null;
};

// GET /api/products/:slug/reviews  (public; knows who you are if logged in)
export const listReviews = asyncHandler(async (req, res) => {
  const product = await getProduct(req.params.slug);
  const { page, limit, offset } = parsePagination(req.query, 6, 30);

  const [summary, list, mine, orderId] = await Promise.all([
    query("SELECT rating, COUNT(*)::int AS n FROM reviews WHERE product_id = $1 AND NOT is_hidden GROUP BY rating", [product.id]),
    query(
      `SELECT r.id, r.rating, r.title, r.body, r.created_at, r.user_id, u.full_name
         FROM reviews r JOIN users u ON u.id = r.user_id
        WHERE r.product_id = $1 AND NOT r.is_hidden
        ORDER BY r.created_at DESC LIMIT $2 OFFSET $3`,
      [product.id, limit, offset]
    ),
    req.user
      ? query("SELECT id, rating, title, body, is_hidden FROM reviews WHERE product_id = $1 AND user_id = $2", [product.id, req.user.id])
      : { rows: [] },
    req.user ? deliveredOrderId(req.user.id, product.id) : null,
  ]);

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let total = 0;
  for (const r of summary.rows) {
    distribution[r.rating] = r.n;
    count += r.n;
    total += r.rating * r.n;
  }

  res.json({
    summary: { average: count ? Math.round((total / count) * 10) / 10 : 0, count, distribution },
    reviews: list.rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      created_at: r.created_at,
      author: publicName(r.full_name),
      mine: req.user ? r.user_id === req.user.id : false,
    })),
    my_review: mine.rows[0] || null,
    can_review: Boolean(orderId) || Boolean(mine.rows[0]),
    logged_in: Boolean(req.user),
    pagination: { page, limit, total: count, pages: Math.ceil(count / limit) },
  });
});

// POST /api/products/:slug/reviews  { rating, title?, body? }  (creates or updates your review)
export const saveReview = asyncHandler(async (req, res) => {
  const product = await getProduct(req.params.slug);
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpError(400, "Please choose a rating from 1 to 5 stars");
  }
  const title = cleanString(req.body.title, 120) || null;
  const body = cleanString(req.body.body, 1500) || null;

  const orderId = await deliveredOrderId(req.user.id, product.id);
  if (!orderId) throw new HttpError(403, "You can review a product after your order containing it has been delivered");

  const { rows } = await query(
    `INSERT INTO reviews (product_id, user_id, order_id, rating, title, body)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (product_id, user_id) DO UPDATE
       SET rating = EXCLUDED.rating, title = EXCLUDED.title, body = EXCLUDED.body, order_id = EXCLUDED.order_id
     RETURNING id, rating, title, body, is_hidden`,
    [product.id, req.user.id, orderId, rating, title, body]
  );
  res.status(201).json({ review: rows[0] });
});

// DELETE /api/products/:slug/reviews/mine
export const deleteMyReview = asyncHandler(async (req, res) => {
  const product = await getProduct(req.params.slug);
  await query("DELETE FROM reviews WHERE product_id = $1 AND user_id = $2", [product.id, req.user.id]);
  res.json({ message: "Review deleted" });
});

// ================= ADMIN =================

// GET /api/admin/reviews?status=&rating=&search=&page=
export const adminListReviews = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, 15, 100);
  const where = ["TRUE"];
  const params = [];
  const add = (v) => {
    params.push(v);
    return `$${params.length}`;
  };

  if (req.query.status === "visible") where.push("NOT r.is_hidden");
  if (req.query.status === "hidden") where.push("r.is_hidden");
  const rating = Number(req.query.rating);
  if (Number.isInteger(rating) && rating >= 1 && rating <= 5) where.push(`r.rating = ${add(rating)}`);
  if (req.query.search) {
    const ph = add(`%${escapeLike(String(req.query.search).slice(0, 60))}%`);
    where.push(`(p.name ILIKE ${ph} OR u.full_name ILIKE ${ph} OR r.body ILIKE ${ph} OR r.title ILIKE ${ph})`);
  }
  const limitPh = add(limit);
  const offsetPh = add(offset);

  const [list, stats] = await Promise.all([
    query(
      `SELECT r.id, r.rating, r.title, r.body, r.is_hidden, r.created_at,
              p.id AS product_id, p.name AS product_name, p.slug AS product_slug,
              u.full_name, u.email, COUNT(*) OVER()::int AS total_count
         FROM reviews r JOIN products p ON p.id = r.product_id JOIN users u ON u.id = r.user_id
        WHERE ${where.join(" AND ")}
        ORDER BY r.created_at DESC LIMIT ${limitPh} OFFSET ${offsetPh}`,
      params
    ),
    query(
      `SELECT COUNT(*)::int AS total,
              COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float AS average,
              COUNT(*) FILTER (WHERE is_hidden)::int AS hidden
         FROM reviews`
    ),
  ]);

  const total = list.rows[0]?.total_count ?? 0;
  res.json({
    reviews: list.rows.map(({ total_count, ...r }) => r),
    stats: stats.rows[0],
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// PATCH /api/admin/reviews/:id  { is_hidden }
export const adminSetReviewHidden = asyncHandler(async (req, res) => {
  if (typeof req.body.is_hidden !== "boolean") throw new HttpError(400, "is_hidden must be true or false");
  const { rows } = await query("UPDATE reviews SET is_hidden = $1 WHERE id = $2 RETURNING id, is_hidden", [
    req.body.is_hidden,
    parseId(req.params.id),
  ]);
  if (!rows[0]) throw new HttpError(404, "Review not found");
  res.json({ review: rows[0] });
});

// DELETE /api/admin/reviews/:id
export const adminDeleteReview = asyncHandler(async (req, res) => {
  const { rowCount } = await query("DELETE FROM reviews WHERE id = $1", [parseId(req.params.id)]);
  if (!rowCount) throw new HttpError(404, "Review not found");
  res.json({ message: "Review deleted" });
});