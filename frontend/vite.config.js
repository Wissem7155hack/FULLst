import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // Relais des appels /api vers le backend Express
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
