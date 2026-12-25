/**
 * A site's configuration (Q-SPEC-001 §2): the options its `site.config.ts` exports, and where its
 * files are. `mathstruct/site.sh` names the site's directory (`ICOSAHEDRITE_SITE`) and its vault
 * (`ICOSAHEDRITE_VAULT`); without them, this repository's own site (`site/`, `vault/`) is built.
 */
import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import type { Dates, DateSource } from "./transformers/dates"

/** another site whose search index is searched after this one's */
export interface SearchSite {
  /** shown on its results, e.g. "CT-ML Wiki" */
  name: string
  /** its base URL without protocol, e.g. "mathstruct.org/Sophia" */
  url: string
}

/** every option of a site, as the engine uses them; `site.config.ts` need only set some */
interface Options {
  /** where the site is served, without protocol; may have a path (`mathstruct.org/Sophia`) */
  baseUrl: string
  pageTitle: string
  /** after a page's title in the browser's tab, e.g. " · Lenticulum" (default none) */
  pageTitleSuffix: string
  /** the language of the interface and of dates (default `en-US`) */
  locale: string
  /** glob patterns of the vault left out of the build, besides those of every site */
  ignorePatterns: string[]
  /** the math engines, tried in order per formula: `katex`, `typst`, `mathjax` (default KaTeX) */
  math: string | string[]
  /** BibTeX (`.bib`) or Hayagriva (`.yaml`) files of the works that notes cite, relative to the site's
   * directory (default `bibliography.bib` and `bibliography.yaml` in the vault, if they exist) */
  bibliography?: string[]
  /** where a page's dates come from, in order (default frontmatter, git, filesystem) */
  dateSources: DateSource[]
  /** the date a note is listed and fed by (default `modified`; a blog wants `created`) */
  defaultDateType: keyof Dates
  /** write an RSS feed, `index.xml` (default true) */
  rss: boolean
  /** folders (`blog/`) and tags (`#topology`) with a feed of their own beside the site's, with the
   * whole text of the notes: `blog/index.xml`, `tags/topology/index.xml` (default none) */
  feeds: string[]
  /** show the cards and pages that a page has a typed edge to beside it, wide enough to read, and
   * not only their names; a page says so itself with `layout: split` or `layout: plain` (default false) */
  split: boolean
  /** how many notes a page names that belong with it by the links and tags they share, and have no
   * link to it (default 0) */
  related: number
  /** make a picture for each page, which is shown where the page is shared: its title with its first
   * diagram or formula; else all pages have `static/og-image.png` (default false) */
  socialImages: boolean
  /** the code that the notes are about: names of symbols and files in it become links, and symbols
   * get pages with their docstrings (`code.ts`) */
  code?: CodeOptions
  /** run the blocks ```julia @example of the notes when the site is built and show what they give
   * (`transformers/examples.ts`), by their language, of which there is `julia` */
  examples?: Record<string, ExampleOptions>
  /** the site's own pages, a folder with `src/pages/` of Astro files and `public/`, from
   * `site.config.ts`: each stands in place of the note at its address */
  pages?: string
  /** what `status` in a note's frontmatter may say, from the least finished to the most; shown at the
   * note, and the search can be narrowed to it (default stub, growing, evergreen) */
  statuses: string[]
  /** where the vault's files are to be seen, e.g. `https://github.com/me/wiki/blob/main/vault/`:
   * each note links to its own (default: no link) */
  sourceUrl?: string
  /** the ids of headings, e.g. `definition`, which a note that has them leads to below its title
   * (default none) */
  shortcuts: string[]
  /** write a `CNAME` from `baseUrl`; for the site that owns the domain (default false) */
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
  /** what the site's own build script adds beside the engine's output, as paths below the site's
   * root, so that links there are not taken for broken: `about` is one page, `projects/` a folder
   * with all below it */
  addedPaths: string[]
  /** published URLs that are to go, written as in `addedPaths`; a build in CI stops if another one
   * would (`publishedUrls.ts`). An entry can be deleted once the site is deployed without it */
  removedPaths: string[]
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

/** what a site's `site.config.ts` exports by default */
export type SiteOptions = Partial<Options> & Pick<Options, "baseUrl" | "pageTitle">

/** where a site's files are, absolute */
export interface SitePaths {
  vault: string
  /** the site's cache of rendered TikZ diagrams, `.tikz-cache` of the site's directory */
  tikzCache: string
  /** what the notes' examples gave, `.example-cache` of the site's directory */
  exampleCache: string
  /** the site's own files for `static/`, over the engine's (`icon.png` is also the favicon):
   * `static` of the site's directory, which need not exist */
  static: string
  /** its modules for program cards, `flashcards` of the site's directory, which need not exist */
  flashcards: string
}

export type SiteConfig = Options &
  SitePaths & {
    /** the configured `baseUrl`, also in a preview build: what the ids of items begin with */
    siteUrl: string
    /** set in the preview of a branch: its name and the address of the site itself */
    branch?: { name: string; home: string }
  }

/** the MathStruct sites whose search index is that of this engine */
export const mathstructSites: SearchSite[] = [
  { name: "MathStruct", url: "mathstruct.org" },
  { name: "CT-ML Wiki", url: "mathstruct.org/CategoryTheory-ML-Wiki" },
  { name: "Lenticulum.jl", url: "mathstruct.org/Lenticulum.jl" },
  { name: "LenticulumLM", url: "mathstruct.org/LenticulumLM" },
  { name: "Sophia", url: "mathstruct.org/Sophia" },
  { name: "Moonkale", url: "mathstruct.org/Moonkale" },
  { name: "FiniteFields", url: "mathstruct.org/FiniteFields" },
]

export const defaultPeoplePages = "https://mathstruct.org/people/"

/** left out of every site's build */
export const ignoredEverywhere = ["private", ".obsidian", ".tikz-cache", ".example-cache"]

export const engineRoot = path.resolve(fileURLToPath(import.meta.url), "../../..")

const defaults: Omit<Options, "baseUrl" | "pageTitle"> = {
  pageTitleSuffix: "",
  locale: "en-US",
  ignorePatterns: [],
  math: "katex",
  dateSources: ["frontmatter", "git", "filesystem"],
  defaultDateType: "modified",
  rss: true,
  feeds: [],
  split: false,
  related: 0,
  socialImages: false,
  statuses: ["stub", "growing", "evergreen"],
  shortcuts: [],
  cname: false,
  peoplePages: defaultPeoplePages,
  footerLinks: {},
  commentsEnabled: true,
  wordmark: true,
  wordmarkStyle: "integral",
  wordmarkHref: "https://mathstruct.org/",
  folderOrder: [],
  searchSites: mathstructSites,
  addedPaths: [],
  removedPaths: [],
}

export interface CodeOptions {
  /** the repository's address, e.g. `https://github.com/MathStruct/Lenticulum.jl` */
  repo: string
  /** where it is checked out, from `site.config.ts`; without it the build fetches `ref` */
  dir?: string
  /** the branch, tag or commit to fetch (default the repository's own branch) */
  ref?: string
  /** the files read, as patterns: `lib/*\/src/**\/*.jl` */
  sources: string[]
}

export interface ExampleOptions {
  /** what starts the language, `["julia", "--project=docs"]` (default `["julia"]`) */
  command?: string[]
  /** where it is started, from `site.config.ts` (default there) */
  dir?: string
  /** patterns of the files the examples depend on, from `dir`: `src/**\/*.jl`. A change to one runs
   * them all again */
  depends?: string[]
}

type Check = [expected: string, holds: (value: unknown) => boolean]
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v)
const text: Check = ["a string", (v) => typeof v === "string"]
const flag: Check = ["true or false", (v) => typeof v === "boolean"]
const texts: Check = ["a list of strings", (v) => Array.isArray(v) && v.every(text[1])]
const oneOf = (...values: string[]): Check => [
  `one of ${values.join(", ")}`,
  (v) => values.includes(v as string),
]
const listOf = ([expected, holds]: Check): Check => [
  `a list, each ${expected}`,
  (v) => Array.isArray(v) && v.every(holds),
]
const fields = (...names: string[]): Check => [
  `an object with ${names.join(", ")}`,
  (v) => isObject(v) && names.every((name) => typeof v[name] === "string"),
]
const engine = oneOf("katex", "typst", "mathjax")

