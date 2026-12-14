const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (v) => typeof v === "string" && EMAIL_RE.test(v.trim());

// At least 8 characters, one letter and one number
export const isStrongPassword = (v) =>
  typeof v === "string" && v.length >= 8 && v.length <= 72 && /[A-Za-z]/.test(v) && /\d/.test(v);

export const cleanString = (v, max = 120) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

// Allowed body measurement keys (all in cm, weight in kg)
const MEASUREMENT_KEYS = [
  "height", "weight", "chest", "waist", "hip",
  "shoulder", "sleeve", "length", "inseam",
];

// Returns a clean object with only valid numeric measurements, or throws a message
export const sanitizeMeasurements = (input) => {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("body_measurements must be an object");
  }
  const out = {};
  for (const key of MEASUREMENT_KEYS) {
    if (input[key] === undefined || input[key] === null || input[key] === "") continue;
    const n = Number(input[key]);
    if (!Number.isFinite(n) || n <= 0 || n > 300) {
      throw new Error(`Invalid value for ${key}`);
    }
    out[key] = Math.round(n * 10) / 10;
  }
  return out;
};