/**
 * Public frontend configuration loaded from Vite environment variables.
 * Never store secrets or API keys here.
 */
export const frontendEnv = Object.freeze({
  apiBaseUrl: import.meta.env.BASE_URL || "/api/v1",
});
