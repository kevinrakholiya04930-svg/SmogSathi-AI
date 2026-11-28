/**
 * Lightweight, bounded in-memory fixed-window rate limiter middleware.
 */
export function createRateLimiter({
  windowMs = 60 * 1000,
  maxRequests = 15,
  maxClients = 1000,
} = {}) {
  const clients = new Map();

  const limiter = (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || "unknown";

    if (clients.size >= maxClients && !clients.has(key)) {
      for (const [entryKey, entry] of clients.entries()) {
        if (now >= entry.resetAt) {
          clients.delete(entryKey);
        }
      }
      if (clients.size >= maxClients) {
        const oldestKey = clients.keys().next().value;
        if (oldestKey !== undefined) clients.delete(oldestKey);
      }
    }

    let record = clients.get(key);
    if (!record || now >= record.resetAt) {
      record = { count: 0, resetAt: now + windowMs };
      clients.set(key, record);
    }

    record.count += 1;

    if (record.count > maxRequests) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((record.resetAt - now) / 1000)
      );
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message: `Too many requests. Please wait ${retryAfterSec} seconds before trying again.`,
        },
      });
    }

    return next();
  };

  limiter.reset = () => clients.clear();
  return limiter;
}
