import { apiRequest } from "./apiClient.js";

/**
 * Resolves a city or location string into coordinates via backend geocoding.
 */
export function searchLocations(query, signal) {
  const params = new URLSearchParams({
    q: query.trim(),
    count: "6",
  });
  return apiRequest(`/locations/search?${params.toString()}`, {
    method: "GET",
    signal,
  });
}

/**
 * Fetches current modeled air quality and hourly forecast by coordinates.
 */
export function fetchAirQuality(latitude, longitude, signal) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
  });
  return apiRequest(`/air-quality?${params.toString()}`, {
    method: "GET",
    signal,
  });
}
