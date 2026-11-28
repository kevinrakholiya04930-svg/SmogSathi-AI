import { getPreference, removePreference, setPreference } from "../utils/storage.js";

export const PROFILE_STORAGE_KEY = "profile";
export const PROFILE_SCHEMA_VERSION = 1;

export const SENSITIVE_GROUP_OPTIONS = [
  { id: "children", label: "Infants or school-age children" },
  { id: "older_adults", label: "Older adults (60+)" },
  { id: "respiratory", label: "Asthma or respiratory sensitivity" },
];

export const COMMUTE_MODES = [
  { value: "car", label: "Private Car" },
  { value: "two_wheeler", label: "Two-Wheeler" },
  { value: "public_transit", label: "Metro / Public Bus" },
  { value: "walk_cycle", label: "Walking / Cycling" },
  { value: "wfh", label: "Mostly Work from Home" },
];

export const OUTDOOR_ACTIVITY_OPTIONS = [
  { value: "light_errands", label: "Daily errands & school runs" },
  { value: "commute_only", label: "Mainly commuting" },
  { value: "exercise_sports", label: "Outdoor walking, running, or sports" },
  { value: "outdoor_work", label: "Extended outdoor work" },
  { value: "mostly_indoors", label: "Mostly indoors" },
];

export const SCHEDULE_OPTIONS = [
  { value: "standard_day", label: "Standard daytime (9 AM – 6 PM)", activityWindow: "afternoon" },
  { value: "early_morning", label: "Early morning start (6 – 9 AM)", activityWindow: "morning" },
  { value: "flexible_hybrid", label: "Flexible / hybrid schedule", activityWindow: "flexible" },
  { value: "evening_shift", label: "Afternoon / evening schedule", activityWindow: "evening" },
];

export const COOKING_FUELS = [
  { value: "lpg", label: "LPG / Piped Natural Gas" },
  { value: "induction", label: "Electric / Induction" },
  { value: "solid_fuel", label: "Wood / Coal / Biomass" },
];

export const SMOKE_HABIT_OPTIONS = [
  { id: "incense_candles", label: "Incense sticks, dhoop, or scented candles" },
  { id: "frequent_frying", label: "High-heat frying or tadka without exhaust" },
  { id: "solid_heating", label: "Coal/wood brazier or indoor open heating" },
  { id: "tobacco_smoke", label: "Indoor cigarette or tobacco smoke" },
];

export const INDOOR_FILTRATION_OPTIONS = [
  { value: "none", label: "No air purifier currently" },
  { value: "hepa_purifier", label: "True HEPA purifier" },
  { value: "diy_corsibox", label: "DIY MERV-13 / box-fan filter" },
];

export const VENTILATION_OPTIONS = [
  { value: "natural_windows", label: "Windows & cross-ventilation" },
  { value: "exhaust_fans", label: "Kitchen/bathroom exhaust fans" },
  { value: "sealed_ac", label: "Mostly sealed rooms / AC" },
  { value: "limited", label: "Limited window openings" },
];

export const SUSTAINABILITY_GOAL_OPTIONS = [
  { id: "cleaner_indoor_air", label: "Keep indoor air safer without high cost" },
  { id: "reduce_car_trips", label: "Cut solo vehicle trips & fuel emissions" },
  { id: "zero_waste_burning", label: "Prevent neighborhood leaf/waste burning" },
  { id: "energy_efficiency", label: "Lower household energy & smoke footprint" },
];

export const PROFILE_FIELD_REASONS = {
  location:
    "Matches outdoor guidance to your city's local smog and forecast conditions.",
  householdSize:
    "Helps scale practical indoor ventilation and shared commute ideas for your home.",
  sensitiveGroups:
    "Optional. Prioritizes stricter exposure precautions if children, seniors, or sensitive lungs are at home.",
  commuteMode:
    "Identifies realistic lower-emission travel swaps and roadside exposure protections.",
  outdoorActivity:
    "Estimates how deeply and how long family members breathe outdoor air.",
  scheduleType:
    "Helps align outdoor errands and ventilation with cleaner afternoon dispersion hours.",
  cookingFuel:
    "Cooking fuel strongly affects indoor PM2.5 and carbon monoxide buildup during closed winter days.",
  smokeHabits:
    "Optional. Flags avoidable indoor combustion sources you can pause on high-smog days.",
  indoorFiltration:
    "Tailors clean-air room tips to what you already have—or zero-cost alternatives.",
  ventilationOption:
    "Determines the safest timing and airflow approach for your home layout.",
  sustainabilityGoals:
    "Optional. Focuses suggestions on the climate and community outcomes you care about most.",
};

