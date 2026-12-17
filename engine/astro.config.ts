import { defineConfig } from "astro/config"
import { folderPages } from "./src/integration"
import { loadSite, splitBaseUrl } from "./src/lib/site"

const { origin, base } = splitBaseUrl(loadSite().baseUrl)

export default defineConfig({
  site: origin,
  base: base || "/",
  outDir: process.env.ICOSAHEDRITE_OUT ?? "dist",
  build: { format: "file" },
  trailingSlash: "ignore",
  devToolbar: { enabled: false },
  integrations: [folderPages()],
})
