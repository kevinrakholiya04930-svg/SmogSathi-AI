import { useEffect, useState } from "react";
import { getPreference, setPreference } from "../utils/storage.js";

/**
 * React state synchronized with namespaced LocalStorage.
 */
export function usePersistedState(key, initialValue) {
  const [value, setValue] = useState(() => getPreference(key, initialValue));

  useEffect(() => {
    setPreference(key, value);
  }, [key, value]);

  return [value, setValue];
}
