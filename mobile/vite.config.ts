import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const path = (value: string) => fileURLToPath(new URL(value, import.meta.url));

export default defineConfig({
  plugins: [tailwind()],
  publicDir: path("../public"),
  resolve: {
    alias: [
      { find: "next/image", replacement: path("./src/image.tsx") },
      { find: "next/link", replacement: path("./src/router.tsx") },
      { find: "next/navigation", replacement: path("./src/router.tsx") },
      { find: "@/app/cards/supabase.config", replacement: path("./src/local-config.ts") },
      { find: "@/app/cards/app-platform", replacement: path("./src/platform.ts") },
      { find: "@", replacement: path("../") },
    ],
    dedupe: ["react", "react-dom"],
  },
  server: { fs: { allow: [path("../")] } },
  build: { target: ["safari16", "chrome105"], outDir: "dist", emptyOutDir: true },
});
