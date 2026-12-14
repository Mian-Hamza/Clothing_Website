import { Router } from "express";
import {
  listCategories,
  listAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/category.controller.js";
import { protect, adminOnly } from "../middleware/auth.js";

const router = Router();

router.get("/", listCategories);

router.get("/admin/all", protect, adminOnly, listAllCategories);
router.post("/", protect, adminOnly, createCategory);
router.put("/:id", protect, adminOnly, updateCategory);
router.delete("/:id", protect, adminOnly, deleteCategory);

export default router;