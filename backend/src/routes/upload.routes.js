import { Router } from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import { uploadImages } from "../middleware/upload.js";
import { uploadProductImages } from "../controllers/upload.controller.js";

const router = Router();

router.post("/products", protect, adminOnly, uploadImages, uploadProductImages);

export default router;