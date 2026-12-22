import { getCollection } from "astro:content"
import { live } from "./lib/live"
import { buildShell, type Shell } from "./lib/shell"
import { loadSite } from "./lib/site"

let built: Promise<Shell> | undefined

/** the shell's data, computed once per build; the dev server computes it anew, notes change there */
export function siteShell(): Promise<Shell> {
  const build = async () => buildShell(await getCollection("notes"), loadSite(), live.index)
  return import.meta.env.PROD ? (built ??= build()) : build()
}
