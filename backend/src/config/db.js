import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL error:", err);
});

// Helper for simple queries
export const query = (text, params) => pool.query(text, params);

export const testConnection = async () => {
  const res = await pool.query("SELECT NOW() AS now");
  return res.rows[0].now;
};