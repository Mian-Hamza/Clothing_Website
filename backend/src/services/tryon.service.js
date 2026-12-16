import os from "os";
import { waitUntil } from "@vercel/functions";

import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import sharp from "sharp";
import { Client, handle_file } from "@gradio/client";
import { query } from "../config/db.js";
import { savePrivate, deletePrivate } from "./storage.service.js";


const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..", "..");
const UPLOADS_DIR = path.join(ROOT, "uploads");
const TEMP_ROOT = process.env.VERCEL ? os.tmpdir() : path.join(ROOT, "storage");
export const PEOPLE_DIR = path.join(TEMP_ROOT, "tryon", "people");
export const RESULTS_DIR = path.join(TEMP_ROOT, "tryon", "results");
fs.mkdirSync(PEOPLE_DIR, { recursive: true });
fs.mkdirSync(RESULTS_DIR, { recursive: true });

const SPACE = () => process.env.TRYON_SPACE || "yisol/IDM-VTON";
const JOB_TIMEOUT_MS = 4 * 60 * 1000;
const RESULT_KEEP_DAYS = 7;

export const PROVIDER_NAME = "hf-idm-vton";
export const isPlaceholderImage = (url) => !url || url.includes("placehold.co");

// ---------- helpers ----------
const withTimeout = (promise, ms) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timed out")), ms);
    promise.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); }
    );
  });

const errorText = (err) => err?.message || err?.title || (typeof err === "string" ? err : JSON.stringify(err) || "unknown error");

const friendlyError = (err) => {
  const msg = errorText(err);
  if (/quota|exceeded|rate.?limit|too many|429/i.test(msg)) {
    return "The free try-on server has reached its usage limit for now. Please try again in a few minutes.";
  }
  if (/timed out|timeout/i.test(msg)) {
    return "The try-on server took too long to answer. Please try again.";
  }
  if (/sleep|paused|building|runtime|not found|404|503|502|fetch failed|ENOTFOUND|ECONN/i.test(msg)) {
    return "The try-on server is unavailable right now. Please try again later.";
  }
  return "We couldn't create the preview. Use a clear, front-facing photo of your upper body and try again.";
};

