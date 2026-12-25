import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");

  return {
    plugins: [react()],
    define: {
      "import.meta.env.VITE_GOOGLE_CLIENT_ID": JSON.stringify(
        env.VITE_GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID_frontend || ""
      ),
    },
    optimizeDeps: { exclude: ["@jsquash/jxl"] },
    server: {
      port: 5173,
      proxy: {
        "/api": "http://localhost:5000",
        "/uploads": "http://localhost:5000",
      },
    },
  };
});