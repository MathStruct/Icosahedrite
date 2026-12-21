/**
 * Writes the new engine's site configuration (`engine/src/lib/site.ts`) for a site that is
 * configured for Quartz: baseUrl, pageTitle, pageTitleSuffix, locale, ignorePatterns, math,
 * dateSources, defaultDateType, rss and cname read from its quartz.config.ts; the TikZ cache and the
 * static files are the site directory's `.tikz-cache/` and `static/`. The layout options come from
 * its quartz.layout.ts, which is run with a stand-in for the preset that returns what it is given.
 * Used by `tools/icosahedrite-site.sh` until A9 defines how a site configures the new engine.
 *
 *   npx tsx tools/site-json.ts SITE_DIR/quartz.config.ts CONTENT_DIR > site.json
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { ignorePatternsOf } from "./survey"

/** the last string literal on the first line that sets `key` (a default after `??` included) */
export function stringOption(source: string, key: string): string | undefined {
  const line = source.split("\n").find((l) => new RegExp(`\\b${key}\\s*:`).test(l))
  return line
    ?.match(/"([^"]*)"/g)
    ?.at(-1)
    ?.slice(1, -1)
}

/** the string literals of the first line that sets `key`: `math: ["typst", "katex"]` */
export function listOption(source: string, key: string): string[] | undefined {
  const line = source.split("\n").find((l) => new RegExp(`^\\s*${key}\\s*:`).test(l))
  return line?.match(/"([^"]*)"/g)?.map((s) => s.slice(1, -1))
}

/** the first line that sets `key` to true or false */
export function booleanOption(source: string, key: string): boolean | undefined {
  const value = source.match(new RegExp(`^\\s*${key}\\s*:\\s*(true|false)\\b`, "m"))?.[1]
  return value === undefined ? undefined : value === "true"
}

export function siteJson(configSource: string, vault: string, siteDir = "") {
  const baseUrl = stringOption(configSource, "baseUrl")
  const peoplePages = stringOption(configSource, "peoplePages")
  if (!baseUrl) throw new Error("no baseUrl in the configuration")
  return {
    vault: path.resolve(vault),
    baseUrl,
    pageTitle: stringOption(configSource, "pageTitle") ?? baseUrl,
    pageTitleSuffix: stringOption(configSource, "pageTitleSuffix") ?? "",
    ignorePatterns: ignorePatternsOf(configSource),
    math: listOption(configSource, "math") ?? "katex",
    dateSources: listOption(configSource, "dateSources") ?? ["frontmatter", "git", "filesystem"],
    defaultDateType: stringOption(configSource, "defaultDateType") ?? "modified",
    locale: stringOption(configSource, "locale") ?? "en-US",
    rss: booleanOption(configSource, "rss") ?? true,
    cname: booleanOption(configSource, "cname") ?? false,
    ...(peoplePages && { peoplePages }),
    static: path.resolve(siteDir, "static"),
    tikzCache: path.resolve(siteDir, ".tikz-cache"),
  }
}

/** the order a site's explorer `sortFn` gives its folders: the keys of its `rank` table */
export function folderOrderOf(sortFn: unknown): string[] | undefined {
  if (typeof sortFn !== "function") return undefined
  const table = String(sortFn).match(/\brank\s*=\s*\{([^}]*)\}/)?.[1]
  if (!table) throw new Error("explorer.sortFn has no `rank` table to take the folders' order from")
  return [...table.matchAll(/"?([\w-]+)"?\s*:\s*(\d+)/g)]
    .sort((a, b) => Number(a[2]) - Number(b[2]))
    .map(([, name]) => name)
}

/** the options a site's quartz.layout.ts passes to `siteLayout`, as the new engine names them */
export async function layoutJson(file: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-layout-"))
  try {
    fs.mkdirSync(path.join(dir, "mathstruct"))
    fs.writeFileSync(path.join(dir, "package.json"), `{ "type": "module" }`)
    fs.copyFileSync(file, path.join(dir, "quartz.layout.ts"))
    fs.writeFileSync(
      path.join(dir, "mathstruct/layout.ts"),
      "export const siteLayout = (o) => ({ sharedPageComponents: o })",
    )
    const layout = await import(pathToFileURL(path.join(dir, "quartz.layout.ts")).href)
    const { explorer, right, searchSites: _, ...options } = layout.sharedPageComponents
    if (right?.length) throw new Error(`${file}: \`right\` has no counterpart yet (recentNotes?)`)
    return { ...options, folderOrder: folderOrderOf(explorer?.sortFn) }
  } finally {
    fs.rmSync(dir, { recursive: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [config, vault] = process.argv.slice(2)
  if (!config || !vault) throw new Error("usage: site-json.ts QUARTZ_CONFIG CONTENT_DIR")
  const json = {
    ...siteJson(fs.readFileSync(config, "utf8"), vault, path.dirname(config)),
    ...(await layoutJson(path.join(path.dirname(config), "quartz.layout.ts"))),
  }
  process.stdout.write(JSON.stringify(json, null, 2))
}
