import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

// Dev proxies keep API keys on the server side (also fixes browser CORS errors).
//   /api -> football-data.org/v4   (fixtures, standings)
//   /af  -> API-Football v3        (corners)
//   /basketball -> API-Basketball v1 (games, standings)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwind()],
    server: {
      proxy: {
        "/api": {
          target: "https://api.football-data.org",
          changeOrigin: true,
          rewrite: p => p.replace(/^\/api/, "/v4"),
          headers: { "X-Auth-Token": env.FOOTBALL_DATA_KEY ?? "" },
        },
        "/af": {
          target: "https://v3.football.api-sports.io",
          changeOrigin: true,
          rewrite: p => p.replace(/^\/af/, ""),
          headers: { "x-apisports-key": env.API_FOOTBALL_KEY ?? "" },
        },
        "/basketball": {
          target: "https://v1.basketball.api-sports.io",
          changeOrigin: true,
          rewrite: p => p.replace(/^\/basketball/, ""),
          headers: { "x-apisports-key": env.API_FOOTBALL_KEY ?? "" },
        },
      },
    },
  };
});
