import { useCallback, useEffect, useRef, useState } from "react";
import { fetchAirQuality } from "../services/airQualityApi.js";

const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Fetches and caches Open-Meteo air quality data for the selected coordinates.
 * Clears stale data when switching to a different coordinate pair and aborts superseded requests.
 */
export function useAirQuality(selectedLocation, isOnline) {
  const cacheRef = useRef(new Map());
  const activeKeyRef = useRef(null);
  const manualControllerRef = useRef(null);

  const [state, setState] = useState({
    status: "loading",
    data: null,
    error: null,
  });

  const load = useCallback(
    async ({ force = false, signal } = {}) => {
      const lat = selectedLocation?.latitude;
      const lon = selectedLocation?.longitude;

      if (typeof lat !== "number" || typeof lon !== "number") {
        activeKeyRef.current = null;
        setState({
          status: "unavailable",
          data: null,
          error:
            "Select a preset city, search a location, or grant GPS access to resolve coordinates.",
        });
        return;
      }

      const cacheKey = `${lat.toFixed(2)}:${lon.toFixed(2)}`;
      const isSameLocation = activeKeyRef.current === cacheKey;
      activeKeyRef.current = cacheKey;

      const cached = cacheRef.current.get(cacheKey);
      if (!force && cached && Date.now() < cached.expiresAt) {
        setState({
          status: "ready",
          data: cached.data,
          error: null,
        });
        return;
      }

      if (!isOnline) {
        setState((prev) => ({
          status: "offline",
          data: isSameLocation ? prev.data : null,
          error: "Browser is offline. Reconnect to fetch live air quality data.",
        }));
        return;
      }

      setState((prev) => ({
        status: "loading",
        data: isSameLocation ? prev.data : null,
        error: null,
      }));

      try {
        const data = await fetchAirQuality(lat, lon, signal);
        cacheRef.current.set(cacheKey, {
          data,
          expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
        });
        setState({
          status: "ready",
          data,
          error: null,
        });
      } catch (error) {
        if (error.name === "AbortError") return;
        setState((prev) => ({
          status: "error",
          data: isSameLocation ? prev.data : null,
          error: error.message || "Failed to load air quality data.",
        }));
      }
    },
    [selectedLocation?.latitude, selectedLocation?.longitude, isOnline]
  );

  useEffect(() => {
    const controller = new AbortController();
    load({ force: false, signal: controller.signal });
    return () => {
      controller.abort();
      manualControllerRef.current?.abort();
    };
  }, [load]);

  const refresh = useCallback(() => {
    manualControllerRef.current?.abort();
    const controller = new AbortController();
    manualControllerRef.current = controller;
    return load({ force: true, signal: controller.signal });
  }, [load]);

  return {
    ...state,
    refresh,
  };
}
