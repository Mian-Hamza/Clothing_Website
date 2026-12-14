import { Router } from "express";
import { createOrder, myOrders, getMyOrder, cancelMyOrder } from "../controllers/order.controller.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.post("/", createOrder);
router.get("/my", myOrders); // must come before "/:id"
router.get("/:id", getMyOrder);
router.put("/:id/cancel", cancelMyOrder);

export default router;