export const DEFAULT_PROFILE = Object.freeze({
  version: PROFILE_SCHEMA_VERSION,
  isConfigured: false,
  location: {
    id: "delhi",
    label: "New Delhi (NCR)",
    latitude: 28.6139,
    longitude: 77.209,
  },
  householdSize: 3,
  sensitiveGroups: [],
  commuteMode: "public_transit",
  outdoorActivity: "light_errands",
  scheduleType: "standard_day",
  activityWindow: "afternoon",
  cookingFuel: "lpg",
  smokeHabits: [],
  indoorFiltration: "none",
  ventilationOption: "natural_windows",
  sustainabilityGoals: ["cleaner_indoor_air", "reduce_car_trips"],
  updatedAt: null,
});

const VALID_SETS = {
  sensitiveGroups: new Set(SENSITIVE_GROUP_OPTIONS.map((o) => o.id)),
  commuteMode: new Set(COMMUTE_MODES.map((o) => o.value)),
  outdoorActivity: new Set(OUTDOOR_ACTIVITY_OPTIONS.map((o) => o.value)),
  scheduleType: new Set(SCHEDULE_OPTIONS.map((o) => o.value)),
  cookingFuel: new Set(COOKING_FUELS.map((o) => o.value)),
  smokeHabits: new Set(SMOKE_HABIT_OPTIONS.map((o) => o.id)),
  indoorFiltration: new Set(INDOOR_FILTRATION_OPTIONS.map((o) => o.value)),
  ventilationOption: new Set(VENTILATION_OPTIONS.map((o) => o.value)),
  sustainabilityGoals: new Set(SUSTAINABILITY_GOAL_OPTIONS.map((o) => o.id)),
};

function sanitizeArray(values, allowedSet, fallback = []) {
  if (!Array.isArray(values)) return [...fallback];
  return Array.from(new Set(values.filter((item) => allowedSet.has(item))));
}

function sanitizeLocation(location, fallbackLocation = DEFAULT_PROFILE.location) {
  if (!location || typeof location !== "object") {
    return { ...fallbackLocation };
  }

  const label =
    typeof location.label === "string" && location.label.trim()
      ? location.label.trim().slice(0, 100)
      : fallbackLocation.label;

  const hasValidCoords =
    typeof location.latitude === "number" &&
    Number.isFinite(location.latitude) &&
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    typeof location.longitude === "number" &&
    Number.isFinite(location.longitude) &&
    location.longitude >= -180 &&
    location.longitude <= 180;

  return {
    id: typeof location.id === "string" && location.id ? location.id : fallbackLocation.id,
    label,
    latitude: hasValidCoords ? location.latitude : null,
    longitude: hasValidCoords ? location.longitude : null,
  };
}

/**
 * Validates a raw profile input object without mutating it.
 * Returns { valid, errors } where errors maps field names to user-facing messages.
 */
