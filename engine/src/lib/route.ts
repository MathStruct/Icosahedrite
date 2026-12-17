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
