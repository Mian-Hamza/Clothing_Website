import crypto from "crypto";
import { HttpError } from "./HttpError.js";

export const parseId = (value, label = "id") => {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `Invalid ${label}`);
  return n;
};

export const parsePagination = (q, defLimit = 12, maxLimit = 60) => {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(q.limit, 10) || defLimit));
  return { page, limit, offset: (page - 1) * limit };
};

export const slugify = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "item";

// `db` is the pool or a transaction client. `table` is hardcoded by callers (never user input).
export const uniqueSlug = async (db, table, base, excludeId = null) => {
  let candidate = base;
  let n = 1;
  while (true) {
    const { rowCount } = await db.query(
      `SELECT 1 FROM ${table} WHERE slug = $1 AND ($2::bigint IS NULL OR id <> $2)`,
      [candidate, excludeId]
    );
    if (rowCount === 0) return candidate;
    n += 1;
    candidate = `${base}-${n}`;
  }
};

export const makeOrderNumber = () => {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `FN-${ymd}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

export const escapeLike = (s) => s.replace(/[\\%_]/g, "\\$&");