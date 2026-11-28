const STORAGE_PREFIX = "smogsathi:";

function resolveStorage(customStorage) {
  if (customStorage) return customStorage;
  if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
    return globalThis.localStorage;
  }
  return null;
}

/**
 * Safely reads and parses a JSON value from storage.
 */
export function getPreference(key, fallback = null, customStorage = null) {
  const storage = resolveStorage(customStorage);
  if (!storage) return fallback;

  try {
    const raw = storage.getItem(`${STORAGE_PREFIX}${key}`);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Safely serializes and persists a JSON value to storage.
 */
export function setPreference(key, value, customStorage = null) {
  const storage = resolveStorage(customStorage);
  if (!storage) return false;

  try {
    storage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes a namespaced preference key from storage.
 */
export function removePreference(key, customStorage = null) {
  const storage = resolveStorage(customStorage);
  if (!storage) return false;

  try {
    storage.removeItem(`${STORAGE_PREFIX}${key}`);
    return true;
  } catch {
    return false;
  }
}
