
import { pool, query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { cleanString } from "../utils/validators.js";
import { parseId, parsePagination, makeOrderNumber, escapeLike } from "../utils/helpers.js";
import { notifyOrder } from "../services/orderEmails.js";

// Store rules (PKR). Change these any time.
const SHIPPING_FEE = 250;
const FREE_SHIPPING_ABOVE = 10000;
const MAX_QTY_PER_ITEM = 10;

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];
const PAYMENT_STATUSES = ["unpaid", "paid", "refunded", "failed"];

const TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;

const loadOrder = async (db, where, params) => {
  const { rows } = await db.query(`SELECT * FROM orders WHERE ${where}`, params);
  if (!rows[0]) return null;

  const items = await db.query(
    `SELECT oi.*, p.slug AS product_slug
       FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1 ORDER BY oi.id`,
    [rows[0].id]
  );

  return { ...rows[0], items: items.rows };
};

const restoreStock = async (client, orderId) => {
  await client.query(
    `UPDATE product_variants v
        SET stock = v.stock + oi.quantity
       FROM order_items oi
      WHERE oi.order_id = $1 AND oi.variant_id = v.id`,
    [orderId]
  );
};

// ================= CUSTOMER =================

// POST /api/orders
// { items: [{variant_id, quantity}], shipping: {full_name, phone, line1, line2, city, state, postal_code}, notes }
export const createOrder = asyncHandler(async (req, res) => {
  const { items, shipping = {}, notes } = req.body;

  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    throw new HttpError(400, "Your cart is empty or too large");
  }

  // Merge duplicates, validate numbers
  const wanted = new Map();

  for (const it of items) {
    const variantId = parseId(it.variant_id, "variant");
    const qty = Number(it.quantity);

    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) {
      throw new HttpError(400, `Quantity must be between 1 and ${MAX_QTY_PER_ITEM}`);
    }

    wanted.set(variantId, (wanted.get(variantId) || 0) + qty);
  }

  const ship = {
    full_name: cleanString(shipping.full_name, 120),
    phone: cleanString(shipping.phone, 30),
    line1: cleanString(shipping.line1, 255),
    line2: cleanString(shipping.line2, 255) || null,
    city: cleanString(shipping.city, 100),
    state: cleanString(shipping.state, 100) || null,
    postal_code: cleanString(shipping.postal_code, 20) || null,
  };

  if (ship.full_name.length < 2) throw new HttpError(400, "Recipient name is required");
  if (!PHONE_RE.test(ship.phone)) throw new HttpError(400, "A valid phone number is required");
  if (ship.line1.length < 5) throw new HttpError(400, "Please enter your full address");
  if (ship.city.length < 2) throw new HttpError(400, "City is required");

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the variant rows (sorted by id to avoid deadlocks)
    const ids = [...wanted.keys()].sort((a, b) => a - b);

    const { rows: variants } = await client.query(
      `SELECT v.id, v.size, v.color, v.stock, v.price_override, v.is_active,
              p.id AS product_id, p.name, p.price, p.is_active AS product_active,
              (SELECT url FROM product_images i WHERE i.product_id = p.id
                ORDER BY i.is_primary DESC, i.sort_order, i.id LIMIT 1) AS image_url
         FROM product_variants v
         JOIN products p ON p.id = v.product_id
        WHERE v.id = ANY($1::bigint[])
        ORDER BY v.id
        FOR UPDATE OF v`,
      [ids]
    );

    if (variants.length !== ids.length) {
      throw new HttpError(400, "Some items in your cart no longer exist");
    }

    let subtotal = 0;

    const lines = variants.map((v) => {
      const qty = wanted.get(Number(v.id));

      if (!v.is_active || !v.product_active) {
        throw new HttpError(409, `"${v.name}" is no longer available`);
      }

      if (v.stock < qty) {
        throw new HttpError(
          409,
          v.stock === 0
            ? `"${v.name}" (${v.size}, ${v.color}) is out of stock`
            : `Only ${v.stock} left of "${v.name}" (${v.size}, ${v.color})`
        );
      }

      const unit = Number(v.price_override ?? v.price);
      const lineTotal = Math.round(unit * qty * 100) / 100;

      subtotal += lineTotal;

      return { v, qty, unit, lineTotal };
    });

    const shippingFee = subtotal >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
    const total = subtotal + shippingFee;

    const { rows: orderRows } = await client.query(
      `INSERT INTO orders
         (order_number, user_id, payment_method, subtotal, shipping_fee, total,
          ship_full_name, ship_phone, ship_line1, ship_line2, ship_city, ship_state, ship_postal_code, notes)
       VALUES ($1,$2,'cod',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING id`,
      [
        makeOrderNumber(),
        req.user.id,
        subtotal,
        shippingFee,
        total,
        ship.full_name,
        ship.phone,
        ship.line1,
        ship.line2,
        ship.city,
        ship.state,
        ship.postal_code,
        cleanString(notes, 500) || null,
      ]
    );

    const orderId = orderRows[0].id;

    for (const { v, qty, unit, lineTotal } of lines) {
      await client.query(
        `INSERT INTO order_items
           (order_id, product_id, variant_id, product_name, size, color, image_url, unit_price, quantity, line_total)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [orderId, v.product_id, v.id, v.name, v.size, v.color, v.image_url, unit, qty, lineTotal]
      );

      await client.query(
        "UPDATE product_variants SET stock = stock - $1 WHERE id = $2",
        [qty, v.id]
      );
    }

    await client.query("COMMIT");

    const order = await loadOrder(pool, "id = $1", [orderId]);
    notifyOrder(order, "placed");
    res.status(201).json({ order });

  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
});

// GET /api/orders/my
export const myOrders = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT o.id, o.order_number, o.status, o.payment_status, o.total, o.created_at,
            (SELECT COALESCE(SUM(quantity),0)::int FROM order_items WHERE order_id = o.id) AS item_count,
            (SELECT image_url FROM order_items WHERE order_id = o.id ORDER BY id LIMIT 1) AS image_url
       FROM orders o WHERE o.user_id = $1 ORDER BY o.created_at DESC`,
    [req.user.id]
  );

  res.json({ orders: rows });
});

