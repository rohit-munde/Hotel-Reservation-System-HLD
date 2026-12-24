import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/v1": process.env.ROOST_BACKEND || "http://localhost:8081" },
  },
});
