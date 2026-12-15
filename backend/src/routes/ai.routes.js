import { Router } from "express";
import { sizeAdvice } from "../controllers/ai.controller.js";
import { startTryOn, getTryOn, getTryOnImage } from "../controllers/tryon.controller.js";
import { protect, optionalAuth } from "../middleware/auth.js";
import { aiLimiter, tryonLimiter } from "../middleware/rateLimiters.js";
import { uploadPhoto } from "../middleware/uploadPhoto.js";

const router = Router();

router.post("/size-advice", aiLimiter, optionalAuth, sizeAdvice);

// Virtual try-on (login required)
router.post("/tryon", protect, tryonLimiter, uploadPhoto, startTryOn);
router.get("/tryon/:id", protect, getTryOn);
router.get("/tryon/:id/image", protect, getTryOnImage);

export default router;