import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({\n    define: {\n        __SITE_URL__: JSON.stringify(\n            process.env.VITE_SITE_URL || process.env.URL || process.env.DEPLOY_PRIME_URL || ""\n        ),\n    },
    plugins: [react()],
    build: {
        outDir: "build", // Ensure this is set to 'build'
    },
});
