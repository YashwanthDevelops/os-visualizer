import { lab } from "../gateway/lab";
import { compiler } from "./compiler";
import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  publicDir: false,
  server: {
    fs: {
      allow: [
        resolve(import.meta.dirname, "../../node_modules"),
        resolve(import.meta.dirname, "../../content/os"),
        resolve(import.meta.dirname, "../../packages"),
        import.meta.dirname,
      ],
    },
  },
  build: {
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/catalog.json")) return "course";
          if (id.includes("/dexie/")) return "storage";
        },
      },
    },
  },
  plugins: [
    compiler(),
    lab(),
    {
      name: "include-inter-license",
      async generateBundle() {
        const fs = await import("node:fs/promises");
        this.emitFile({
          type: "asset",
          fileName: "Inter-LICENSE.txt",
          source: await fs.readFile(
            resolve(
              import.meta.dirname,
              "../../node_modules/@fontsource-variable/inter/LICENSE",
            ),
            "utf8",
          ),
        });
      },
    },
  ],
});
