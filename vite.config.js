import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { handleAnalyze } from "./lib/handler.js";

// Runs the API inside the Vite dev server, so the frontend can never get index.html back from /api.
// NOTE: these hooks must not return anything. Vite calls a returned function as a "post" hook.
const api = () => ({
  name: "itch-api",
  configureServer(server) {
    server.middlewares.use("/api/analyze", handleAnalyze);
  },
  configurePreviewServer(server) {
    server.middlewares.use("/api/analyze", handleAnalyze);
  },
});

export default defineConfig({ plugins: [svelte(), api()] });
