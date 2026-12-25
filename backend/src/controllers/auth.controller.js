import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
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
  "id, full_name, email, phone, role, avatar_url, body_measurements, created_at, (password_hash IS NOT NULL) AS has_password";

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

  const ok = await bcrypt.compare(password, row?.password_hash || DUMMY_HASH);
  if (row && !row.password_hash) {
    throw new HttpError(401, "This account signs in with Google. Please use “Continue with Google”.");
  }
  if (!row || !ok) throw new HttpError(401, "Invalid email or password");
  if (!row.is_active) throw new HttpError(403, "This account has been disabled");

  const { password_hash, is_active, ...user } = row;
  res.json({ user, token: signToken(user) });
});

// ---------- Google sign-in ----------
let oauth = null;
const verifyGoogle = async (credential) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new HttpError(503, "Google sign-in is not configured");
  oauth ??= new OAuth2Client(clientId);
  try {
    const ticket = await oauth.verifyIdToken({ idToken: credential, audience: clientId });
    return ticket.getPayload();
  } catch {
    throw new HttpError(401, "Google sign-in failed. Please try again.");
  }
};

// POST /api/auth/google   { credential }
export const googleLogin = asyncHandler(async (req, res) => {
  const credential = typeof req.body.credential === "string" ? req.body.credential : "";
  if (!credential || credential.length > 4096) throw new HttpError(400, "Missing Google credential");

  const p = await verifyGoogle(credential);
  if (!p?.sub || !p.email || p.email_verified !== true) {
    throw new HttpError(401, "Your Google email address is not verified");
  }
  const email = p.email.toLowerCase();

  const cols = `${PUBLIC_COLS}, is_active, role AS role_check, email_verified, password_hash`;
  let notice = null;

  let { rows } = await query(`SELECT ${cols} FROM users WHERE google_id = $1`, [p.sub]);
  let row = rows[0];

  if (!row) {
    ({ rows } = await query(`SELECT ${cols} FROM users WHERE email = $1`, [email]));
    row = rows[0];

    if (row) {
      // an account with this email exists: link it to Google
      if (!row.is_active) throw new HttpError(403, "This account has been disabled");
      const clearPassword = row.role === "customer" && !row.email_verified && Boolean(row.password_hash);
      await query(
        `UPDATE users
            SET google_id = $1, email_verified = TRUE, avatar_url = COALESCE(avatar_url, $2),
                password_hash = CASE WHEN $3 THEN NULL ELSE password_hash END
          WHERE id = $4`,
        [p.sub, p.picture || null, clearPassword, row.id]
      );
      if (clearPassword) {
        notice =
          "Your account is now linked to Google. For your security we removed the old password. You can set a new one in My Account → Security.";
      }
    } else {
      const name = cleanString(p.name || p.given_name || email.split("@")[0], 120);
      const ins = await query(
        `INSERT INTO users (full_name, email, password_hash, role, avatar_url, google_id, email_verified)
         VALUES ($1, $2, NULL, 'customer', $3, $4, TRUE) RETURNING id`,
        [name.length >= 2 ? name : "Customer", email, p.picture || null, p.sub]
      );
      row = { id: ins.rows[0].id, is_active: true };
    }
  } else if (!row.is_active) {
    throw new HttpError(403, "This account has been disabled");
  }

  const { rows: fresh } = await query(`SELECT ${PUBLIC_COLS} FROM users WHERE id = $1`, [row.id]);
  const user = fresh[0];
  res.json({ user, token: signToken(user), notice });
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
// Accounts that signed up with Google have no password yet: they can set one without a current password.
export const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;

  if (!isStrongPassword(new_password)) {
    throw new HttpError(400, "New password must be 8+ characters with at least one letter and one number");
  }

  const { rows } = await query("SELECT password_hash FROM users WHERE id = $1", [req.user.id]);
  const existing = rows[0]?.password_hash;
  if (existing) {
    const ok = await bcrypt.compare(current_password || "", existing);
    if (!ok) throw new HttpError(401, "Current password is incorrect");
  }

  const hash = await bcrypt.hash(new_password, 12);
  await query("UPDATE users SET password_hash = $1 WHERE id = $2", [hash, req.user.id]);

  res.json({ message: existing ? "Password updated" : "Password set" });
});