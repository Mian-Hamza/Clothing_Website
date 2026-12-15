import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";

const TZ = "Asia/Karachi";
const LIVE = "o.status NOT IN ('cancelled','returned')"; // what counts as a sale
const DAY_MS = 86400000;
const GROUPS = ["day", "week", "month"];

// ---------- date helpers (YYYY-MM-DD strings, Pakistan time) ----------
const validYmd = (s) => {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
const todayLocal = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });
const shift = (ymd, days) => new Date(Date.parse(`${ymd}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS) + 1;

const parseRange = (q) => {
  const to = q.to || todayLocal();
  const from = q.from || shift(to, -29);
  if (!validYmd(from) || !validYmd(to)) throw new HttpError(400, "Dates must look like 2026-12-31");
  if (from > to) throw new HttpError(400, "The start date must be before the end date");
  const len = daysBetween(from, to);
  if (len > 731) throw new HttpError(400, "Please choose a range of 2 years or less");
  return { from, to, len };
};

// SQL: column falls inside [from, to] (inclusive, Pakistan time). Uses params $a and $b.
const inRange = (col, a = 1, b = 2) =>
  `${col} >= (($${a}::date)::timestamp AT TIME ZONE '${TZ}')
   AND ${col} < (($${b}::date + 1)::timestamp AT TIME ZONE '${TZ}')`;

// ---------- building blocks ----------
const kpis = async (from, to) => {
  const [sales, units, customers] = await Promise.all([
    query(
      `SELECT COALESCE(SUM(o.total),0)::float AS revenue, COUNT(*)::int AS orders
         FROM orders o WHERE ${LIVE} AND ${inRange("o.created_at")}`,
      [from, to]
    ),
    query(
      `SELECT COALESCE(SUM(oi.quantity),0)::int AS units
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE ${LIVE} AND ${inRange("o.created_at")}`,
      [from, to]
    ),
    query(
      `SELECT COUNT(*)::int AS n FROM users u
        WHERE u.role = 'customer' AND ${inRange("u.created_at")}`,
      [from, to]
    ),
  ]);
  const { revenue, orders } = sales.rows[0];
  return {
    revenue,
    orders,
    units: units.rows[0].units,
    customers: customers.rows[0].n,
    aov: orders ? revenue / orders : 0,
  };
};

// Every day/week/month in the range appears, even with zero sales (so charts never have gaps)
const salesSeries = async (from, to, group) => {
  const { rows } = await query(
    `WITH buckets AS (
       SELECT generate_series(
                date_trunc('${group}', $1::date::timestamp),
                $2::date::timestamp,
                interval '1 ${group}')::date AS d
     )
     SELECT to_char(bk.d, 'YYYY-MM-DD') AS date,
            COALESCE(SUM(o.total),0)::float AS revenue,
            COUNT(o.id)::int AS orders
       FROM buckets bk
       LEFT JOIN orders o
         ON date_trunc('${group}', o.created_at AT TIME ZONE '${TZ}')::date = bk.d
        AND ${LIVE} AND ${inRange("o.created_at")}
      GROUP BY bk.d
      ORDER BY bk.d`,
    [from, to]
  );
  return rows;
};

// ---------- GET /api/admin/analytics?from=&to=&group=&top= ----------
export const analytics = asyncHandler(async (req, res) => {
  const { from, to, len } = parseRange(req.query);
  const group = GROUPS.includes(req.query.group) ? req.query.group : len <= 62 ? "day" : len <= 200 ? "week" : "month";
  const top = Math.min(50, Math.max(1, parseInt(req.query.top, 10) || 5));

  const prevTo = shift(from, -1);
  const prevFrom = shift(from, -len);

  const [current, previous, series, statuses, topProducts, categories, cities, lowStock, recent, pending, ai] =
    await Promise.all([
      kpis(from, to),
      kpis(prevFrom, prevTo),
      salesSeries(from, to, group),
      query(
        `SELECT o.status, COUNT(*)::int AS count
           FROM orders o WHERE ${inRange("o.created_at")} GROUP BY o.status`,
        [from, to]
      ),
      query(
        `SELECT oi.product_id, oi.product_name AS name, MAX(oi.image_url) AS image_url,
                SUM(oi.quantity)::int AS units, COUNT(DISTINCT oi.order_id)::int AS orders,
                SUM(oi.line_total)::float AS revenue
           FROM order_items oi JOIN orders o ON o.id = oi.order_id
          WHERE ${LIVE} AND ${inRange("o.created_at")}
          GROUP BY oi.product_id, oi.product_name
          ORDER BY revenue DESC LIMIT $3`,
        [from, to, top]
      ),
      query(
        `SELECT COALESCE(c.name, 'Uncategorized') AS name,
                SUM(oi.line_total)::float AS revenue, SUM(oi.quantity)::int AS units
           FROM order_items oi
           JOIN orders o ON o.id = oi.order_id
           LEFT JOIN products p ON p.id = oi.product_id
           LEFT JOIN categories c ON c.id = p.category_id
          WHERE ${LIVE} AND ${inRange("o.created_at")}
          GROUP BY 1 ORDER BY revenue DESC`,
        [from, to]
      ),
      query(
        `SELECT INITCAP(TRIM(o.ship_city)) AS city, COUNT(*)::int AS orders, SUM(o.total)::float AS revenue
           FROM orders o WHERE ${LIVE} AND ${inRange("o.created_at")}
          GROUP BY 1 ORDER BY revenue DESC LIMIT 8`,
        [from, to]
      ),
      query(
        `SELECT v.id, v.size, v.color, v.stock, p.id AS product_id, p.name,
                COUNT(*) OVER()::int AS total
           FROM product_variants v JOIN products p ON p.id = v.product_id
          WHERE v.is_active AND p.is_active AND v.stock <= 5
          ORDER BY v.stock, p.name LIMIT 8`
      ),
      query(
        `SELECT o.id, o.order_number, o.status, o.total, o.ship_full_name, o.created_at
           FROM orders o ORDER BY o.created_at DESC LIMIT 6`
      ),
      query("SELECT COUNT(*)::int AS n FROM orders WHERE status = 'pending'"),
      query(
        `SELECT
           (SELECT COUNT(*)::int FROM tryon_requests t WHERE ${inRange("t.created_at")}) AS tryons,
           (SELECT COUNT(*)::int FROM tryon_requests t WHERE t.status = 'completed' AND ${inRange("t.created_at")}) AS tryons_done,
           (SELECT COUNT(*)::int FROM size_advice_logs s WHERE ${inRange("s.created_at")}) AS size_chats`,
        [from, to]
      ),
    ]);

  res.json({
    range: { from, to, days: len, group, prev_from: prevFrom, prev_to: prevTo },
    kpis: current,
    previous,
    series,
    statuses: statuses.rows,
    top_products: topProducts.rows,
    categories: categories.rows,
    cities: cities.rows,
    low_stock: { items: lowStock.rows.map(({ total, ...r }) => r), total: lowStock.rows[0]?.total ?? 0 },
    recent_orders: recent.rows,
    pending_orders: pending.rows[0].n,
    ai: ai.rows[0],
  });
});

// ---------- GET /api/admin/orders/counts ----------
export const orderCounts = asyncHandler(async (req, res) => {
  const { rows } = await query("SELECT status, COUNT(*)::int AS n FROM orders GROUP BY status");
  const counts = Object.fromEntries(rows.map((r) => [r.status, r.n]));
  counts.all = rows.reduce((sum, r) => sum + r.n, 0);
  res.json({ counts });
});

// ---------- CSV export ----------
// Cells starting with = + - @ are prefixed with ' so Excel never runs them as formulas
const csvCell = (v) => {
  if (v === null || v === undefined) return "";
  let s = String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// GET /api/admin/reports/export?type=orders|products&from=&to=
export const exportCsv = asyncHandler(async (req, res) => {
  const { from, to } = parseRange(req.query);
  const type = req.query.type;
  let header;
  let rows;

  if (type === "orders") {
    const r = await query(
      `SELECT o.order_number,
              to_char(o.created_at AT TIME ZONE '${TZ}', 'YYYY-MM-DD HH24:MI') AS placed_at,
              o.ship_full_name, o.ship_phone, o.ship_city, o.status, o.payment_method, o.payment_status,
              (SELECT COALESCE(SUM(quantity),0) FROM order_items WHERE order_id = o.id)::int AS items,
              o.subtotal, o.shipping_fee, o.total
         FROM orders o WHERE ${inRange("o.created_at")} ORDER BY o.created_at DESC`,
      [from, to]
    );
    header = ["Order", "Placed (PKT)", "Customer", "Phone", "City", "Status", "Payment method", "Payment status", "Items", "Subtotal", "Shipping", "Total"];
    rows = r.rows.map((x) => Object.values(x));
  } else if (type === "products") {
    const r = await query(
      `SELECT oi.product_name, SUM(oi.quantity)::int AS units,
              COUNT(DISTINCT oi.order_id)::int AS orders, SUM(oi.line_total) AS revenue
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE ${LIVE} AND ${inRange("o.created_at")}
        GROUP BY oi.product_id, oi.product_name ORDER BY revenue DESC`,
      [from, to]
    );
    header = ["Product", "Units sold", "Orders", "Revenue (PKR)"];
    rows = r.rows.map((x) => Object.values(x));
  } else {
    throw new HttpError(400, "type must be orders or products");
  }

  const csv = "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  res
    .set({
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="funoon-${type}-${from}_to_${to}.csv"`,
    })
    .send(csv);
});