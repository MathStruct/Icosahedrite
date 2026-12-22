import { defineConfig } from "astro/config"
import { folderPages, siteFiles } from "./src/integration"
import { loadSite, sitesOtherThan, splitBaseUrl } from "./src/lib/site"

/** KaTeX's stylesheet names each font as woff2, woff and ttf; every browser takes the first */
const woff2Only = () => ({
  name: "icosahedrite:woff2-only",
  enforce: "pre" as const,
  transform: (code: string, id: string) =>
    /katex\.min\.css/.test(id)
      ? code.replace(/,url\([^)]*\.(?:woff|ttf)\) format\("[^"]*"\)/g, "")
      : undefined,
})

const site = loadSite()
const { origin, base } = splitBaseUrl(site.baseUrl)

export default defineConfig({
  site: origin,
  base: base || "/",
  outDir: process.env.ICOSAHEDRITE_OUT ?? "dist",
  // under static/, which no vault uses; no style is inlined, the pages share them
  build: { format: "file", assets: "static/build", inlineStylesheets: "never" },
  trailingSlash: "ignore",
  devToolbar: { enabled: false },
  vite: {
    plugins: [woff2Only()],
    define: { __SEARCH_SITES__: JSON.stringify(sitesOtherThan(site.searchSites, site.baseUrl)) },
    // scripts are files, which the pages share; small images may be in the stylesheet
    build: { assetsInlineLimit: (file) => (file.endsWith(".svg") ? undefined : false) },
  },
  integrations: [folderPages(), siteFiles(site)],
})
