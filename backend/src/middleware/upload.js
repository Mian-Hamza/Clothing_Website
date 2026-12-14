import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { HttpError } from "../utils/HttpError.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const productUploadDir = path.join(__dirname, "..", "..", "uploads", "products");
fs.mkdirSync(productUploadDir, { recursive: true });

// Extension is chosen by us from the mimetype, never from the client's filename
const EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, productUploadDir),
  filename: (req, file, cb) =>
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${EXT[file.mimetype]}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (req, file, cb) => {
    if (!EXT[file.mimetype]) return cb(new HttpError(400, "Only JPG, PNG or WEBP images are allowed"));
    cb(null, true);
  },
});

export const uploadImages = upload.array("images", 6);