import { Router } from "express";
import { env } from "../config/env.js";
import { createRateLimiter } from "../middleware/rateLimiter.js";
import {
  generateAssistantReply,
  isGeminiConfigured,
} from "../services/geminiService.js";

export function createAssistantRouter({
  rateLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 15 }),
  generateReply = generateAssistantReply,
} = {}) {
  const router = Router();

  router.get("/status", (_req, res) => {
    res.status(200).json({
      configured: isGeminiConfigured(env.geminiApiKey),
      model: env.geminiModel,
    });
  });

  router.post(
    "/chat",
    rateLimiter,
    async (req, res, next) => {
      try {
        const result = await generateReply(req.body);
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}

export default createAssistantRouter();
