import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";

export const uploadProductImages = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) throw new HttpError(400, "No images uploaded");
  const images = req.files.map((f) => ({ url: `/uploads/products/${f.filename}` }));
  res.status(201).json({ images });
});