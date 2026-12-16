import multer from "multer";
import { HttpError } from "../utils/HttpError.js";

const OK = new Set(["image/jpeg", "image/png", "image/webp"]);

export const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (req, file, cb) => {
    if (!OK.has(file.mimetype)) return cb(new HttpError(400, "Only JPG, PNG or WEBP images are allowed"));
    cb(null, true);
  },
}).array("images", 6);