/** a site's repository does not check the types of its `site.config.ts`, so the build does */
const checks: Record<keyof Options, Check> = {
  baseUrl: ["an address without protocol", (v) => typeof v === "string" && /^[^/:]+(\/|$)/.test(v)],
  pageTitle: text,
  pageTitleSuffix: text,
  locale: text,
  ignorePatterns: texts,
  math: [
    `${engine[0]}, or a list of them`,
    (v) => engine[1](v) || (Array.isArray(v) && v.length > 0 && v.every(engine[1])),
  ],
  bibliography: texts,
  dateSources: listOf(oneOf("frontmatter", "git", "filesystem")),
  defaultDateType: oneOf("created", "modified", "published"),
  rss: flag,
  feeds: [
    "a list of folders (`blog/`) and tags (`#topology`)",
    (v) =>
      Array.isArray(v) && v.every((f) => typeof f === "string" && /^#[^/#].*|^[^/#].*\/$/.test(f)),
  ],
  split: flag,
  related: [
    "a number from 0 to 20",
    (v) => Number.isInteger(v) && Number(v) >= 0 && Number(v) <= 20,
  ],
  socialImages: flag,
  statuses: texts,
  sourceUrl: [
    "an address that ends in /",
    (v) => typeof v === "string" && /^https?:\/\/.+\/$/.test(v),
  ],
  shortcuts: texts,
  code: [
    "an object with a `repo`, a list `sources`, and maybe `dir` and `ref`",
    (v) =>
      fields("repo")[1](v) &&
      isObject(v) &&
      texts[1](v.sources) &&
      [v.dir, v.ref].every((given) => given === undefined || typeof given === "string"),
  ],
  examples: [
    "an object with `julia`, itself an object with maybe `command`, `dir` and `depends`",
    (v) =>
      isObject(v) &&
      Object.entries(v).every(
        ([language, given]) =>
          language === "julia" &&
          isObject(given) &&
          Object.entries(given).every(([key, value]) =>
            key === "dir"
              ? text[1](value)
              : ["command", "depends"].includes(key) &&
                texts[1](value) &&
                (key !== "command" || (value as string[]).length > 0),
          ),
      ),
  ],
  pages: text,
  cname: flag,
  peoplePages: text,
  footerLinks: ["links by their text", (v) => isObject(v) && Object.values(v).every(text[1])],
  comments: fields("repo", "repoId", "category", "categoryId"),
  commentsEnabled: flag,
  icon: text,
  wordmark: flag,
  wordmarkStyle: oneOf("integral", "clef"),
  wordmarkHref: text,
  folderOrder: texts,
  searchSites: listOf(fields("name", "url")),
  addedPaths: texts,
  removedPaths: texts,
  recentNotes: ["an object", isObject],
}

/** the options with the defaults for those not set; throws, naming every option that is wrong */
export function siteOptions(options: unknown): Options {
  if (!isObject(options)) throw new Error("the default export is not an object of site options")
  const set = Object.entries(options).filter(([, value]) => value !== undefined)
  const problems = set.flatMap(([key, value]) => {
    if (!Object.hasOwn(checks, key)) return [`there is no option ${key}`]
    const [expected, holds] = checks[key as keyof Options]
    return holds(value) ? [] : [`${key} is not ${expected}`]
  })
  for (const key of ["baseUrl", "pageTitle"])
    if (options[key] === undefined) problems.push(`${key} is missing`)
  if (problems.length) throw new Error(problems.join("; "))
  return { ...defaults, ...(Object.fromEntries(set) as SiteOptions) }
}

/** the files of the site built: by the environment, else this repository's own */
export function siteFilesFromEnv(env = process.env) {
  const dir = path.resolve(env.ICOSAHEDRITE_SITE || path.join(engineRoot, "../site"))
  return {
    dir,
    vault: path.resolve(env.ICOSAHEDRITE_VAULT || path.join(engineRoot, "../vault")),
    config: path.resolve(env.ICOSAHEDRITE_CONFIG || path.join(dir, "site.config.ts")),
  }
}

/** a site's options for the preview of a branch, at `b/<branch>` of the site (`mathstruct/branches.sh`) */
export const onBranch = <T extends Pick<Options, "baseUrl">>(options: T, branch: string) => ({
  ...options,
  baseUrl: `${options.baseUrl.replace(/\/+$/, "")}/b/${branch.replace(/[^A-Za-z0-9._-]/g, "-")}`,
  commentsEnabled: false,
  socialImages: false,
  cname: false,
})

/** reads a site's configuration; a preview build is published at `SITE_BASEURL` instead */
export async function readSite(files = siteFilesFromEnv()): Promise<SiteConfig> {
  const { dir, vault, config } = files
  if (!existsSync(config)) throw new Error(`${config} does not exist`)
  // read anew each time: the dev server reads it again when it has changed
  const module = await import(/* @vite-ignore */ `${pathToFileURL(config)}?${Date.now()}`)
  try {
    let options = siteOptions(module.default)
    const siteUrl = options.baseUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")
    if (process.env.SITE_BASEURL) options.baseUrl = process.env.SITE_BASEURL
    const branch = process.env.SITE_BRANCH
    const home = options.baseUrl
    if (branch) options = onBranch(options, branch)
    const [tikzCache, own] = [path.join(dir, ".tikz-cache"), path.join(dir, "static")]
    const { code, pages, examples } = options
    if (examples)
      options.examples = Object.fromEntries(
        Object.entries(examples).map(([language, given]) => [
          language,
          { ...given, dir: path.resolve(dir, given.dir ?? ".") },
        ]),
      )
    if (pages) options.pages = path.resolve(dir, pages)
    if (code?.dir) options.code = { ...code, dir: path.resolve(dir, code.dir) }
    const bibliography = options.bibliography?.map((file) => path.resolve(dir, file))
    for (const file of bibliography ?? [])
      if (!existsSync(file)) throw new Error(`there is no bibliography ${file}`)
    return {
      ...options,
      branch: branch ? { name: branch, home } : undefined,
      bibliography,
      siteUrl,
      vault,
      tikzCache,
      exampleCache: path.join(dir, ".example-cache"),
      static: own,
      flashcards: path.join(dir, "flashcards"),
    }
  } catch (error) {
    throw new Error(`${config}: ${(error as Error).message}`)
  }
}

/**
 * The site being built. `astro.config.ts` reads it (`readSite`) and passes it on in the
 * environment, because the pages are bundled apart from the configuration.
 */
export function setSite(site: SiteConfig): void {
  process.env.ICOSAHEDRITE_RESOLVED = JSON.stringify(site)
}

export function loadSite(): SiteConfig {
  const json = process.env.ICOSAHEDRITE_RESOLVED
  if (!json) throw new Error("no site: astro.config.ts has not read one")
  return JSON.parse(json) as SiteConfig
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
