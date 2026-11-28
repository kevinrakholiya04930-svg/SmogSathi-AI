import { describe, expect, it } from "vitest";
import {
  classifyEuropeanAqi,
  classifyUsAqi,
} from "../src/data/airQualityGuidance.js";

describe("AQI classification helpers", () => {
  it("classifies US AQI and European AQI on their distinct scales", () => {
    expect(classifyUsAqi(42)?.band).toBe("Good");
    expect(classifyUsAqi(180)?.band).toBe("Unhealthy");
    expect(classifyUsAqi(null)).toBeNull();

    expect(classifyEuropeanAqi(15)?.band).toBe("Good");
    expect(classifyEuropeanAqi(72)?.band).toBe("Poor");
    expect(classifyEuropeanAqi(undefined)).toBeNull();
  });
});

