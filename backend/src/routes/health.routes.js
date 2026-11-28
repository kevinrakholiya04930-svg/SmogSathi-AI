import { Router } from "express";
import { env } from "../config/env.js";

const healthRouter = Router();

/**
 * GET /api/v1/health
 * Lightweight service readiness check without exposing secrets.
 */
healthRouter.get("/", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "smogsathi-backend",
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

export default healthRouter;
