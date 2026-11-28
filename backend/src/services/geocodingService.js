import { env } from "../config/env.js";
import { TtlCache } from "../utils/ttlCache.js";

const geocodingCache = new TtlCache({
  ttlMs: 60 * 60 * 1000, // 60 minutes for location coordinates
  maxEntries: 200,
});

function createHttpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

/**
 * Resolves a city or location name into geographic coordinates via Open-Meteo Geocoding API.
 */
export async function searchLocations(query, { fetchImpl = fetch, count = 6 } = {}) {
  const normalized = (query ?? "").trim();
  if (normalized.length < 2 || normalized.length > 100) {
    throw createHttpError(
      400,
      "INVALID_LOCATION_QUERY",
      "Location query must be between 2 and 100 characters."
    );
  }

  const safeCount = Math.min(Math.max(Number.parseInt(count, 10) || 6, 1), 10);
  const cacheKey = `${normalized.toLowerCase()}::${safeCount}`;

  const { value, cached } = await geocodingCache.getOrLoad(cacheKey, async () => {
    const url = new URL(env.openMeteoGeocodingBaseUrl);
    url.searchParams.set("name", normalized);
    url.searchParams.set("count", String(safeCount));
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    let response;
    try {
      response = await fetchImpl(url.toString(), {
        signal: AbortSignal.timeout(8000),
      });
    } catch (error) {
      const isTimeout = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw createHttpError(
        isTimeout ? 504 : 502,
        isTimeout ? "GEOCODING_TIMEOUT" : "GEOCODING_NETWORK_ERROR",
        isTimeout
          ? "Location geocoding request timed out."
          : "Unable to reach Open-Meteo Geocoding service."
      );
    }

    if (!response.ok) {
      throw createHttpError(
        502,
        "GEOCODING_UPSTREAM_ERROR",
        `Open-Meteo Geocoding returned status ${response.status}.`
      );
    }

    const payload = await response.json();
    const rawResults = Array.isArray(payload?.results) ? payload.results : [];

    return rawResults.map((item) => ({
      id: `geo-${item.id}`,
      name: item.name,
      admin1: item.admin1 || null,
      country: item.country || null,
      countryCode: item.country_code || null,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone || null,
      label: [item.name, item.admin1, item.country].filter(Boolean).join(", "),
    }));
  });

  return {
    query: normalized,
    cached,
    source: "Open-Meteo Geocoding API",
    results: value,
  };
}

export function clearGeocodingCache() {
  geocodingCache.clear();
}
