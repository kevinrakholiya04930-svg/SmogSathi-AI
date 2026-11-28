import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROFILE,
  loadProfile,
  normalizeProfile,
  resetProfile,
  saveProfile,
  validateProfile,
} from "../src/services/profileService.js";

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
}

describe("profileService", () => {
  it("normalizes partial inputs using sensible defaults", () => {
    const normalized = normalizeProfile({ householdSize: 4 });

    expect(normalized.householdSize).toBe(4);
    expect(normalized.commuteMode).toBe(DEFAULT_PROFILE.commuteMode);
    expect(normalized.outdoorActivity).toBe(DEFAULT_PROFILE.outdoorActivity);
    expect(normalized.scheduleType).toBe(DEFAULT_PROFILE.scheduleType);
    expect(normalized.cookingFuel).toBe(DEFAULT_PROFILE.cookingFuel);
    expect(normalized.indoorFiltration).toBe(DEFAULT_PROFILE.indoorFiltration);
    expect(normalized.ventilationOption).toBe(DEFAULT_PROFILE.ventilationOption);
    expect(normalized.sustainabilityGoals).toEqual(
      DEFAULT_PROFILE.sustainabilityGoals
    );
    expect(normalized.isConfigured).toBe(false);
  });

  it("validates household size and enum fields", () => {
    const invalidSize = validateProfile({ ...DEFAULT_PROFILE, householdSize: 0 });
    expect(invalidSize.valid).toBe(false);
    expect(invalidSize.errors.householdSize).toBeTruthy();

    const invalidFloat = validateProfile({
      ...DEFAULT_PROFILE,
      householdSize: 2.5,
    });
    expect(invalidFloat.valid).toBe(false);

    const invalidEnum = validateProfile({
      ...DEFAULT_PROFILE,
      commuteMode: "helicopter",
      cookingFuel: "unknown",
    });
    expect(invalidEnum.valid).toBe(false);
    expect(invalidEnum.errors.commuteMode).toBeTruthy();
    expect(invalidEnum.errors.cookingFuel).toBeTruthy();

    const validResult = validateProfile(DEFAULT_PROFILE);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toEqual({});
  });

  it("saves, loads, updates, and resets profile in storage", () => {
    const storage = createMemoryStorage();

    expect(loadProfile(storage).isConfigured).toBe(false);

    const saved = saveProfile(
      {
        ...DEFAULT_PROFILE,
        householdSize: 5,
        sensitiveGroups: ["children", "older_adults"],
        commuteMode: "car",
        scheduleType: "early_morning",
        smokeHabits: ["incense_candles"],
        sustainabilityGoals: ["reduce_car_trips"],
      },
      storage
    );

    expect(saved.ok).toBe(true);
    expect(saved.profile.isConfigured).toBe(true);
    expect(saved.profile.activityWindow).toBe("morning");
    expect(typeof saved.profile.updatedAt).toBe("string");

    const loaded = loadProfile(storage);
    expect(loaded.householdSize).toBe(5);
    expect(loaded.sensitiveGroups).toEqual(["children", "older_adults"]);
    expect(loaded.smokeHabits).toEqual(["incense_candles"]);

    const reset = resetProfile(storage);
    expect(reset.isConfigured).toBe(false);
    expect(loadProfile(storage).isConfigured).toBe(false);
  });

  it("does not store unexpected PII and rejects or sanitizes invalid array values", () => {
    const storage = createMemoryStorage();
    const rejected = saveProfile(
      {
        ...DEFAULT_PROFILE,
        sensitiveGroups: ["children", "invalid_tag"],
      },
      storage
    );
    expect(rejected.ok).toBe(false);
    expect(rejected.errors.sensitiveGroups).toBeTruthy();

    const sanitized = normalizeProfile({
      ...DEFAULT_PROFILE,
      sensitiveGroups: ["children", "invalid_tag", "children"],
    });
    expect(sanitized.sensitiveGroups).toEqual(["children"]);

    const result = saveProfile(
      {
        ...DEFAULT_PROFILE,
        name: "Should Not Persist",
        email: "hidden@example.com",
        sensitiveGroups: ["children", "children"],
      },
      storage
    );

    expect(result.ok).toBe(true);
    expect(result.profile).not.toHaveProperty("name");
    expect(result.profile).not.toHaveProperty("email");
    expect(result.profile.sensitiveGroups).toEqual(["children"]);
  });
});
