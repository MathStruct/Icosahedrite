import { defineConfig } from "astro/config"
import { folderPages, siteFiles } from "./src/integration"
import { loadSite, splitBaseUrl } from "./src/lib/site"

const site = loadSite()
const { origin, base } = splitBaseUrl(site.baseUrl)

export default defineConfig({
  site: origin,
  base: base || "/",
  outDir: process.env.ICOSAHEDRITE_OUT ?? "dist",
  build: { format: "file" },
  trailingSlash: "ignore",
  devToolbar: { enabled: false },
  integrations: [folderPages(), siteFiles(site)],
})
