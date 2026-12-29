import {previewRoutes} from "./scripts/check-routes.mjs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  preview: { allowedHosts: process.env.CODEX_PREVIEW_HOST ? [process.env.CODEX_PREVIEW_HOST] : [] },
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(),{name:"public-status",configurePreviewServer:previewRoutes}],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("@supabase/supabase-js") || id.includes("@supabase/")) return "vendor-supabase";
            if (id.includes("framer-motion")) return "vendor-motion";
            if (id.includes("jspdf")) return "vendor-pdf";
            // Keep Radix and React together. Splitting them creates a circular
            // dependency between the vendor chunks and can leave React undefined
            // while Radix modules evaluate in production.
            if (id.includes("@radix-ui/")) return "vendor-react";
            if (id.includes("lucide-react")) return "vendor-icons";
            if (id.includes("@tanstack/")) return "vendor-query";
            if (id.includes("date-fns")) return "vendor-dates";
            if (id.includes("react-photo-album") || id.includes("yet-another-react-lightbox")) return "vendor-gallery";
            if (id.includes("react-dom") || id.includes("/node_modules/react/") || id.includes("react-router")) return "vendor-react";
          }
        },
      },
    },
  },
}));
