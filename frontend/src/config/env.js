/**
 * Public frontend configuration loaded from Vite environment variables.
 * Never store secrets or API keys here.
 */
export const frontendEnv = Object.freeze({
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || "/api/v1",
});
