import { env } from "../config/env.js";
import { TtlCache } from "../utils/ttlCache.js";

const airQualityCache = new TtlCache({
  ttlMs: 10 * 60 * 1000, // 10 minutes per coordinate pair
  maxEntries: 200,
});

const CURRENT_VARIABLES = [
  "us_aqi",
  "european_aqi",
  "pm2_5",
  "pm10",
  "nitrogen_dioxide",
  "sulphur_dioxide",
  "carbon_monoxide",
  "ozone",
];

const HOURLY_VARIABLES = ["us_aqi", "european_aqi", "pm2_5", "pm10"];

function createHttpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function parseCoordinate(raw, min, max, label) {
  const value =
    typeof raw === "string"
      ? raw.trim()
      : typeof raw === "number"
        ? String(raw)
        : "";
  const isNumeric = /^[+-]?(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)(?:e[+-]?[0-9]+)?$/i.test(
    value
  );
  const num = isNumeric ? Number(value) : NaN;

  if (!Number.isFinite(num) || num < min || num > max) {
    throw createHttpError(
      400,
      "INVALID_COORDINATES",
      label + " must be a valid number between " + min + " and " + max + "."
    );
  }
  return num;
}

function toNullableNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function extractUpcomingForecast(hourly, currentTime) {
  const times = Array.isArray(hourly?.time) ? hourly.time : [];
  if (times.length === 0) return [];

  let startIndex = 0;
  if (typeof currentTime === "string") {
    const exactOrLater = times.findIndex((t) => t >= currentTime);
    if (exactOrLater !== -1) {
      startIndex = exactOrLater;
    }
  }

  return times.slice(startIndex, startIndex + 24).map((time, offset) => {
    const idx = startIndex + offset;
    return {
      time,
      usAqi: toNullableNumber(hourly?.us_aqi?.[idx]),
      europeanAqi: toNullableNumber(hourly?.european_aqi?.[idx]),
      pm2_5: toNullableNumber(hourly?.pm2_5?.[idx]),
      pm10: toNullableNumber(hourly?.pm10?.[idx]),
    };
  });
}

/**
 * Fetches current modeled air quality and hourly forecast from Open-Meteo Air Quality API.
 */
export async function fetchAirQualityByCoords(
  { latitude, longitude },
  { fetchImpl = fetch } = {}
) {
  const lat = parseCoordinate(latitude, -90, 90, "latitude");
  const lon = parseCoordinate(longitude, -180, 180, "longitude");

  const cacheKey = `${lat.toFixed(2)}:${lon.toFixed(2)}`;

  const { value, cached } = await airQualityCache.getOrLoad(cacheKey, async () => {
    const url = new URL(env.openMeteoAqiBaseUrl);
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lon));
    url.searchParams.set("current", CURRENT_VARIABLES.join(","));
    url.searchParams.set("hourly", HOURLY_VARIABLES.join(","));
    url.searchParams.set("timezone", "auto");
    url.searchParams.set("forecast_days", "2");

    let response;
    try {
      response = await fetchImpl(url.toString(), {
        signal: AbortSignal.timeout(8000),
      });
    } catch (error) {
      const isTimeout = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw createHttpError(
        isTimeout ? 504 : 502,
        isTimeout ? "AQI_UPSTREAM_TIMEOUT" : "AQI_NETWORK_ERROR",
        isTimeout
          ? "Open-Meteo Air Quality request timed out."
          : "Unable to reach Open-Meteo Air Quality API."
      );
    }

    if (!response.ok) {
      throw createHttpError(
        502,
        "AQI_UPSTREAM_ERROR",
        `Open-Meteo Air Quality API returned status ${response.status}.`
      );
    }

    const payload = await response.json();
    const current = payload?.current || {};
    const currentUnits = payload?.current_units || {};
    const hourlyUnits = payload?.hourly_units || {};

    return {
      source: {
        provider: "Open-Meteo Air Quality API",
        modelNote:
          "Model-derived atmospheric analysis and forecast (Copernicus CAMS), not a direct ground-level CPCB sensor measurement.",
      },
      coordinates: {
        latitude: toNullableNumber(payload?.latitude) ?? lat,
        longitude: toNullableNumber(payload?.longitude) ?? lon,
        elevation: toNullableNumber(payload?.elevation),
      },
      timezone: payload?.timezone || "GMT",
      timezoneAbbreviation: payload?.timezone_abbreviation || "GMT",
      retrievedAt: new Date().toISOString(),
      current: {
        time: typeof current.time === "string" ? current.time : null,
        indices: {
          usAqi: {
            value: toNullableNumber(current.us_aqi),
            label: "US AQI",
            scale: "US EPA Air Quality Index (0–500)",
            unit: currentUnits.us_aqi || "USAQI",
          },
          europeanAqi: {
            value: toNullableNumber(current.european_aqi),
            label: "European AQI",
            scale: "European Air Quality Index (EAQI)",
            unit: currentUnits.european_aqi || "EAQI",
          },
        },
        pollutants: {
          pm2_5: {
            value: toNullableNumber(current.pm2_5),
            unit: currentUnits.pm2_5 || "μg/m³",
          },
          pm10: {
            value: toNullableNumber(current.pm10),
            unit: currentUnits.pm10 || "μg/m³",
          },
          nitrogen_dioxide: {
            value: toNullableNumber(current.nitrogen_dioxide),
            unit: currentUnits.nitrogen_dioxide || "μg/m³",
          },
          sulphur_dioxide: {
            value: toNullableNumber(current.sulphur_dioxide),
            unit: currentUnits.sulphur_dioxide || "μg/m³",
          },
          carbon_monoxide: {
            value: toNullableNumber(current.carbon_monoxide),
            unit: currentUnits.carbon_monoxide || "μg/m³",
          },
          ozone: {
            value: toNullableNumber(current.ozone),
            unit: currentUnits.ozone || "μg/m³",
          },
        },
      },
      forecast: {
        units: {
          pm2_5: hourlyUnits.pm2_5 || "μg/m³",
          pm10: hourlyUnits.pm10 || "μg/m³",
          usAqi: hourlyUnits.us_aqi || "USAQI",
          europeanAqi: hourlyUnits.european_aqi || "EAQI",
        },
        hourly: extractUpcomingForecast(payload?.hourly, current.time),
      },
    };
  });

  return {
    ...value,
    cached,
  };
}

export function clearAirQualityCache() {
  airQualityCache.clear();
}