export function validateProfile(input) {
  const errors = {};
  if (!input || typeof input !== "object") {
    return { valid: false, errors: { form: "Profile data is invalid." } };
  }

  const size = Number(input.householdSize);
  if (!Number.isInteger(size) || size < 1 || size > 20) {
    errors.householdSize = "Household size must be a whole number between 1 and 20.";
  }

  if (input.location !== undefined) {
    const label = input.location?.label;
    if (typeof label !== "string" || label.trim().length < 2) {
      errors.location = "Please select or enter a valid city or location.";
    }
  }

  const enumChecks = [
    ["commuteMode", "Select a valid commute method."],
    ["outdoorActivity", "Select a valid typical outdoor activity."],
    ["scheduleType", "Select a valid work or school schedule."],
    ["cookingFuel", "Select a valid indoor cooking fuel."],
    ["indoorFiltration", "Select a valid indoor filtration option."],
    ["ventilationOption", "Select a valid ventilation option."],
  ];

  for (const [field, message] of enumChecks) {
    if (input[field] !== undefined && !VALID_SETS[field].has(input[field])) {
      errors[field] = message;
    }
  }

  if (
    input.sensitiveGroups !== undefined &&
    (!Array.isArray(input.sensitiveGroups) ||
      input.sensitiveGroups.some((item) => !VALID_SETS.sensitiveGroups.has(item)))
  ) {
    errors.sensitiveGroups = "Contains an unrecognized sensitive group option.";
  }

  if (
    input.smokeHabits !== undefined &&
    (!Array.isArray(input.smokeHabits) ||
      input.smokeHabits.some((item) => !VALID_SETS.smokeHabits.has(item)))
  ) {
    errors.smokeHabits = "Contains an unrecognized indoor smoke habit option.";
  }

  if (
    input.sustainabilityGoals !== undefined &&
    (!Array.isArray(input.sustainabilityGoals) ||
      input.sustainabilityGoals.some((item) => !VALID_SETS.sustainabilityGoals.has(item)))
  ) {
    errors.sustainabilityGoals = "Contains an unrecognized sustainability goal.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Normalizes any partial or legacy profile into the structured schema using sensible defaults.
 */
export function normalizeProfile(raw = {}, fallbackLocation = DEFAULT_PROFILE.location) {
  const source = raw && typeof raw === "object" ? raw : {};
  const sizeNum = Number(source.householdSize);
  const householdSize =
    Number.isInteger(sizeNum) && sizeNum >= 1 && sizeNum <= 20
      ? sizeNum
      : DEFAULT_PROFILE.householdSize;

  const scheduleType = VALID_SETS.scheduleType.has(source.scheduleType)
    ? source.scheduleType
    : DEFAULT_PROFILE.scheduleType;

  const matchedSchedule = SCHEDULE_OPTIONS.find((s) => s.value === scheduleType);

  return {
    version: PROFILE_SCHEMA_VERSION,
    isConfigured: Boolean(source.isConfigured),
    location: sanitizeLocation(source.location, fallbackLocation),
    householdSize,
    sensitiveGroups: sanitizeArray(
      source.sensitiveGroups,
      VALID_SETS.sensitiveGroups,
      DEFAULT_PROFILE.sensitiveGroups
    ),
    commuteMode: VALID_SETS.commuteMode.has(source.commuteMode)
      ? source.commuteMode
      : DEFAULT_PROFILE.commuteMode,
    outdoorActivity: VALID_SETS.outdoorActivity.has(source.outdoorActivity)
      ? source.outdoorActivity
      : DEFAULT_PROFILE.outdoorActivity,
    scheduleType,
    activityWindow:
      matchedSchedule?.activityWindow || DEFAULT_PROFILE.activityWindow,
    cookingFuel: VALID_SETS.cookingFuel.has(source.cookingFuel)
      ? source.cookingFuel
      : DEFAULT_PROFILE.cookingFuel,
    smokeHabits: sanitizeArray(
      source.smokeHabits,
      VALID_SETS.smokeHabits,
      DEFAULT_PROFILE.smokeHabits
    ),
    indoorFiltration: VALID_SETS.indoorFiltration.has(source.indoorFiltration)
      ? source.indoorFiltration
      : DEFAULT_PROFILE.indoorFiltration,
    ventilationOption: VALID_SETS.ventilationOption.has(source.ventilationOption)
      ? source.ventilationOption
      : DEFAULT_PROFILE.ventilationOption,
    sustainabilityGoals: sanitizeArray(
      source.sustainabilityGoals,
      VALID_SETS.sustainabilityGoals,
      DEFAULT_PROFILE.sustainabilityGoals
    ),
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : null,
  };
}

export function loadProfile(customStorage = null, fallbackLocation = DEFAULT_PROFILE.location) {
  const stored = getPreference(PROFILE_STORAGE_KEY, null, customStorage);
  if (!stored) {
    return normalizeProfile(DEFAULT_PROFILE, fallbackLocation);
  }
  return normalizeProfile(stored, fallbackLocation);
}

export function saveProfile(draft, customStorage = null) {
  const validation = validateProfile(draft);
  if (!validation.valid) {
    return {
      ok: false,
      errors: validation.errors,
      profile: null,
    };
  }

  const normalized = normalizeProfile({
    ...draft,
    isConfigured: true,
    updatedAt: new Date().toISOString(),
  });

  const persisted = setPreference(PROFILE_STORAGE_KEY, normalized, customStorage);
  return {
    ok: persisted,
    errors: persisted ? {} : { form: "Unable to save preferences to LocalStorage." },
    profile: normalized,
  };
}

export function resetProfile(customStorage = null, fallbackLocation = DEFAULT_PROFILE.location) {
  removePreference(PROFILE_STORAGE_KEY, customStorage);
  return normalizeProfile(DEFAULT_PROFILE, fallbackLocation);
}
