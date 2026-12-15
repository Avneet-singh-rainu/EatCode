import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  define: {
    __SITE_URL__: JSON.stringify(
      process.env.VITE_SITE_URL || process.env.URL || process.env.DEPLOY_PRIME_URL || ""
    ),
  },
  plugins: [react()],
  build: {
    outDir: "build",
  },
});
