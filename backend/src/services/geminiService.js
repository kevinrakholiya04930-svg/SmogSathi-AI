import { env } from "../config/env.js";

const GEMINI_API_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";
const REQUEST_TIMEOUT_MS = 12000;
const STALE_DATA_THRESHOLD_MS = 60 * 60 * 1000;
const PLACEHOLDER_KEYS = new Set(["", "your_gemini_api_key_here"]);

export const SYSTEM_INSTRUCTION = [
  "You are SmogSathi AI, a practical urban air quality assistant helping families and communities navigate severe winter smog.",
  "Follow these strict rules in every reply:",
  "1. Explain current pollution conditions in plain, calm, understandable language.",
  "2. Recommend practical daily routines, indoor air-quality improvements, and sustainable alternatives adapted to the provided household profile.",
  "3. Clearly explain the direct impact of each suggested action.",
  "4. Only cite numbers present in the supplied air-quality data or recommendation-engine estimates. Never invent medical statistics, percentages, or unverified emission reductions.",
  "5. Never label US AQI or European AQI as India's CPCB AQI; always name the scale used (US EPA AQI or European EAQI) and note that Open-Meteo data is model-derived.",
  "6. If air-quality data is marked unavailable or stale in the context, state that clearly up front.",
  "7. Never give medical diagnoses or prescriptions; advise consulting a qualified clinician if symptoms such as wheezing or breathlessness occur.",
  "8. Keep responses concise, structured with short bullet points, and directly focused on the user's question.",
].join(" ");

function createHttpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

export function isGeminiConfigured(apiKey = env.geminiApiKey) {
  const trimmed = typeof apiKey === "string" ? apiKey.trim() : "";
  return trimmed.length > 0 && !PLACEHOLDER_KEYS.has(trimmed);
}

function sanitizeText(value, maxLen = 200) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function sanitizeAirQualityContext(airQuality) {
  if (!airQuality || typeof airQuality !== "object") {
    return {
      dataStatus: "unavailable",
      note: "No live Open-Meteo air-quality data is currently loaded.",
    };
  }

  const retrievedAt =
    typeof airQuality.retrievedAt === "string" ? airQuality.retrievedAt : null;
  let dataStatus = "available";
  if (retrievedAt) {
    const ageMs = Date.now() - Date.parse(retrievedAt);
    if (Number.isFinite(ageMs) && ageMs > STALE_DATA_THRESHOLD_MS) {
      dataStatus = "stale";
    }
  }

  const current = airQuality.current || {};
  const indices = current.indices || {};
  const pollutants = current.pollutants || {};

  return {
    dataStatus,
    modelTime: sanitizeText(current.time, 40) || null,
    retrievedAt,
    timezone: sanitizeText(airQuality.timezoneAbbreviation || airQuality.timezone, 30) || null,
    source: sanitizeText(airQuality.source?.provider, 80) || "Open-Meteo Air Quality API",
    usAqi: indices.usAqi?.value ?? null,
    europeanAqi: indices.europeanAqi?.value ?? null,
    pollutants: {
      pm2_5: pollutants.pm2_5?.value ?? null,
      pm10: pollutants.pm10?.value ?? null,
      nitrogen_dioxide: pollutants.nitrogen_dioxide?.value ?? null,
      sulphur_dioxide: pollutants.sulphur_dioxide?.value ?? null,
      carbon_monoxide: pollutants.carbon_monoxide?.value ?? null,
      ozone: pollutants.ozone?.value ?? null,
    },
  };
}

function sanitizeProfileContext(profile) {
  if (!profile || typeof profile !== "object") {
    return { configured: false };
  }

  return {
    configured: Boolean(profile.isConfigured),
    householdSize:
      typeof profile.householdSize === "number" ? profile.householdSize : null,
    sensitiveGroups: Array.isArray(profile.sensitiveGroups)
      ? profile.sensitiveGroups.slice(0, 5).map((item) => sanitizeText(item, 40))
      : [],
    commuteMode: sanitizeText(profile.commuteMode, 40) || null,
    outdoorActivity: sanitizeText(profile.outdoorActivity, 40) || null,
    scheduleType: sanitizeText(profile.scheduleType, 40) || null,
    cookingFuel: sanitizeText(profile.cookingFuel, 40) || null,
    smokeHabits: Array.isArray(profile.smokeHabits)
      ? profile.smokeHabits.slice(0, 5).map((item) => sanitizeText(item, 40))
      : [],
    indoorFiltration: sanitizeText(profile.indoorFiltration, 40) || null,
    ventilationOption: sanitizeText(profile.ventilationOption, 40) || null,
    sustainabilityGoals: Array.isArray(profile.sustainabilityGoals)
      ? profile.sustainabilityGoals.slice(0, 5).map((item) => sanitizeText(item, 40))
      : [],
  };
}

