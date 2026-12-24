import { existsSync, readdirSync } from "node:fs"
import path from "node:path"

/**
 * Astro answers `/a` and `/a/` from one route, so it cannot write both `a.html` (the note
 * `a.md`) and `a/index.html` (the folder `a/`), which GitHub Pages serves side by side. A
 * folder's page is therefore rendered at `a/_index` and renamed when the build is done
 * (`src/integration.ts`). No note has the slug `_index`: Quartz's slugs map `_index` to `index`.
 */
export const indexStandIn = "_index"

/** the `[...slug]` parameter of the page of a note */
export function routeOf(slug: string): string | undefined {
  if (slug === "index") return undefined
  if (slug.endsWith("/index")) return slug.slice(0, -"index".length) + indexStandIn
  return slug
}

/** the slugs of a site's own pages (the option `pages`) and their files; `a/[name]` for several */
export function ownPageFiles(pages: string | undefined): Map<string, string> {
  const dir = pages && path.join(pages, "src/pages")
  if (!dir) return new Map()
  if (!existsSync(dir)) throw new Error(`the site's own pages: there is no ${dir}`)
  return new Map(
    readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".astro"))
      .sort()
      .map((file) => [
        file.slice(0, -".astro".length).split(path.sep).join("/"),
        path.join(dir, file),
      ]),
  )
}
