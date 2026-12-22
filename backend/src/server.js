import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import { pool, testConnection } from "./config/db.js";
import { startTryOnMaintenance } from "./services/tryon.service.js";

const PORT = process.env.PORT || 5000;

const assertProductionConfig = () => {
  if (process.env.NODE_ENV !== "production") return;
  const problems = [];
  const secret = process.env.JWT_SECRET || "";
  if (secret.length < 32 || /change_this/i.test(secret)) problems.push("JWT_SECRET must be a long random string (32+ characters)");
  if (!process.env.DATABASE_URL) problems.push("DATABASE_URL is not set");
  if (!process.env.CLIENT_URL) problems.push("CLIENT_URL is not set");
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    problems.push("CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET are not set (product images could not be stored)");
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    problems.push("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set (try-on previews could not be stored)");
  }
  if (problems.length) {
    console.error("Refusing to start. Fix these environment variables:\n - " + problems.join("\n - "));
    process.exit(1);
  }
};

const start = async () => {
  assertProductionConfig();
  try {
    await testConnection();
    console.log("PostgreSQL connected");
    await startTryOnMaintenance();

    const server = app.listen(PORT, () => {
      console.log(`Funoon API running on port ${PORT}`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received, shutting down`);
      server.close(async () => {
        await pool.end().catch(() => {});
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

start();