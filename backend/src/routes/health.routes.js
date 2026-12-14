import { Router } from "express";
import { testConnection } from "../config/db.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const dbTime = await testConnection();
    res.json({
      status: "ok",
      brand: "Funoon",
      database: "connected",
      time: dbTime,
    });
  } catch (err) {
    next(err);
  }
});

export default router;