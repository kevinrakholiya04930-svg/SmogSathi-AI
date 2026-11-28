import { Router } from "express";
import { fetchAirQualityByCoords } from "../services/airQualityService.js";

const airQualityRouter = Router();

/**
 * GET /api/v1/air-quality?latitude=<lat>&longitude=<lon>
 * Returns current modeled air quality and 24-hour forecast from Open-Meteo.
 */
airQualityRouter.get("/", async (req, res, next) => {
  try {
    const data = await fetchAirQualityByCoords({
      latitude: req.query.latitude,
      longitude: req.query.longitude,
    });
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

export default airQualityRouter;
