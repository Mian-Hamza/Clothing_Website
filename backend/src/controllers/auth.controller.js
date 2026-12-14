import bcrypt from "bcryptjs";
import { query } from "../config/db.js";
import { signToken } from "../utils/jwt.js";
import { HttpError } from "../utils/HttpError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  isEmail,
  isStrongPassword,
  cleanString,
  sanitizeMeasurements,
} from "../utils/validators.js";

const PUBLIC_COLS =
  "id, full_name, email, phone, role, avatar_url, body_measurements, created_at";

// A fake hash so login takes similar time whether or not the email exists
const DUMMY_HASH = "$2a$12$C6UzMDM.H6dfI/f/IKcEeO5pVn6N0qQ0v3u1mXn0a0eP3q3nq5E8W";

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const fullName = cleanString(req.body.full_name);
  const email = cleanString(req.body.email, 255).toLowerCase();
  const phone = cleanString(req.body.phone, 30) || null;
  const { password } = req.body;

  if (fullName.length < 2) throw new HttpError(400, "Please enter your full name");
  if (!isEmail(email)) throw new HttpError(400, "Please enter a valid email");
  if (!isStrongPassword(password)) {
    throw new HttpError(400, "Password must be 8+ characters with at least one letter and one number");
  }

  const exists = await query("SELECT 1 FROM users WHERE email = $1", [email]);
  if (exists.rowCount > 0) throw new HttpError(409, "An account with this email already exists");

  const hash = await bcrypt.hash(password, 12);

  let user;
  try {
    const { rows } = await query(
      `INSERT INTO users (full_name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, 'customer')
       RETURNING ${PUBLIC_COLS}`,
      [fullName, email, hash, phone]
    );
    user = rows[0];
  } catch (err) {
    if (err.code === "23505") throw new HttpError(409, "An account with this email already exists");
    throw err;
  }

  res.status(201).json({ user, token: signToken(user) });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const email = cleanString(req.body.email, 255).toLowerCase();
  const { password } = req.body;

  if (!isEmail(email) || typeof password !== "string" || !password) {
    throw new HttpError(400, "Email and password are required");
  }

  const { rows } = await query(
    `SELECT ${PUBLIC_COLS}, password_hash, is_active FROM users WHERE email = $1`,
    [email]
  );
  const row = rows[0];

  const ok = await bcrypt.compare(password, row ? row.password_hash : DUMMY_HASH);
  if (!row || !ok) throw new HttpError(401, "Invalid email or password");
  if (!row.is_active) throw new HttpError(403, "This account has been disabled");

  const { password_hash, is_active, ...user } = row;
  res.json({ user, token: signToken(user) });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  const { is_active, ...user } = req.user;
  res.json({ user });
});

// PUT /api/auth/me
export const updateMe = asyncHandler(async (req, res) => {
  const fullName = req.body.full_name !== undefined ? cleanString(req.body.full_name) : null;
  const phone = req.body.phone !== undefined ? cleanString(req.body.phone, 30) : null;

  if (fullName !== null && fullName.length < 2) {
    throw new HttpError(400, "Please enter your full name");
  }

  let measurements = null;
  if (req.body.body_measurements !== undefined) {
    try {
      measurements = JSON.stringify(sanitizeMeasurements(req.body.body_measurements));
    } catch (e) {
      throw new HttpError(400, e.message);
    }
  }

  const { rows } = await query(
    `UPDATE users
        SET full_name         = COALESCE($1, full_name),
            phone             = COALESCE($2, phone),
            body_measurements = COALESCE($3::jsonb, body_measurements)
      WHERE id = $4
      RETURNING ${PUBLIC_COLS}`,
    [fullName, phone, measurements, req.user.id]
  );

  res.json({ user: rows[0] });
});

// PUT /api/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;

  if (!isStrongPassword(new_password)) {
    throw new HttpError(400, "New password must be 8+ characters with at least one letter and one number");
  }

  const { rows } = await query("SELECT password_hash FROM users WHERE id = $1", [req.user.id]);
  const ok = await bcrypt.compare(current_password || "", rows[0].password_hash);
  if (!ok) throw new HttpError(401, "Current password is incorrect");

  const hash = await bcrypt.hash(new_password, 12);
  await query("UPDATE users SET password_hash = $1 WHERE id = $2", [hash, req.user.id]);

  res.json({ message: "Password updated" });
});