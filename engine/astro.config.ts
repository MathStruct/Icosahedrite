import path from "node:path"
import { defineConfig } from "astro/config"
import { folderPages, livePreview, ownPages, publishedUrls, siteFiles } from "./src/integration"
import { lookCss, withoutFonts } from "./src/lib/look"
import { live } from "./src/lib/live"
import { subsetMathFonts } from "./src/lib/mathFonts"
import { engineRoot, readSite, setSite, sitesOtherThan, splitBaseUrl } from "./src/lib/site"
import { usedTikzFonts } from "./src/lib/transformers/tikz"
import { wordmarkCss, wordmarkOf } from "./src/lib/wordmark"

/** KaTeX's stylesheet names each font as woff2, woff and ttf; every browser takes the first */
const woff2Only = () => ({
  name: "icosahedrite:woff2-only",
  enforce: "pre" as const,
  transform: (code: string, id: string) =>
    /katex\.min\.css/.test(id)
      ? code.replace(/,url\([^)]*\.(?:woff|ttf)\) format\("[^"]*"\)/g, "")
      : undefined,
})

/** a site gets the characters of KaTeX's fonts that its formulas show */
const mathFonts = () => ({
  name: "icosahedrite:math-fonts",
  apply: "build" as const,
  enforce: "pre" as const,
  transform: (code: string, id: string) =>
    /katex\.min\.css/.test(id) && live.mathCharacters.size
      ? subsetMathFonts(code, id.split("?")[0], live.mathCharacters, fontCache)
      : undefined,
})

/** a site gets the TikZ fonts its diagrams use; the notes are read before the styles */
const tikzFonts = () => ({
  name: "icosahedrite:tikz-fonts",
  apply: "build" as const,
  enforce: "pre" as const,
  transform: (code: string, id: string) =>
    /tikz-fonts\/fonts\.css/.test(id) ? usedTikzFonts(code, live.tikzFonts) : undefined,
})

/** the site's colours and fonts are in the stylesheet all pages share; its own one is a file */
const look = () => ({
  name: "icosahedrite:look",
  enforce: "pre" as const,
  resolveId: (id: string) => (id === "virtual:site-stylesheet" ? `\0${id}` : undefined),
  load: (id: string) =>
    id === "\0virtual:site-stylesheet"
      ? site.stylesheet
        ? `export { default } from ${JSON.stringify(`${site.stylesheet}?url`)}`
        : "export default undefined"
      : undefined,
  transform: (code: string, id: string) =>
    /styles\/look\.css/.test(id)
      ? lookCss(site)
      : /styles\/base\.css/.test(id)
        ? withoutFonts(code, site.fonts)
        : undefined,
})

/** the site's wordmark is in the stylesheet all pages share */
const wordmark = () => ({
  name: "icosahedrite:wordmark",
  enforce: "pre" as const,
  transform: (_code: string, id: string) =>
    /styles\/wordmark\.css/.test(id) ? wordmarkCss(wordmarkOf(site)) : undefined,
})

const fontCache = path.join(engineRoot, "node_modules/.icosahedrite/fonts")

const site = await readSite()
setSite(site)
const { origin, base } = splitBaseUrl(site.baseUrl)

export default defineConfig({
  site: origin,
  base: base || "/",
  outDir: process.env.ICOSAHEDRITE_OUT ?? "dist",
  // Astro's default drops a line break between a word and a link, for which the engine's own pages
  // are written and a site's may not be
  ...(site.pages && { compressHTML: true }),
  publicDir: site.pages ? path.join(site.pages, "public") : "public",
  // under static/, which no vault uses; no style is inlined, the pages share them
  build: { format: "file", assets: "static/build", inlineStylesheets: "never" },
  trailingSlash: "ignore",
  devToolbar: { enabled: false },
  vite: {
    // a second server of the same checkout would overwrite the first one's notes
    server: {
      strictPort: true,
      // the site's stylesheet and its fonts are outside the engine
      ...(site.stylesheet && {
        fs: { allow: [engineRoot, path.dirname(site.stylesheet)] },
      }),
    },
    plugins: [look(), wordmark(), woff2Only(), mathFonts(), tikzFonts()],
    define: { __SEARCH_SITES__: JSON.stringify(sitesOtherThan(site.searchSites, site.baseUrl)) },
    // scripts are files, which the pages share; small images may be in the stylesheet
    build: { assetsInlineLimit: (file) => (file.endsWith(".svg") ? undefined : false) },
  },
  integrations: [
    ownPages(site),
    folderPages(),
    siteFiles(site),
    publishedUrls(site),
    livePreview(site),
  ],
})
