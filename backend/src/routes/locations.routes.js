import { Router } from "express";
import { searchLocations } from "../services/geocodingService.js";

const locationsRouter = Router();

/**
 * GET /api/v1/locations/search?q=<city>&count=6
 * Resolves a location name into coordinates via Open-Meteo Geocoding API.
 */
locationsRouter.get("/search", async (req, res, next) => {
  try {
    const result = await searchLocations(req.query.q, {
      count: req.query.count,
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

export default locationsRouter;
