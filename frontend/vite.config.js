import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  // BASE_URL is intentionally an API setting here. Vite reserves
  // import.meta.env.BASE_URL for the app's asset base, so expose this value
  // separately without changing Vite's base path or exposing other env vars.
  const env = loadEnv(mode, process.cwd(), "");

  return {
    define: {
      "import.meta.env.API_BASE_URL": JSON.stringify(env.API_BASE_URL || "/api/v1"),
    },
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target: "http://localhost:5000",
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: "node",
      include: ["tests/**/*.test.js"],
    },
  };
});
