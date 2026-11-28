import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearAirQualityCache,
  fetchAirQualityByCoords,
} from "../src/services/airQualityService.js";
import {
  clearGeocodingCache,
  searchLocations,
} from "../src/services/geocodingService.js";

describe("geocodingService", () => {
  beforeEach(() => {
    clearGeocodingCache();
  });

  it("rejects queries shorter than 2 characters", async () => {
    await expect(searchLocations("a")).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_LOCATION_QUERY",
    });
  });

  it("maps Open-Meteo geocoding results and caches repeated queries", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            id: 1273294,
            name: "Delhi",
            admin1: "National Capital Territory of Delhi",
            country: "India",
            country_code: "IN",
            latitude: 28.65195,
            longitude: 77.23149,
            timezone: "Asia/Kolkata",
          },
        ],
      }),
    });

    const first = await searchLocations("Delhi", { fetchImpl: fetchMock });
    const second = await searchLocations("delhi", { fetchImpl: fetchMock });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(first.results[0]).toMatchObject({
      name: "Delhi",
      latitude: 28.65195,
      longitude: 77.23149,
    });
  });
});

describe("airQualityService", () => {
  beforeEach(() => {
    clearAirQualityCache();
  });

  it("rejects out-of-range coordinates", async () => {
    await expect(
      fetchAirQualityByCoords({ latitude: "999", longitude: "77.2" })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_COORDINATES",
    });
  });

  it("normalizes Open-Meteo response, preserves nulls, and caches by coordinate", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        latitude: 28.6,
        longitude: 77.2,
        elevation: 216,
        timezone: "Asia/Kolkata",
        timezone_abbreviation: "IST",
        current_units: {
          us_aqi: "USAQI",
          european_aqi: "EAQI",
          pm2_5: "μg/m³",
          pm10: "μg/m³",
        },
        current: {
          time: "2026-11-28T01:00",
          us_aqi: 212,
          european_aqi: 94,
          pm2_5: 138.4,
          pm10: 195.2,
          nitrogen_dioxide: 62.1,
          sulphur_dioxide: null,
          carbon_monoxide: 1420,
          ozone: 18.5,
        },
        hourly_units: {
          us_aqi: "USAQI",
          european_aqi: "EAQI",
          pm2_5: "μg/m³",
          pm10: "μg/m³",
        },
        hourly: {
          time: ["2026-11-28T00:00", "2026-11-28T01:00", "2026-11-28T02:00"],
          us_aqi: [205, 212, 220],
          european_aqi: [90, 94, 96],
          pm2_5: [130, 138.4, 145.1],
          pm10: [188, 195.2, null],
        },
      }),
    });

    const first = await fetchAirQualityByCoords(
      { latitude: 28.6139, longitude: 77.209 },
      { fetchImpl: fetchMock }
    );
    const second = await fetchAirQualityByCoords(
      { latitude: 28.6141, longitude: 77.2091 },
      { fetchImpl: fetchMock }
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(first.current.indices.usAqi.value).toBe(212);
    expect(first.current.indices.europeanAqi.value).toBe(94);
    expect(first.current.pollutants.sulphur_dioxide.value).toBeNull();
    expect(first.forecast.hourly).toHaveLength(2);
    expect(first.forecast.hourly[1].pm10).toBeNull();
  });
});