function sanitizeRecommendationsContext(recommendations) {
  if (!Array.isArray(recommendations)) return [];
  return recommendations.slice(0, 8).map((rec) => ({
    category: sanitizeText(rec?.categoryLabel || rec?.category, 50),
    priority: sanitizeText(rec?.priority, 20),
    title: sanitizeText(rec?.title, 120),
    action: sanitizeText(rec?.action, 220),
    expectedBenefit: sanitizeText(rec?.expectedBenefit, 180),
    benefitType: sanitizeText(rec?.benefitType, 30),
  }));
}

/**
 * Validates and normalizes incoming chat request payload.
 */
export function validateChatRequest(body) {
  if (!body || typeof body !== "object") {
    throw createHttpError(400, "INVALID_REQUEST", "Request body must be JSON.");
  }

  const message = sanitizeText(body.message, 1001);
  if (message.length < 2) {
    throw createHttpError(
      400,
      "INVALID_MESSAGE",
      "Please enter a question of at least 2 characters."
    );
  }
  if (message.length > 1000) {
    throw createHttpError(
      400,
      "MESSAGE_TOO_LONG",
      "Question must be 1000 characters or fewer."
    );
  }

  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const history = rawHistory
    .slice(-6)
    .filter(
      (turn) =>
        turn &&
        (turn.role === "user" || turn.role === "assistant") &&
        typeof turn.text === "string" &&
        turn.text.trim().length > 0
    )
    .map((turn) => ({
      role: turn.role === "assistant" ? "model" : "user",
      text: sanitizeText(turn.text, 1000),
    }));

  const locationLabel =
    sanitizeText(body.location?.label || body.location?.name, 100) ||
    "Unspecified location";

  return {
    message,
    history,
    context: {
      selectedLocation: {
        label: locationLabel,
        latitude:
          typeof body.location?.latitude === "number"
            ? body.location.latitude
            : null,
        longitude:
          typeof body.location?.longitude === "number"
            ? body.location.longitude
            : null,
      },
      airQuality: sanitizeAirQualityContext(body.airQuality),
      householdProfile: sanitizeProfileContext(body.profile),
      engineRecommendations: sanitizeRecommendationsContext(body.recommendations),
    },
  };
}

export function buildContextPrompt(validated) {
  const conversationHistory = validated.history.map(
    (turn) => (turn.role === "model" ? "Assistant: " : "User: ") + turn.text
  );

  return [
    "Recent conversation:",
    ...(conversationHistory.length ? conversationHistory : ["No prior conversation."]),
    "",
    "Structured user context (JSON):",
    JSON.stringify(validated.context),
    "",
    "User question: " + validated.message,
  ].join("\n");
}

/**
 * Calls Google Gemini generateContent REST API securely from the backend.
 */
export async function generateAssistantReply(
  payload,
  {
    fetchImpl = fetch,
    apiKey = env.geminiApiKey,
    model = env.geminiModel,
  } = {}
) {
  const validated = validateChatRequest(payload);

  if (!isGeminiConfigured(apiKey)) {
    throw createHttpError(
      503,
      "AI_NOT_CONFIGURED",
      "Gemini AI service is not configured on the server (GEMINI_API_KEY missing)."
    );
  }

  const endpoint = `${GEMINI_API_BASE_URL}/${encodeURIComponent(model)}:generateContent`;

  const contents = [
    {
      role: "user",
      parts: [{ text: buildContextPrompt(validated) }],
    },
  ];

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey.trim(),
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents,
        generationConfig: {
          maxOutputTokens: 700,
        },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const isTimeout = error?.name === "TimeoutError" || error?.name === "AbortError";
    throw createHttpError(
      isTimeout ? 504 : 502,
      isTimeout ? "AI_TIMEOUT" : "AI_NETWORK_ERROR",
      isTimeout
        ? "Gemini AI request timed out. Deterministic recommendations remain available."
        : "Unable to reach the Gemini AI service right now."
    );
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw createHttpError(
        429,
        "AI_UPSTREAM_RATE_LIMIT",
        "Gemini AI quota or rate limit reached. Please retry shortly."
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw createHttpError(
        502,
        "AI_AUTH_ERROR",
        "Gemini API key was rejected by upstream service."
      );
    }
    throw createHttpError(
      502,
      "AI_UPSTREAM_ERROR",
      `Gemini AI service returned status ${response.status}.`
    );
  }

  const result = await response.json();
  const replyParts = result?.candidates?.[0]?.content?.parts;
  const replyText = Array.isArray(replyParts)
    ? replyParts
        .map((part) => (typeof part?.text === "string" ? part.text : ""))
        .join("")
        .trim()
    : "";

  if (!replyText) {
    throw createHttpError(
      502,
      "AI_EMPTY_RESPONSE",
      "Gemini AI did not return a usable answer. Please rephrase your question."
    );
  }

  return {
    reply: replyText,
    model,
    generatedAt: new Date().toISOString(),
    dataStatus: validated.context.airQuality.dataStatus,
  };
}
