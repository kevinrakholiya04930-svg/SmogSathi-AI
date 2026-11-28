import { describe, expect, it } from "vitest";
import {
  getPreference,
  removePreference,
  setPreference,
} from "../src/utils/storage.js";

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
}

describe("storage utility", () => {
  it("stores, reads, and removes namespaced preferences", () => {
    const memoryStorage = createMemoryStorage();

    expect(getPreference("profile", { city: "Delhi" }, memoryStorage)).toEqual({
      city: "Delhi",
    });

    const saved = setPreference(
      "profile",
      { city: "Gurugram", hasKids: true },
      memoryStorage
    );
    expect(saved).toBe(true);
    expect(getPreference("profile", null, memoryStorage)).toEqual({
      city: "Gurugram",
      hasKids: true,
    });

    expect(removePreference("profile", memoryStorage)).toBe(true);
    expect(getPreference("profile", null, memoryStorage)).toBeNull();
  });

  it("returns fallback when stored JSON is malformed", () => {
    const brokenStorage = createMemoryStorage();
    brokenStorage.setItem("smogsathi:broken", "{invalid-json");

    expect(getPreference("broken", { safe: true }, brokenStorage)).toEqual({
      safe: true,
    });
  });
});
