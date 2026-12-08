import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Static build only: `bun run build:web` emits dist/, Bun serves it next to the API.
export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist" },
});
