import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..", "..");
const LOCAL_PUBLIC = path.join(ROOT, "uploads", "products");
const LOCAL_PRIVATE = path.join(ROOT, "storage", "tryon", "results");
if (!process.env.VERCEL) {
  fs.mkdirSync(LOCAL_PUBLIC, { recursive: true });
  fs.mkdirSync(LOCAL_PRIVATE, { recursive: true });
}

const PUBLIC_BUCKET = process.env.SUPABASE_PUBLIC_BUCKET || "products";
const PRIVATE_BUCKET = process.env.SUPABASE_PRIVATE_BUCKET || "tryon";

export const usingSupabase = () =>
  Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

let client = null;
const supabase = () => {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
};

const check = ({ data, error }) => {
  if (error) throw new Error(`Storage error: ${error.message}`);
  return data;
};

// Product images: returns a URL that can be shown publicly
export const savePublicImage = async (buffer, { ext = "webp", contentType = "image/webp" } = {}) => {
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  if (!usingSupabase()) {
    await fsp.writeFile(path.join(LOCAL_PUBLIC, name), buffer);
    return `/uploads/products/${name}`;
  }
  const sb = supabase();
  check(await sb.storage.from(PUBLIC_BUCKET).upload(name, buffer, { contentType, cacheControl: "31536000", upsert: false }));
  return sb.storage.from(PUBLIC_BUCKET).getPublicUrl(name).data.publicUrl;
};

// Private files (try-on results): only reachable through our API
export const savePrivate = async (key, buffer, contentType = "image/jpeg") => {
  if (!usingSupabase()) {
    await fsp.writeFile(path.join(LOCAL_PRIVATE, path.basename(key)), buffer);
    return;
  }
  check(await supabase().storage.from(PRIVATE_BUCKET).upload(key, buffer, { contentType, upsert: true }));
};

export const readPrivate = async (key) => {
  if (!usingSupabase()) return fsp.readFile(path.join(LOCAL_PRIVATE, path.basename(key)));
  const blob = check(await supabase().storage.from(PRIVATE_BUCKET).download(key));
  return Buffer.from(await blob.arrayBuffer());
};

export const deletePrivate = async (key) => {
  if (!usingSupabase()) return fsp.unlink(path.join(LOCAL_PRIVATE, path.basename(key)));
  check(await supabase().storage.from(PRIVATE_BUCKET).remove([key]));
};