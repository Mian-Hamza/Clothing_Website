import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import { testConnection } from "./config/db.js";
import { startTryOnMaintenance } from "./services/tryon.service.js";

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await testConnection();
    console.log("PostgreSQL connected");
        await startTryOnMaintenance();
    app.listen(PORT, () => {
      console.log(`Funoon API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

start();