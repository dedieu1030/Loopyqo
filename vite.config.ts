import path from "path"
import fs from "fs"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, build as viteBuild, type Plugin } from "vite"

// ─── Plugin: Build content script as a separate self-contained IIFE ───
// Content scripts in Chrome MV3 are loaded as classic scripts (NOT ES modules),
// so they can't use `import` statements. We build content.ts separately as IIFE.
function buildContentScript(): Plugin {
  return {
    name: "build-content-script",
    apply: "build",
    async closeBundle() {
      await viteBuild({
        configFile: false,
        resolve: {
          alias: {
            "@": path.resolve(__dirname, "./src"),
          },
        },
        build: {
          outDir: path.resolve(__dirname, "dist"),
          emptyOutDir: false,
          write: true,
          copyPublicDir: false,
          rollupOptions: {
            input: path.resolve(__dirname, "src/content/content.ts"),
            output: {
              entryFileNames: "content.js",
              format: "iife",
            },
          },
        },
        logLevel: "warn",
      });

      // Copy content.css (plain CSS, not processed by Tailwind)
      const srcCss = path.resolve(__dirname, "src/content/content.css");
      const destCss = path.resolve(__dirname, "dist/content.css");
      fs.copyFileSync(srcCss, destCss);
    },
  };
}

// ─── Main Vite Config ───
// Builds: sidepanel.html (React app) + background.js (ES module service worker)
// These two can share code via ES module imports.
export default defineConfig({
  plugins: [react(), tailwindcss(), buildContentScript()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        sidepanel: path.resolve(__dirname, "sidepanel.html"),
        background: path.resolve(__dirname, "src/background/background.ts"),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === "background") return "background.js";
          return "assets/[name]-[hash].js";
        },
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
})
