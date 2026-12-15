import { Router } from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import {
  adminListProducts,
  adminGetProduct,
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminUpdateStock,
} from "../controllers/adminProduct.controller.js";
import {
  adminListOrders,
  adminGetOrder,
  adminUpdateOrderStatus,
} from "../controllers/order.controller.js";
import { analytics, orderCounts, exportCsv } from "../controllers/analytics.controller.js";

const router = Router();
router.use(protect, adminOnly); // everything below is admin only

// Analytics and reports
router.get("/analytics", analytics);
router.get("/reports/export", exportCsv);

// Products
router.get("/products", adminListProducts);
router.post("/products", adminCreateProduct);
router.get("/products/:id", adminGetProduct);
router.put("/products/:id", adminUpdateProduct);
router.delete("/products/:id", adminDeleteProduct);
router.patch("/variants/:id/stock", adminUpdateStock);

// Orders ("/counts" must come before "/:id")
router.get("/orders", adminListOrders);
router.get("/orders/counts", orderCounts);
router.get("/orders/:id", adminGetOrder);
router.patch("/orders/:id/status", adminUpdateOrderStatus);

export default router;