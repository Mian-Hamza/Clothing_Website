import sharp from "sharp";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { savePublicImage } from "../services/storage.service.js";

export const uploadProductImages = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) throw new HttpError(400, "No images uploaded");

  const images = [];
  for (const file of req.files) {
    let buffer;
    try {
      // Verifies it's a real image, fixes rotation, limits size, strips metadata
    buffer = await sharp(file.buffer)
  .rotate()
  .resize({ width: 2400, height: 3000, fit: "inside", withoutEnlargement: true })
  .webp({ quality: 92, smartSubsample: true })
  .toBuffer();
    } catch {
      throw new HttpError(400, "One of the files isn't a valid image");
    }
    images.push({ url: await savePublicImage(buffer) });
  }
  res.status(201).json({ images });
});