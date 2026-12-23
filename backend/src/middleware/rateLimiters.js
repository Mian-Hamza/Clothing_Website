import rateLimit from "express-rate-limit";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20, // 20 attempts per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in 15 minutes." },
});
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12, // 12 AI requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "You're sending messages too fast. Please wait a moment." },
});

export const tryonLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 6, // 6 try-on submissions per 10 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many try-on requests. Please wait a few minutes." },
});

export const reviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many review submissions. Please try again later." },
});