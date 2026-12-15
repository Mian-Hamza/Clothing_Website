import multer from "multer";
import { HttpError } from "../utils/HttpError.js";

const OK = new Set(["image/jpeg", "image/png", "image/webp"]);

// Kept in memory, then re-encoded by sharp in the controller (nothing is saved as-is)
export const uploadPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!OK.has(file.mimetype)) {
      return cb(new HttpError(400, "Please upload a JPG, PNG or WEBP photo (iPhone HEIC photos must be converted to JPG first)"));
    }
    cb(null, true);
  },
}).single("photo");