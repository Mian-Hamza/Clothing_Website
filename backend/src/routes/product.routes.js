import { Router } from "express";
import { listProducts, getProductBySlug } from "../controllers/product.controller.js";
import { listReviews, saveReview, deleteMyReview } from "../controllers/review.controller.js";
import { optionalAuth, protect } from "../middleware/auth.js";
import { reviewLimiter } from "../middleware/rateLimiters.js";

const router = Router();

router.get("/", listProducts);
router.get("/:slug/reviews", optionalAuth, listReviews);
router.post("/:slug/reviews", protect, reviewLimiter, saveReview);
router.delete("/:slug/reviews/mine", protect, deleteMyReview);
router.get("/:slug", getProductBySlug);

export default router;