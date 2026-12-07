import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root,
  base: "./",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        web: resolve(root, "index.html"),
        sidepanel: resolve(root, "sidepanel.html"),
        demo: resolve(root, "demo.html"),
        background: resolve(root, "src/background.ts"),
        content: resolve(root, "src/content.ts")
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === "background" || chunk.name === "content"
            ? "[name].js"
            : "assets/[name]-[hash].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]"
      }
    },
    outDir: "dist",
    emptyOutDir: true
  }
});