const loadGarmentBuffer = async (url) => {
  if (url.startsWith("/uploads/")) {
    const full = path.resolve(UPLOADS_DIR, url.replace(/^\/uploads\//, ""));
    if (!full.startsWith(UPLOADS_DIR + path.sep)) throw new Error("bad garment path");
    return fsp.readFile(full);
  }
  if (url.startsWith("https://")) {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`garment image fetch failed (${res.status})`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 10 * 1024 * 1024) throw new Error("garment image too large");
    return buf;
  }
  throw new Error("unsupported garment image url");
};

// ---------- the provider call (replace this function to switch provider) ----------
const callIdmVton = async ({ personBuf, garmentBuf, description }) => {
  const token = process.env.HF_TOKEN;
  const client = await Client.connect(SPACE(), token ? { hf_token: token } : {});
  try {
    const person = new Blob([personBuf], { type: "image/jpeg" });
    const garment = new Blob([garmentBuf], { type: "image/jpeg" });

    // Inputs in the order of the Space's own function:
    // [human image editor, garment image, description, auto-mask, auto-crop, steps, seed]
    const result = await client.predict("/tryon", [
      { background: handle_file(person), layers: [], composite: null },
      handle_file(garment),
      description,
      true,
      false,
      30,
      42,
    ]);

    const out = result?.data?.[0];
    const url = out?.url || (typeof out === "string" ? out : null);
    if (!url) throw new Error("the model returned no image");

    // Only send the token to Hugging Face hosts
    const host = new URL(url).hostname;
    const trusted = host.endsWith(".hf.space") || host.endsWith("huggingface.co");
    const res = await fetch(url, {
      headers: token && trusted ? { Authorization: `Bearer ${token}` } : {},
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`result download failed (${res.status})`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    client.close?.();
  }
};

// ---------- one job ----------
const processJob = async (jobId) => {
  let personFile = null;
  try {
    const { rows } = await query(
      `SELECT t.id, t.person_image_url, p.name,
              (SELECT url FROM product_images i WHERE i.product_id = p.id
                ORDER BY i.is_primary DESC, i.sort_order, i.id LIMIT 1) AS garment_url
         FROM tryon_requests t JOIN products p ON p.id = t.product_id
        WHERE t.id = $1`,
      [jobId]
    );
    const job = rows[0];
    if (!job) return;

    await query("UPDATE tryon_requests SET status = 'processing' WHERE id = $1", [jobId]);

    personFile = path.join(PEOPLE_DIR, path.basename(job.person_image_url));
    const [personBuf, garmentRaw] = await Promise.all([
      fsp.readFile(personFile),
      loadGarmentBuffer(job.garment_url),
    ]);

    // The Space stretches garments to 3:4, so we pad onto white first to avoid distortion
    const garmentBuf = await sharp(garmentRaw)
      .rotate()
      .resize(768, 1024, { fit: "contain", background: "#ffffff" })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 90 })
      .toBuffer();

    const description = job.name.replace(/[^\w\s-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);

    const raw = await withTimeout(callIdmVton({ personBuf, garmentBuf, description }), JOB_TIMEOUT_MS);
    const finalBuf = await sharp(raw).jpeg({ quality: 90 }).toBuffer();

    const filename = `${jobId}-${crypto.randomBytes(6).toString("hex")}.jpg`;
        await savePrivate(filename, finalBuf, "image/jpeg");
    await query(
      "UPDATE tryon_requests SET status = 'completed', result_image_url = $1, error_message = NULL WHERE id = $2",
      [filename, jobId]
    );
  } catch (err) {
    console.error(`Try-on job ${jobId} failed:`, errorText(err));
    await query("UPDATE tryon_requests SET status = 'failed', error_message = $1 WHERE id = $2", [
      friendlyError(err),
      jobId,
    ]).catch(() => {});
  } finally {
    // The customer's original photo is never kept
    if (personFile) await fsp.unlink(personFile).catch(() => {});
    await query("UPDATE tryon_requests SET person_image_url = 'deleted' WHERE id = $1", [jobId]).catch(() => {});
  }
};

// One job at a time: the free server is shared, so we stay polite
let chain = Promise.resolve();
export const enqueueTryOn = (jobId) => {
  chain = chain.then(() => processJob(jobId)).catch(() => {});
  if (process.env.VERCEL) waitUntil(chain);
};
// ---------- housekeeping ----------
const cleanup = async () => {
  const { rows } = await query(
    `SELECT id, result_image_url FROM tryon_requests
      WHERE result_image_url IS NOT NULL
        AND created_at < NOW() - INTERVAL '${RESULT_KEEP_DAYS} days'`
  );
  for (const r of rows) {
        await deletePrivate(r.result_image_url).catch(() => {});
    await query("UPDATE tryon_requests SET result_image_url = NULL WHERE id = $1", [r.id]);
  }
  // Leftover original photos (for example after a crash)
  for (const f of await fsp.readdir(PEOPLE_DIR).catch(() => [])) {
    const p = path.join(PEOPLE_DIR, f);
    const st = await fsp.stat(p).catch(() => null);
    if (st && Date.now() - st.mtimeMs > 24 * 60 * 60 * 1000) await fsp.unlink(p).catch(() => {});
  }
};

export const startTryOnMaintenance = async () => {
  // Jobs interrupted by a restart can never finish
  await query(
    `UPDATE tryon_requests SET status = 'failed', error_message = 'The server restarted. Please try again.'
      WHERE status IN ('pending', 'processing')`
  );
  cleanup().catch((e) => console.error("try-on cleanup failed:", e.message));
  setInterval(() => cleanup().catch((e) => console.error("try-on cleanup failed:", e.message)), 6 * 60 * 60 * 1000).unref();
};