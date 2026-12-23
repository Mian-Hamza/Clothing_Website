import multer from "multer";
import { HttpError } from "../utils/HttpError.js";

const OK = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const looksAvif = (file) => /\.avif$/i.test(file.originalname || "");

export const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (req, file, cb) => {
    // some browsers don't know the AVIF type and send it as a generic file
    const unknownType = !file.mimetype || file.mimetype === "application/octet-stream";
    if (OK.has(file.mimetype) || (unknownType && looksAvif(file))) return cb(null, true);
    cb(new HttpError(400, "Only JPG, PNG, WEBP or AVIF images are allowed"));
  },
}).array("images", 6);