import rateLimit from "express-rate-limit";

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

/**
 * Creates a standardized JSON rate-limiter middleware.
 */
export function createRateLimiter({ windowMs = FIFTEEN_MINUTES_MS, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        status: "error",
        message,
      });
    },
  });
}

export const authRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 30,
  message: "Too many authentication attempts. Please try again in 15 minutes.",
});

export const contactRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 20,
  message: "Too many contact requests. Please try again in 15 minutes.",
});
