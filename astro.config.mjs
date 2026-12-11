import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import { site } from "./src/config/site.ts";

export default defineConfig({
  site: site.url,
  vite: { plugins: [tailwindcss()] },
});
