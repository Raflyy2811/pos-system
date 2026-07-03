import rateLimit from "express-rate-limit";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 20, // max 20 percobaan login per 15 menit
  message: {
    success: false,
    message: "Terlalu banyak percobaan, coba lagi dalam 15 menit",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 menit
  max: 300, // max 300 request per menit (lokal, bisa lebih longgar)
  message: { success: false, message: "Terlalu banyak request" },
  standardHeaders: true,
  legacyHeaders: false,
});
