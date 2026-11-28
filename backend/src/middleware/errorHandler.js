import { env } from "../config/env.js";

/**
 * Handles requests to undefined API routes.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
}

/**
 * Centralized Express error handler.
 * Avoids leaking internal stack traces outside development.
 */
export function errorHandler(err, _req, res, _next) {
  const parserErrors = {
    "entity.parse.failed": {
      statusCode: 400,
      code: "INVALID_JSON",
      message: "Request body must contain valid JSON.",
    },
    "entity.too.large": {
      statusCode: 413,
      code: "REQUEST_TOO_LARGE",
      message: "Request body must be 32 KB or smaller.",
    },
  };
  const parserError = parserErrors[err.type];
  const statusCode = parserError?.statusCode || err.statusCode || err.status || 500;
  const isDev = env.nodeEnv === "development";

  res.status(statusCode).json({
    error: {
      code: parserError?.code || err.code || "INTERNAL_SERVER_ERROR",
      message:
        parserError?.message ||
        (statusCode >= 500 && !isDev
          ? "An unexpected server error occurred"
          : err.message || "An unexpected error occurred"),
    },
  });
}
