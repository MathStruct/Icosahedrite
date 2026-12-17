/**
 * Writes the new engine's site configuration (`engine/src/lib/site.ts`) for a site that is
 * configured for Quartz: baseUrl, pageTitle, pageTitleSuffix and ignorePatterns read from its quartz.config.ts.
 * Used by `tools/icosahedrite-site.sh` until A9 defines how a site configures the new engine.
 *
 *   npx tsx tools/site-json.ts SITE_DIR/quartz.config.ts CONTENT_DIR > site.json
 */
import fs from "node:fs"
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

export function siteJson(configSource: string, vault: string) {
  const baseUrl = stringOption(configSource, "baseUrl")
  if (!baseUrl) throw new Error("no baseUrl in the configuration")
  return {
    vault: path.resolve(vault),
    baseUrl,
    pageTitle: stringOption(configSource, "pageTitle") ?? baseUrl,
    pageTitleSuffix: stringOption(configSource, "pageTitleSuffix") ?? "",
    ignorePatterns: ignorePatternsOf(configSource),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [config, vault] = process.argv.slice(2)
  if (!config || !vault) throw new Error("usage: site-json.ts QUARTZ_CONFIG CONTENT_DIR")
  process.stdout.write(JSON.stringify(siteJson(fs.readFileSync(config, "utf8"), vault), null, 2))
}
