import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// En desarrollo, /api se reenvía al servidor: el navegador ve un solo origen
// y la cookie de sesión (SameSite=Strict) funciona igual que en producción.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": "http://localhost:3001" },
  },
});
