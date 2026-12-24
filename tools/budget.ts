/**
 * A10: the size budget of Q-SPEC-001 §6, checked on sites built with the new engine.
 *
 *   npx tsx tools/budget.ts A.weight.json B.weight.json ...   # results of `parity.ts weigh`; exit 2
 *                                                             # if a page is over the budget
 *
 * `tools/budget.sh` builds and weighs the sites and runs this. Every page is checked by the files
 * it references, the pages loaded in Chromium (`parity.ts weigh --browser kinds`) also by what they
 * request before anything is clicked. The files of other hosts (giscus) are not counted.
 */
import fs from "node:fs"
import { pathToFileURL } from "node:url"
import { exists } from "./parity"
import type { BrowserLoad, Page, SiteWeight } from "./parity"

/** gzipped scripts and fetched data a page may load before a reader does anything (§6.2): a page of
 * the new engine, and any other (mathstruct.org's landing pages, which it does not build) */
export const scriptAndDataBudget = 10 * 1024
export const otherPagesBudget = 30 * 1024
const budgetOf = (page?: Page) =>
  page?.generator === "icosahedrite" ? scriptAndDataBudget : otherPagesBudget

/**
 * §6.1 and §6.3: what belongs to a feature, and how a page that uses the feature is known. `files`
 * matches URLs (of stylesheets, scripts, fonts), `marks` the elements of the article
 * (`Page.contentMarks`). A page with a file of a feature it does not use is over the budget; one that
 * uses a feature without any of its files lacks its style, or the files were renamed and this table
 * has to follow.
 */
const features: { name: string; files: RegExp; marks: RegExp }[] = [
  { name: "KaTeX", files: /(^|\/)(katex\.min\.|KaTeX_)/, marks: /^span\.katex$/ },
  { name: "TikZ", files: /(^|\/)tikz\.|node-tikzjax/, marks: /\.tikz$/ },
  { name: "code", files: /(^|\/)code\./, marks: /^(pre|code\[data-language\])$/ },
  { name: "code blocks", files: /(^|\/)CopyButtons\./, marks: /^pre$/ },
  {
    name: "copying formulas",
    files: /(^|\/)CopySource\./,
    marks: /^span\.katex$|\.tikz$|typst-doc|^mjx/,
  },
  { name: "tabs", files: /(^|\/)tabs\./i, marks: /\.obsidian-tabs$/ },
  { name: "Mermaid", files: /(^|\/)(mermaid|Diagrams)\./, marks: /^figure\.diagram$/ },
  { name: "callouts", files: /(^|\/)callouts\./, marks: /\.callout$/ },
]

/** §6.4: what waits until the search or the graph is used */
const onUse = /^(pagefind\/|static\/graph\.json$)/

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`

/** a page's scripts by the files it references, gzipped, and those written into it, as they are */
export function scriptBytes(site: SiteWeight, page: Page): number {
  return page.scripts.reduce((t, s) => t + (site.assets[s]?.gzip ?? 0), page.inlineScriptBytes)
}

/** scripts and fetched data of a page loaded in the browser, from the site itself, gzipped */
export function loadedBytes(load: BrowserLoad): number {
  return load.requests
    .filter((r) => ["script", "fetch", "xhr"].includes(r.type))
    .reduce((t, r) => t + r.gzip, 0)
}

/** what is over the budget, a line each, by page */
export function overBudget(site: SiteWeight): { url: string; what: string }[] {
  const over: { url: string; what: string }[] = []
  const pages = new Map(site.pages.filter((p) => !p.redirect).map((p) => [p.url, p]))
  const files = new Set(site.files)
  const uses = (page: Page, marks: RegExp) =>
    Object.keys(page.contentMarks ?? {}).some((m) => marks.test(m))

  for (const page of pages.values()) {
    const say = (what: string) => over.push({ url: page.url, what })
    const bytes = scriptBytes(site, page)
    if (bytes > budgetOf(page)) say(`${kb(bytes)} of script`)
    const own = [...page.styles, ...page.scripts]
    for (const f of own) if (!exists(files, f)) say(`${f} is not in the build`)
    for (const { name, files, marks } of features) {
      const its = [...own, ...page.external].filter((f) => files.test(f))
      if (uses(page, marks)) {
        if (!its.length) say(`has ${name}, but not its files`)
      } else for (const f of its) say(`has no ${name}, but loads ${f}`)
    }
  }

  for (const load of site.browser ?? []) {
    const say = (what: string) => over.push({ url: load.url, what: `in the browser: ${what}` })
    const bytes = loadedBytes(load)
    const page = pages.get(load.url)
    if (bytes > budgetOf(page)) say(`${kb(bytes)} of script and data`)
    for (const r of load.requests) {
      if (/^https?:/.test(r.url)) continue
      // a page whose files do not load has not been measured (images are the vault's affair)
      if (r.status >= 400 && r.type !== "image") say(`${r.url} answers ${r.status}`)
      if (onUse.test(r.url)) say(`loads ${r.url} before it is used`)
      if (r.type === "font" && page)
        for (const { name, files, marks } of features)
          if (files.test(r.url) && !uses(page, marks)) say(`has no ${name}, but loads ${r.url}`)
    }
  }
  return over
}

function main(files: string[]) {
  if (!files.length) throw new Error("usage: budget.ts A.weight.json B.weight.json ...")
  for (const file of files) {
    const site = JSON.parse(fs.readFileSync(file, "utf8")) as SiteWeight
    const pages = site.pages.filter((p) => !p.redirect)
    const loads = site.browser ?? []
    if (!pages.length) throw new Error(`${file}: no pages`)
    if (!loads.length) throw new Error(`${file}: weighed without --browser`)
    const most = Math.max(...pages.map((p) => scriptBytes(site, p)))
    const loaded = Math.max(...loads.map(loadedBytes))
    console.log(
      `${site.name}: at most ${kb(most)} of script on ${pages.length} pages, ${kb(loaded)} of script ` +
        `and data on ${loads.length} loaded in the browser (budget ${kb(scriptAndDataBudget)}, ` +
        `${kb(otherPagesBudget)} for pages of another generator)`,
    )
    const over = overBudget(site)
    for (const { url, what } of over.slice(0, 50)) console.log(`  /${url}: ${what}`)
    if (over.length > 50) console.log(`  … ${over.length - 50} more`)
    if (over.length) process.exitCode = 2
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2))
  } catch (e) {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  }
}
