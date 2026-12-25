import { query } from "../config/db.js";
import { verifyToken } from "../utils/jwt.js";
import { HttpError } from "../utils/HttpError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const getTokenFromRequest = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) return header.slice(7);
  return null;
};

const loadUser = async (token) => {
  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new HttpError(401, "Invalid or expired token");
  }
    const { rows } = await query(
    `SELECT id, full_name, email, phone, role, avatar_url, body_measurements, is_active,
            (password_hash IS NOT NULL) AS has_password
     FROM users WHERE id = $1`,
    [decoded.id]
  );
  const user = rows[0];
  if (!user || !user.is_active) throw new HttpError(401, "Account not found or disabled");
  return user;
};

// Requires login
export const protect = asyncHandler(async (req, res, next) => {
  const token = getTokenFromRequest(req);
  if (!token) throw new HttpError(401, "Not authenticated");
  req.user = await loadUser(token);
  next();
});

// Attaches req.user if a valid token exists, otherwise continues as guest
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = getTokenFromRequest(req);
  if (token) {
    try {
      req.user = await loadUser(token);
    } catch {
      req.user = null;
    }
  }
  next();
});

// Use AFTER protect
export const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return next(new HttpError(403, "Admin access required"));
  }
  next();
};