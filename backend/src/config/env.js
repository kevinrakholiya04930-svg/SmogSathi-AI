import dotenv from "dotenv";

dotenv.config();

const parsePort = (rawPort, fallback = 5000) => {
  const parsed = Number.parseInt(rawPort ?? "", 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 65535) {
    return fallback;
  }
  return parsed;
};

/**
 * Validated runtime configuration loaded from environment variables.
 * Secrets remain strictly server-side and are never serialized to clients.
 */
export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port: parsePort(process.env.PORT, 5000),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  openMeteoAqiBaseUrl:
    process.env.OPEN_METEO_AQI_BASE_URL ||
    "https://air-quality-api.open-meteo.com/v1/air-quality",
  openMeteoGeocodingBaseUrl:
    process.env.OPEN_METEO_GEOCODING_BASE_URL ||
    "https://geocoding-api.open-meteo.com/v1/search",
});
