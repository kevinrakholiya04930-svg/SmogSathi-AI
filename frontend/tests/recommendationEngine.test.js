import { describe, expect, it } from "vitest";
import {
  RECOMMENDATION_CATEGORIES,
  generateRecommendations,
} from "../src/engine/recommendationEngine.js";
import { DEFAULT_PROFILE } from "../src/services/profileService.js";

const REQUIRED_FIELDS = [
  "id",
  "category",
  "categoryLabel",
  "title",
  "action",
  "relevance",
  "priority",
  "trigger",
  "expectedBenefit",
  "benefitType",
  "alternative",
];

function makeAirQuality({
  usAqi = 238,
  europeanAqi = 146,
  pm25 = 255.2,
  pm10 = 257,
  no2 = 65,
  hourly = [],
} = {}) {
  return {
    current: {
      time: "2026-11-28T01:00",
      indices: {
        usAqi: { value: usAqi },
        europeanAqi: { value: europeanAqi },
      },
      pollutants: {
        pm2_5: { value: pm25 },
        pm10: { value: pm10 },
        nitrogen_dioxide: { value: no2 },
        sulphur_dioxide: { value: 12 },
        carbon_monoxide: { value: 1200 },
        ozone: { value: 25 },
      },
    },
    forecast: { hourly },
  };
}

describe("recommendationEngine", () => {
  it("generates all 5 categories with complete structured fields", () => {
    const result = generateRecommendations({
      profile: {
        ...DEFAULT_PROFILE,
        isConfigured: true,
        commuteMode: "car",
        sensitiveGroups: ["children"],
        smokeHabits: ["incense_candles"],
      },
      airQualityData: makeAirQuality(),
      selectedLocation: { label: "New Delhi (NCR)" },
    });

    for (const categoryKey of Object.values(RECOMMENDATION_CATEGORIES)) {
      expect(result.byCategory[categoryKey].length).toBeGreaterThan(0);
    }

    for (const rec of result.recommendations) {
      for (const field of REQUIRED_FIELDS) {
        expect(rec[field]).toBeTruthy();
      }
      expect(["critical", "high", "medium", "low"]).toContain(rec.priority);
      expect(["qualitative", "quantitative_estimate"]).toContain(
        rec.benefitType
      );
      if (rec.benefitType === "quantitative_estimate") {
        expect(rec.calculationNote).toBeTruthy();
      }
    }
  });

  it("blocks vigorous outdoor exercise during severe pollution and protects sensitive groups", () => {
    const result = generateRecommendations({
      profile: {
        ...DEFAULT_PROFILE,
        isConfigured: true,
        outdoorActivity: "exercise_sports",
        sensitiveGroups: ["children", "respiratory"],
      },
      airQualityData: makeAirQuality({ usAqi: 245, pm25: 190 }),
      selectedLocation: { label: "Gurugram" },
    });

    const outdoor = result.byCategory[RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE];
    expect(outdoor[0].priority).toBe("critical");
    expect(outdoor[0].title.toLowerCase()).toContain("indoors");
    expect(outdoor.some((r) => r.id === "outdoor-sensitive-precaution")).toBe(
      true
    );
  });

  it("uses cautious fallback when live AQI data is unavailable", () => {
    const result = generateRecommendations({
      profile: {
        ...DEFAULT_PROFILE,
        isConfigured: true,
        outdoorActivity: "exercise_sports",
      },
      airQualityData: null,
      selectedLocation: { label: "Patna" },
    });

    const outdoor = result.byCategory[RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE];
    expect(result.context.severityTier).toBe("unavailable");
    expect(outdoor[0].id).toBe("outdoor-unverified-caution");
    expect(outdoor[0].priority).toBe("high");
  });

  it("produces distinctly different recommendations for two contrasting households and AQI conditions", () => {
    const delhiSevere = generateRecommendations({
      profile: {
        ...DEFAULT_PROFILE,
        isConfigured: true,
        householdSize: 4,
        sensitiveGroups: ["children"],
        commuteMode: "car",
        outdoorActivity: "exercise_sports",
        scheduleType: "early_morning",
        cookingFuel: "lpg",
        smokeHabits: ["incense_candles"],
        indoorFiltration: "none",
        ventilationOption: "natural_windows",
        sustainabilityGoals: ["zero_waste_burning", "reduce_car_trips"],
      },
      airQualityData: makeAirQuality({
        usAqi: 238,
        pm25: 210,
        pm10: 240,
        no2: 75,
        hourly: [
          { time: "2026-11-28T07:00", usAqi: 260 },
          { time: "2026-11-28T14:00", usAqi: 175 },
        ],
      }),
      selectedLocation: { label: "New Delhi (NCR)" },
    });

    const mumbaiModerate = generateRecommendations({
      profile: {
        ...DEFAULT_PROFILE,
        isConfigured: true,
        householdSize: 1,
        sensitiveGroups: [],
        commuteMode: "wfh",
        outdoorActivity: "light_errands",
        scheduleType: "flexible_hybrid",
        cookingFuel: "induction",
        smokeHabits: [],
        indoorFiltration: "hepa_purifier",
        ventilationOption: "sealed_ac",
        sustainabilityGoals: ["cleaner_indoor_air"],
      },
      airQualityData: makeAirQuality({
        usAqi: 54,
        europeanAqi: 24,
        pm25: 13.8,
        pm10: 28,
        no2: 18,
      }),
      selectedLocation: { label: "Mumbai" },
    });

    expect(delhiSevere.context.severityTier).toBe("severe_or_very_unhealthy");
    expect(mumbaiModerate.context.severityTier).toBe("moderate_or_good");
    expect(delhiSevere.recommendations[0].priority).toBe("critical");
    expect(mumbaiModerate.recommendations[0].priority).toBe("medium");

    const delhiIds = delhiSevere.recommendations.map((r) => r.id);
    const mumbaiIds = mumbaiModerate.recommendations.map((r) => r.id);
    expect(delhiIds).not.toEqual(mumbaiIds);
    expect(delhiIds).toContain("outdoor-shift-schedule-window");
    expect(
      delhiSevere.recommendations.find(
        (item) => item.id === "outdoor-shift-schedule-window"
      ).action
    ).toContain("14:00");
    expect(delhiIds).toContain("household-pause-smoke-habits");
    expect(delhiIds).toContain("commute-car-to-transit");
    expect(mumbaiIds).toContain("outdoor-moderate-window");
    expect(mumbaiIds).toContain("indoor-purifier-optimization");
    expect(mumbaiIds).toContain("commute-maintain-low-emission");
  });

  it("flags solid cooking fuel as critical and adds damp-mopping when PM10 is elevated", () => {
    const result = generateRecommendations({
      profile: {
        ...DEFAULT_PROFILE,
        isConfigured: true,
        cookingFuel: "solid_fuel",
      },
      airQualityData: makeAirQuality({ usAqi: 125, pm25: 45, pm10: 135 }),
      selectedLocation: { label: "Kanpur" },
    });

    const household =
      result.byCategory[RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION];
    const indoor = result.byCategory[RECOMMENDATION_CATEGORIES.INDOOR_AIR];

    expect(household[0].id).toBe("household-clean-cooking");
    expect(household[0].priority).toBe("critical");
    expect(indoor.some((r) => r.id === "indoor-damp-mopping-dust")).toBe(true);
  });
});
