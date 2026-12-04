import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Aspire supplies the API address and the port.
const api = process.env.services__api__http__0 ?? "http://localhost:5000";

export default defineConfig({
  plugins: [react()],
  // The content security policy blocks data: URLs, so nothing may be inlined.
  build: { assetsInlineLimit: 0 },
  server: {
    port: Number(process.env.PORT ?? 3000),
    proxy: { "/api": api },
  },
});
