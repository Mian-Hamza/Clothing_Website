import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";
import { v2 as cloudinary } from "cloudinary";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..", "..");
const LOCAL_PUBLIC = path.join(ROOT, "uploads", "products");
const LOCAL_PRIVATE = path.join(ROOT, "storage", "tryon", "results");
if (!process.env.VERCEL) {
  fs.mkdirSync(LOCAL_PUBLIC, { recursive: true });
  fs.mkdirSync(LOCAL_PRIVATE, { recursive: true });
}
// Read lazily, so the values are there even though .env loads after imports
const env = (k, fallback = "") => process.env[k] || fallback;

// ============ Cloudinary: public product and category images ============
export const usingCloudinary = () =>
  Boolean(env("CLOUDINARY_CLOUD_NAME") && env("CLOUDINARY_API_KEY") && env("CLOUDINARY_API_SECRET"));

let cloudinaryReady = false;
const cld = () => {
  if (!cloudinaryReady) {
    cloudinary.config({
      cloud_name: env("CLOUDINARY_CLOUD_NAME"),
      api_key: env("CLOUDINARY_API_KEY"),
      api_secret: env("CLOUDINARY_API_SECRET"),
      secure: true,
    });
    cloudinaryReady = true;
  }
  return cloudinary;
};

const uploadOptions = () => ({
  folder: env("CLOUDINARY_FOLDER", "funoon/products"),
  resource_type: "image",
  use_filename: false,
  unique_filename: true,
  overwrite: false,
});

const wrapError = (err) => new Error(`Cloudinary: ${err?.message || JSON.stringify(err)}`);

// Saves a product image and returns the URL to store in the database
export const savePublicImage = async (buffer) => {
  if (usingCloudinary()) {
    try {
      const result = await new Promise((resolve, reject) => {
        const stream = cld().uploader.upload_stream(uploadOptions(), (err, res) => (err ? reject(err) : resolve(res)));
        stream.end(buffer);
      });
      return result.secure_url;
    } catch (err) {
      throw wrapError(err);
    }
  }

  // No Cloudinary keys (local development): save on this computer
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.webp`;
  await fsp.writeFile(path.join(LOCAL_PUBLIC, name), buffer);
  return `/uploads/products/${name}`;
};

// Used by the migration script: upload from a web address or a file path
export const importImage = async (source) => {
  try {
    const result = await cld().uploader.upload(source, uploadOptions());
    return result.secure_url;
  } catch (err) {
    throw wrapError(err);
  }
};

// ============ Supabase: private files (try-on previews) ============
export const usingSupabase = () => Boolean(env("SUPABASE_URL") && env("SUPABASE_SERVICE_ROLE_KEY"));

let client = null;
const supabase = () => {
  if (!client) {
    client = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
};

const PRIVATE_BUCKET = () => env("SUPABASE_PRIVATE_BUCKET", "tryon");

const check = ({ data, error }) => {
  if (error) throw new Error(`Storage error: ${error.message}`);
  return data;
};

export const savePrivate = async (key, buffer, contentType = "image/jpeg") => {
  if (!usingSupabase()) {
    await fsp.writeFile(path.join(LOCAL_PRIVATE, path.basename(key)), buffer);
    return;
  }
  check(await supabase().storage.from(PRIVATE_BUCKET()).upload(key, buffer, { contentType, upsert: true }));
};

export const readPrivate = async (key) => {
  if (!usingSupabase()) return fsp.readFile(path.join(LOCAL_PRIVATE, path.basename(key)));
  const blob = check(await supabase().storage.from(PRIVATE_BUCKET()).download(key));
  return Buffer.from(await blob.arrayBuffer());
};

export const deletePrivate = async (key) => {
  if (!usingSupabase()) return fsp.unlink(path.join(LOCAL_PRIVATE, path.basename(key)));
  check(await supabase().storage.from(PRIVATE_BUCKET()).remove([key]));
};