// GET /api/orders/:id
export const getMyOrder = asyncHandler(async (req, res) => {
  const order = await loadOrder(pool, "id = $1", [parseId(req.params.id)]);

  if (!order || (order.user_id !== req.user.id && req.user.role !== "admin")) {
    throw new HttpError(404, "Order not found");
  }

  res.json({ order });
});

// PUT /api/orders/:id/cancel (only while still pending)
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      "SELECT id, status FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [id, req.user.id]
    );

    if (!rows[0]) throw new HttpError(404, "Order not found");

    if (rows[0].status !== "pending") {
      throw new HttpError(409, "Only pending orders can be cancelled. Please contact us.");
    }

    await client.query("UPDATE orders SET status = 'cancelled' WHERE id = $1", [id]);
    await restoreStock(client, id);
    await client.query("COMMIT");

  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const order = await loadOrder(pool, "id = $1", [id]);
  notifyOrder(order, "cancelled");
  res.json({ order });
});

// ================= ADMIN =================

// GET /api/admin/orders?status=&search=&page=
export const adminListOrders = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, 20, 100);
  const where = ["TRUE"];
  const params = [];

  const add = (v) => {
    params.push(v);
    return `$${params.length}`;
  };

  if (req.query.status) {
    if (!STATUSES.includes(req.query.status)) {
      throw new HttpError(400, "Invalid status filter");
    }

    where.push(`o.status = ${add(req.query.status)}`);
  }

  if (req.query.search) {
    const ph = add(`%${escapeLike(String(req.query.search).slice(0, 60))}%`);
    where.push(`(o.order_number ILIKE ${ph} OR o.ship_full_name ILIKE ${ph} OR o.ship_phone ILIKE ${ph})`);
  }

  const limitPh = add(limit);
  const offsetPh = add(offset);

  const { rows } = await query(
    `SELECT o.id, o.order_number, o.status, o.payment_method, o.payment_status, o.total,
            o.ship_full_name, o.ship_phone, o.ship_city, o.created_at,
            (SELECT COALESCE(SUM(quantity),0)::int FROM order_items WHERE order_id = o.id) AS item_count,
            COUNT(*) OVER()::int AS total_count
       FROM orders o
      WHERE ${where.join(" AND ")}
      ORDER BY o.created_at DESC
      LIMIT ${limitPh} OFFSET ${offsetPh}`,
    params
  );

  const total = rows[0]?.total_count ?? 0;

  res.json({
    orders: rows.map(({ total_count, ...o }) => o),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// GET /api/admin/orders/:id
export const adminGetOrder = asyncHandler(async (req, res) => {
  const order = await loadOrder(pool, "id = $1", [parseId(req.params.id)]);

  if (!order) throw new HttpError(404, "Order not found");

  const { rows } = await query(
    "SELECT id, full_name, email, phone FROM users WHERE id = $1",
    [order.user_id]
  );

  res.json({ order, customer: rows[0] || null });
});

// PATCH /api/admin/orders/:id/status   { status?, payment_status? }
export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const { status, payment_status } = req.body;

  if (status === undefined && payment_status === undefined) {
    throw new HttpError(400, "Provide status and/or payment_status");
  }

  if (status !== undefined && !STATUSES.includes(status)) {
    throw new HttpError(400, "Invalid status");
  }

  if (payment_status !== undefined && !PAYMENT_STATUSES.includes(payment_status)) {
    throw new HttpError(400, "Invalid payment status");
  }

  let statusChanged = false;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      "SELECT id, status, payment_method, payment_status FROM orders WHERE id = $1 FOR UPDATE",
      [id]
    );

    const current = rows[0];

    if (!current) throw new HttpError(404, "Order not found");

    let newStatus = current.status;
    let newPayment = payment_status ?? current.payment_status;

    if (status !== undefined && status !== current.status) {
      if (!TRANSITIONS[current.status].includes(status)) {
        throw new HttpError(409, `Cannot change an order from "${current.status}" to "${status}"`);
      }

      newStatus = status;
      statusChanged = true;

      if (status === "cancelled" || status === "returned") {
        await restoreStock(client, id);
      }

      // Cash on delivery is collected when the parcel is delivered
      if (
        status === "delivered" &&
        current.payment_method === "cod" &&
        payment_status === undefined
      ) {
        newPayment = "paid";
      }
    }

    await client.query(
      "UPDATE orders SET status = $1, payment_status = $2 WHERE id = $3",
      [newStatus, newPayment, id]
    );

    await client.query("COMMIT");

  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const order = await loadOrder(pool, "id = $1", [id]);

  if (statusChanged) {
    notifyOrder(order, order.status); // confirmed, processing, shipped, delivered...
  }

  res.json({ order });
});
