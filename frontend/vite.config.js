import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,                  // bind 0.0.0.0
    allowedHosts: [
      "ortho-paronomastic-diana.ngrok-free.dev",
      /\.ngrok-free\.(dev|app)$/ // allow future ngrok subdomains too
    ],
    proxy: {
      "/api": { target: "http://backend:5000", changeOrigin: true }
    }
  }
});
