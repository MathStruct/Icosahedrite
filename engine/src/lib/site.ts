/**
 * A site's configuration: which vault to build and where it is served. Read from the JSON file
 * named by `ICOSAHEDRITE_SITE`; without it, this repository's own vault. The options of
 * Q-SPEC-001 §2 not listed here arrive with the backlog rows that use them (A4–A9).
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { DateSource } from "./transformers/dates"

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
  /** the site's cache of rendered TikZ diagrams; relative paths are relative to the configuration
   * file (default: `.tikz-cache` beside the vault) */
  tikzCache: string
}

/** left out of every site's build */
export const ignoredEverywhere = ["private", ".obsidian", ".tikz-cache"]

const engineRoot = path.resolve(fileURLToPath(import.meta.url), "../../..")

const defaults: SiteConfig = {
  vault: path.join(engineRoot, "../vault"),
  baseUrl: "mathstruct.org/quartz",
  pageTitle: "icosahedrite",
  pageTitleSuffix: "",
  locale: "en-US",
  ignorePatterns: ["templates"],
  math: "katex",
  dateSources: ["frontmatter", "git", "filesystem"],
  tikzCache: path.join(engineRoot, "../vault/.tikz-cache"),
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
    pageTitle: raw.baseUrl,
    ...raw,
    vault,
    tikzCache: raw.tikzCache ? path.resolve(dir, raw.tikzCache) : path.join(vault, ".tikz-cache"),
  }
}

/** `mathstruct.org/Sophia/` -> `{ origin: "https://mathstruct.org", base: "/Sophia" }` */
export function splitBaseUrl(baseUrl: string): { origin: string; base: string } {
  const [host, ...rest] = baseUrl.replace(/^https?:\/\//, "").split("/")
  const segments = rest.filter((s) => s !== "")
  return { origin: `https://${host}`, base: segments.length ? "/" + segments.join("/") : "" }
}
