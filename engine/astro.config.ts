import { defineConfig } from "astro/config"
import { folderPages, livePreview, publishedUrls, siteFiles } from "./src/integration"
import { readSite, setSite, sitesOtherThan, splitBaseUrl } from "./src/lib/site"

/** KaTeX's stylesheet names each font as woff2, woff and ttf; every browser takes the first */
const woff2Only = () => ({
  name: "icosahedrite:woff2-only",
  enforce: "pre" as const,
  transform: (code: string, id: string) =>
    /katex\.min\.css/.test(id)
      ? code.replace(/,url\([^)]*\.(?:woff|ttf)\) format\("[^"]*"\)/g, "")
      : undefined,
})

const site = await readSite()
setSite(site)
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
    // a second server of the same checkout would overwrite the first one's notes
    server: { strictPort: true },
    plugins: [woff2Only()],
    define: { __SEARCH_SITES__: JSON.stringify(sitesOtherThan(site.searchSites, site.baseUrl)) },
    // scripts are files, which the pages share; small images may be in the stylesheet
    build: { assetsInlineLimit: (file) => (file.endsWith(".svg") ? undefined : false) },
  },
  integrations: [folderPages(), siteFiles(site), publishedUrls(site), livePreview(site)],
})
