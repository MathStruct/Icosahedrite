/**
 * A site's configuration: which vault to build and where it is served. Read from the JSON file
 * named by `ICOSAHEDRITE_SITE`; without it, this repository's own vault. The options of
 * Q-SPEC-001 §2 not listed here arrive with the backlog rows that use them (A4–A9).
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { Dates, DateSource } from "./transformers/dates"

/** another site whose search index is searched after this one's */
export interface SearchSite {
  /** shown on its results, e.g. "CT-ML Wiki" */
  name: string
  /** its base URL without protocol, e.g. "mathstruct.org/Sophia" */
  url: string
}

export interface SiteConfig {
  /** the vault's directory; relative paths are relative to the configuration file */
  vault: string
  /** where the site is served, without protocol; may have a path (`mathstruct.org/Sophia`) */
  baseUrl: string
  pageTitle: string
  pageTitleSuffix: string
  locale: string
  /** glob patterns of the vault left out of the build, besides those of every site */
  ignorePatterns: string[]
  /** the math engines, tried in order per formula: `katex`, `typst`, `mathjax` (default KaTeX) */
  math: string | string[]
  /** where a page's dates come from, in order */
  dateSources: DateSource[]
  /** the date a note is listed and fed by */
  defaultDateType: keyof Dates
  /** the site's cache of rendered TikZ diagrams; relative paths are relative to the configuration
   * file (default: `.tikz-cache` beside the vault) */
  tikzCache: string
  /** the site's own files for `static/`, over the engine's (`icon.png` is also the favicon);
   * relative paths are relative to the configuration file, and it need not exist */
  static: string
  /** write an RSS feed, `index.xml` */
  rss: boolean
  /** write a `CNAME` from `baseUrl`; for the site that owns the domain */
  cname: boolean
  /** where bylines link to: a person's page is `<peoplePages><name-slug>`. A URL, or a path of this
   * site (`people/`) on the site that has the people's pages */
  peoplePages: string
  /** the footer's links, by their text */
  footerLinks: Record<string, string>
  /** giscus ids (from giscus.app): a thread under every page but the tag pages, stored in the
   * repository's GitHub Discussions; a note opts out with `comments: false` */
  comments?: { repo: string; repoId: string; category: string; categoryId: string }
  /** false leaves the threads out, e.g. on a preview build */
  commentsEnabled: boolean
  /** an image next to the site's title, from the site's root (`static/icon.png`) */
  icon?: string
  /** the math∫truct wordmark: above the site's title, or as the title of a site named MathStruct */
  wordmark: boolean
  /** `clef` for math𝄞truct above the site's title */
  wordmarkStyle: "integral" | "clef"
  /** where the wordmark above the title links to */
  wordmarkHref: string
  /** folders the explorer lists before the others, by the last segment of their slug */
  folderOrder: string[]
  /** the other sites the search looks through, after this one (default: the MathStruct sites; `[]`
   * for none); this site itself is left out of the list */
  searchSites: SearchSite[]
  /** the newest notes, at the top of the right column of every note */
  recentNotes?: {
    title?: string
    /** default 3 */
    limit?: number
    /** only the notes below this slug (`blog/`); also where "see more" links to */
    folder?: string
    /** default true */
    tags?: boolean
  }
}

/** the MathStruct sites, as in `mathstruct/layout.ts` */
export const mathstructSites: SearchSite[] = [
  { name: "MathStruct", url: "mathstruct.org" },
  { name: "CT-ML Wiki", url: "mathstruct.org/CategoryTheory-ML-Wiki" },
  { name: "Lenticulum.jl", url: "mathstruct.org/Lenticulum.jl" },
  { name: "LenticulumLM", url: "mathstruct.org/LenticulumLM" },
  { name: "Sophia", url: "mathstruct.org/Sophia" },
  { name: "Moonkale", url: "mathstruct.org/Moonkale" },
]

export const defaultPeoplePages = "https://mathstruct.org/people/"

/** left out of every site's build */
export const ignoredEverywhere = ["private", ".obsidian", ".tikz-cache"]

export const engineRoot = path.resolve(fileURLToPath(import.meta.url), "../../..")

const defaults: SiteConfig = {
  vault: path.join(engineRoot, "../vault"),
  baseUrl: "mathstruct.org/quartz",
  pageTitle: "icosahedrite",
  pageTitleSuffix: "",
  locale: "en-US",
  ignorePatterns: ["templates"],
  math: "katex",
  dateSources: ["frontmatter", "git", "filesystem"],
  defaultDateType: "modified",
  tikzCache: path.join(engineRoot, "../vault/.tikz-cache"),
  static: path.join(engineRoot, "../vault/static"),
  rss: true,
  cname: false,
  peoplePages: defaultPeoplePages,
  footerLinks: {
    GitHub: "https://github.com/MathStruct/quartz",
    MathStruct: "https://mathstruct.org/",
  },
  commentsEnabled: true,
  wordmark: true,
  wordmarkStyle: "integral",
  wordmarkHref: "https://mathstruct.org/",
  folderOrder: [],
  searchSites: mathstructSites,
}

export function loadSite(file = process.env.ICOSAHEDRITE_SITE): SiteConfig {
  if (!file) return defaults
  const raw = JSON.parse(readFileSync(file, "utf8")) as Partial<SiteConfig>
  if (!raw.vault || !raw.baseUrl) throw new Error(`${file}: "vault" and "baseUrl" are required`)
  const dir = path.dirname(file)
  const vault = path.resolve(dir, raw.vault)
  return {
    ...defaults,
    ignorePatterns: [],
    footerLinks: {},
    pageTitle: raw.baseUrl,
    ...raw,
    vault,
    tikzCache: raw.tikzCache ? path.resolve(dir, raw.tikzCache) : path.join(vault, ".tikz-cache"),
    static: path.resolve(dir, raw.static ?? "static"),
  }
}

/** `mathstruct.org/Sophia/` -> `{ origin: "https://mathstruct.org", base: "/Sophia" }` */
export function splitBaseUrl(baseUrl: string): { origin: string; base: string } {
  const [host, ...rest] = baseUrl.replace(/^https?:\/\//, "").split("/")
  const segments = rest.filter((s) => s !== "")
  return { origin: `https://${host}`, base: segments.length ? "/" + segments.join("/") : "" }
}

/**
 * `sites` without the one built, which is the one whose URL is the longest path prefix of `baseUrl`
 * (a preview build at `<site>/preview` leaves out `<site>`)
 */
export function sitesOtherThan(sites: readonly SearchSite[], baseUrl: string): SearchSite[] {
  const trim = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/+$/, "")
  const own = trim(baseUrl)
  const self = sites
    .map(({ url }) => trim(url))
    .filter((url) => own === url || own.startsWith(url + "/"))
    .sort((a, b) => b.length - a.length)[0]
  return sites.filter(({ url }) => trim(url) !== self)
}
