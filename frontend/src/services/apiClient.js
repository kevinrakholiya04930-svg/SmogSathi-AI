import { frontendEnv } from "../config/env.js";

/**
 * Reusable HTTP client for backend API requests.
 */
export async function apiRequest(path, options = {}) {
  const normalizedBase = frontendEnv.apiBaseUrl.replace(/\/+$/, "");
  const normalizedPath = path.replace(/^\/+/, "");
  const url = `${normalizedBase}/${normalizedPath}`;
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      payload?.error?.message || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.code = payload?.error?.code || null;
    throw error;
  }

  return payload;
}

/**
 * Checks live backend readiness via GET /api/v1/health.
 */
export function fetchHealthStatus(signal) {
  return apiRequest("/health", { method: "GET", signal });
}

/**
 * Checks whether Gemini AI is configured on the backend (no secrets exposed).
 */
export function fetchAssistantStatus(signal) {
  return apiRequest("/assistant/status", { method: "GET", signal });
}

/**
 * Sends a prompt + structured air-quality/profile/recommendation context to the backend Gemini route.
 */
export function sendAssistantMessage(
  { message, history = [], location, airQuality, profile, recommendations },
  signal
) {
  return apiRequest("/assistant/chat", {
    method: "POST",
    signal,
    body: JSON.stringify({
      message,
      history,
      location,
      airQuality,
      profile,
      recommendations,
    }),
  });
}
