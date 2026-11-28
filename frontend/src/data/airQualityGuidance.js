export {
  COMMUTE_MODES,
  COOKING_FUELS,
  DEFAULT_PROFILE,
  INDOOR_FILTRATION_OPTIONS,
  SENSITIVE_GROUP_OPTIONS,
} from "../services/profileService.js";

export const CITY_PRESETS = [
  { id: "delhi", label: "New Delhi (NCR)", latitude: 28.6139, longitude: 77.209 },
  { id: "gurugram", label: "Gurugram", latitude: 28.4595, longitude: 77.0266 },
  { id: "noida", label: "Noida", latitude: 28.5355, longitude: 77.391 },
  { id: "ghaziabad", label: "Ghaziabad", latitude: 28.6692, longitude: 77.4538 },
  { id: "lucknow", label: "Lucknow", latitude: 26.8467, longitude: 80.9462 },
  { id: "kanpur", label: "Kanpur", latitude: 26.4499, longitude: 80.3319 },
  { id: "patna", label: "Patna", latitude: 25.5941, longitude: 85.1376 },
  { id: "chandigarh", label: "Chandigarh", latitude: 30.7333, longitude: 76.7794 },
  { id: "kolkata", label: "Kolkata", latitude: 22.5726, longitude: 88.3639 },
  { id: "mumbai", label: "Mumbai", latitude: 19.076, longitude: 72.8777 },
];

export const US_AQI_SCALE = [
  {
    band: "Good",
    range: "0–50",
    max: 50,
    tone: "bg-emerald-100 text-emerald-900 border-emerald-200",
    guidance: "Minimal impact; safe for normal outdoor routines.",
  },
  {
    band: "Moderate",
    range: "51–100",
    max: 100,
    tone: "bg-lime-100 text-lime-900 border-lime-200",
    guidance: "Unusually sensitive individuals should monitor symptoms.",
  },
  {
    band: "Unhealthy (Sensitive)",
    range: "101–150",
    max: 150,
    tone: "bg-amber-100 text-amber-900 border-amber-200",
    guidance: "Children, seniors, and asthma patients should limit outdoor exertion.",
  },
  {
    band: "Unhealthy",
    range: "151–200",
    max: 200,
    tone: "bg-orange-100 text-orange-900 border-orange-200",
    guidance: "Shift outdoor routines indoors; wear fitted N95 masks outside.",
  },
  {
    band: "Very Unhealthy",
    range: "201–300",
    max: 300,
    tone: "bg-rose-100 text-rose-900 border-rose-200",
    guidance: "Keep windows sealed during inversion; avoid outdoor exercise.",
  },
  {
    band: "Hazardous",
    range: "301+",
    max: Infinity,
    tone: "bg-red-200 text-red-950 border-red-300",
    guidance: "Stay indoors with air filtration; minimize all outdoor trips.",
  },
];

export const EUROPEAN_AQI_SCALE = [
  { band: "Good", max: 20, tone: "bg-emerald-100 text-emerald-900 border-emerald-200" },
  { band: "Fair", max: 40, tone: "bg-lime-100 text-lime-900 border-lime-200" },
  { band: "Moderate", max: 60, tone: "bg-amber-100 text-amber-900 border-amber-200" },
  { band: "Poor", max: 80, tone: "bg-orange-100 text-orange-900 border-orange-200" },
  { band: "Very Poor", max: 100, tone: "bg-rose-100 text-rose-900 border-rose-200" },
  { band: "Extremely Poor", max: Infinity, tone: "bg-red-200 text-red-950 border-red-300" },
];

export function classifyUsAqi(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return US_AQI_SCALE.find((tier) => value <= tier.max) || US_AQI_SCALE.at(-1);
}

export function classifyEuropeanAqi(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return (
    EUROPEAN_AQI_SCALE.find((tier) => value <= tier.max) ||
    EUROPEAN_AQI_SCALE.at(-1)
  );
}

export const POLLUTANT_DEFINITIONS = [
  {
    code: "PM2.5",
    apiKey: "pm2_5",
    name: "Fine Particulate Matter",
    unit: "μg/m³",
    sources: "Vehicle exhaust, crop residue, biomass & waste burning",
    healthImpact: "Penetrates deep into lungs and bloodstream during winter inversion.",
  },
  {
    code: "PM10",
    apiKey: "pm10",
    name: "Coarse Particulate Matter",
    unit: "μg/m³",
    sources: "Road dust, construction activity, unpaved shoulders",
    healthImpact: "Irritates airways, eyes, and throat, especially in children.",
  },
  {
    code: "NO2",
    apiKey: "nitrogen_dioxide",
    name: "Nitrogen Dioxide",
    unit: "μg/m³",
    sources: "Diesel/petrol traffic congestion, power backup generators",
    healthImpact: "Triggers asthma flare-ups and lowers respiratory immunity.",
  },
  {
    code: "SO2",
    apiKey: "sulphur_dioxide",
    name: "Sulphur Dioxide",
    unit: "μg/m³",
    sources: "Industrial fuel combustion and coal-fired utilities",
    healthImpact: "Causes bronchoconstriction and worsens chronic bronchitis.",
  },
  {
    code: "CO",
    apiKey: "carbon_monoxide",
    name: "Carbon Monoxide",
    unit: "μg/m³",
    sources: "Idling engines, indoor biomass/charcoal heating",
    healthImpact: "Reduces oxygen delivery in enclosed or poorly ventilated spaces.",
  },
  {
    code: "O3",
    apiKey: "ozone",
    name: "Ground-Level Ozone",
    unit: "μg/m³",
    sources: "Sunlight reactions with traffic & solvent emissions",
    healthImpact: "Inflames lung lining during mid-afternoon peak hours.",
  },
];

export const CHAT_STARTER_PROMPTS = [
  "What indoor air hacks work without buying an expensive purifier?",
  "When is the safest time today for kids or seniors to step outside?",
  "How does switching one car trip to metro impact winter smog?",
  "How can our apartment community cut local winter emissions?",
];
