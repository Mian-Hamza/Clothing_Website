import fsp from "fs/promises";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { parseId } from "../utils/helpers.js";
import { readPrivate } from "../services/storage.service.js";
import {
  PEOPLE_DIR,
  PROVIDER_NAME,
  isPlaceholderImage,
  enqueueTryOn,
} from "../services/tryon.service.js";

const DAILY_LIMIT = Number(process.env.TRYON_DAILY_LIMIT) || 5;

// POST /api/ai/tryon   (multipart: photo, product_id, consent)
export const startTryOn = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "Please upload a photo");
  if (req.body.consent !== "true") throw new HttpError(400, "Please accept the photo consent to continue");
  const productId = parseId(req.body.product_id, "product");

  const { rows } = await query(
    `SELECT p.id, p.tryon_enabled, p.garment_category,
            (SELECT url FROM product_images i WHERE i.product_id = p.id
              ORDER BY i.is_primary DESC, i.sort_order, i.id LIMIT 1) AS garment_url
       FROM products p WHERE p.id = $1 AND p.is_active = TRUE`,
    [productId]
  );
  const product = rows[0];
  if (!product) throw new HttpError(404, "Product not found");
  if (!product.tryon_enabled) throw new HttpError(400, "Try-on is not available for this product");
  if (product.garment_category !== "upper_body") {
    throw new HttpError(400, "Virtual try-on currently supports tops only (shirts, kurtas, kurtis)");
  }
  if (isPlaceholderImage(product.garment_url)) {
    throw new HttpError(400, "This product needs a real product photo before try-on can work");
  }

  const used = await query(
    `SELECT
        COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours' AND status <> 'failed')::int AS today,
        COUNT(*) FILTER (WHERE status IN ('pending','processing'))::int AS active
       FROM tryon_requests WHERE user_id = $1`,
    [req.user.id]
  );
  if (used.rows[0].active > 0) throw new HttpError(409, "You already have a try-on in progress. Please wait for it to finish.");
  if (used.rows[0].today >= DAILY_LIMIT) {
    throw new HttpError(429, `You've reached today's limit of ${DAILY_LIMIT} try-ons. Please come back tomorrow.`);
  }

  // Validate it is really an image, fix rotation, shrink, and strip EXIF/GPS by re-encoding
  let photo;
  try {
    const meta = await sharp(req.file.buffer).metadata();
    if (!meta.width || !meta.height || meta.width < 300 || meta.height < 400) {
      throw new HttpError(400, "That photo is too small. Please use a larger one.");
    }
    photo = await sharp(req.file.buffer)
      .rotate()
      .resize(768, 1024, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, "That file isn't a valid image");
  }

  const filename = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.jpg`;
  await fsp.writeFile(path.join(PEOPLE_DIR, filename), photo);

  const ins = await query(
    `INSERT INTO tryon_requests (user_id, product_id, person_image_url, status, provider)
     VALUES ($1, $2, $3, 'pending', $4) RETURNING id`,
    [req.user.id, productId, filename, PROVIDER_NAME]
  );

  enqueueTryOn(ins.rows[0].id);
  res.status(202).json({ id: ins.rows[0].id, status: "pending" });
});

const loadOwnJob = async (req) => {
  const { rows } = await query("SELECT * FROM tryon_requests WHERE id = $1", [parseId(req.params.id)]);
  const job = rows[0];
  if (!job || (job.user_id !== req.user.id && req.user.role !== "admin")) {
    throw new HttpError(404, "Try-on not found");
  }
  return job;
};

// GET /api/ai/tryon/:id
export const getTryOn = asyncHandler(async (req, res) => {
  const job = await loadOwnJob(req);
  res.json({
    id: job.id,
    status: job.status,
    error_message: job.error_message,
    has_image: Boolean(job.result_image_url),
  });
});

// GET /api/ai/tryon/:id/image  (private: only the owner or an admin)
export const getTryOnImage = asyncHandler(async (req, res) => {
  const job = await loadOwnJob(req);
  if (!job.result_image_url) throw new HttpError(404, "This preview is no longer available");
  let buffer;
  try {
    buffer = await readPrivate(job.result_image_url);
  } catch {
    throw new HttpError(404, "This preview is no longer available");
  }
  res.set({ "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" });
  res.send(buffer);
});