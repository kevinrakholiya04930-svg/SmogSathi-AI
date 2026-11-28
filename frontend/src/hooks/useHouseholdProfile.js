import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_PROFILE,
  loadProfile,
  normalizeProfile,
  resetProfile,
  saveProfile,
  validateProfile,
} from "../services/profileService.js";
import { setPreference } from "../utils/storage.js";
import { PROFILE_STORAGE_KEY } from "../services/profileService.js";

/**
 * Reusable hook managing household and lifestyle preferences in LocalStorage.
 */
export function useHouseholdProfile(selectedLocation) {
  const [profile, setProfile] = useState(() =>
    loadProfile(null, selectedLocation || DEFAULT_PROFILE.location)
  );
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    if (!selectedLocation?.label) return;
    setProfile((prev) => {
      if (
        prev.location?.id === selectedLocation.id &&
        prev.location?.label === selectedLocation.label &&
        prev.location?.latitude === selectedLocation.latitude &&
        prev.location?.longitude === selectedLocation.longitude
      ) {
        return prev;
      }

      const updated = normalizeProfile({ ...prev, location: selectedLocation });
      if (updated.isConfigured) {
        setPreference(PROFILE_STORAGE_KEY, updated);
      }
      return updated;
    });
  }, [selectedLocation]);

  const saveProfileData = useCallback(
    (draft) => {
      const candidate = {
        ...draft,
        location: draft.location || selectedLocation || profile.location,
      };
      const result = saveProfile(candidate);
      if (!result.ok) {
        setValidationErrors(result.errors);
        return result;
      }

      setValidationErrors({});
      setProfile(result.profile);
      return result;
    },
    [selectedLocation, profile.location]
  );

  const quickStartWithDefaults = useCallback(() => {
    const result = saveProfile({
      ...DEFAULT_PROFILE,
      location: selectedLocation || DEFAULT_PROFILE.location,
    });
    if (result.ok) {
      setValidationErrors({});
      setProfile(result.profile);
    }
    return result;
  }, [selectedLocation]);

  const resetProfileData = useCallback(() => {
    const fresh = resetProfile(null, selectedLocation || DEFAULT_PROFILE.location);
    setValidationErrors({});
    setProfile(fresh);
    return fresh;
  }, [selectedLocation]);

  const validateDraft = useCallback((draft) => {
    const result = validateProfile(draft);
    setValidationErrors(result.errors);
    return result;
  }, []);

  return {
    profile,
    validationErrors,
    saveProfileData,
    quickStartWithDefaults,
    resetProfileData,
    validateDraft,
    clearErrors: () => setValidationErrors({}),
  };
}
