import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import apiRouter from "./routes/index.js";

/**
 * Creates and configures the Express application instance.
 */
export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: [env.corsOrigin, "https://smog-sathi-ai-d7gu.vercel.app/api/v1"],
      methods: ["GET", "POST", "OPTIONS"],
    })
  );
  app.use(express.json({ limit: "32kb" }));

  app.use("/api/v1", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
