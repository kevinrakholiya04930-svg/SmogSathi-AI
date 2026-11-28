import { Router } from "express";
import airQualityRoutes from "./airQuality.routes.js";
import assistantRoutes from "./assistant.routes.js";
import healthRoutes from "./health.routes.js";
import locationsRoutes from "./locations.routes.js";

const apiRouter = Router();

apiRouter.use("/health", healthRoutes);
apiRouter.use("/locations", locationsRoutes);
apiRouter.use("/air-quality", airQualityRoutes);
apiRouter.use("/assistant", assistantRoutes);

export default apiRouter;
