import express from "express";
import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp(express());

// Vercel consumes the Express app as a serverless handler. Keep the listener
// for local development and traditional Node deployments.
export default app;

if (!process.env.VERCEL) {
  const server = app.listen(env.port, () => {
    console.log(
      `[SmogSathi API] Listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });

  const shutdown = (signal) => {
    console.log(`[SmogSathi API] Received ${signal}, shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}
