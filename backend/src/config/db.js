import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;
const isProd = process.env.NODE_ENV === "production";

const connection = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      // Encrypted connection (required by Supabase)
      ssl: process.env.DB_SSL === "false" ? false : { rejectUnauthorized: false },
    }
  : {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    };

export const pool = new Pool({
  ...connection,
  max: Number(process.env.DB_POOL_MAX) || (isProd ? 5 : 10), // free poolers have small limits
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL error:", err);
});

export const query = (text, params) => pool.query(text, params);

export const testConnection = async () => {
  const res = await pool.query("SELECT NOW() AS now");
  return res.rows[0].now;
};