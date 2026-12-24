/**
 * The graph of a site's notes: `static/graph.json`, written by the build and fetched when a reader
 * opens the graph (`src/client/graph.ts`).
 */
import type { GraphData, GraphNote } from "../client/graphView"
import { edgeWords } from "./edges"
import { simplifySlug } from "./path"
import type { SiteIndex } from "./siteIndex"

interface Note {
  id: string
  /** where it is, if not at its slug: a card */
  place?: string
  data: { title: string; tags: string[]; translation?: unknown }
}

/** links to pages that are no note, to the note itself and to translations are left out */
export function graphData(
  notes: readonly Note[],
  { links, edges = new Map() }: Pick<SiteIndex, "links"> & Partial<Pick<SiteIndex, "edges">>,
  locale = "en",
): GraphData {
  const listed = notes
    .filter(({ data }) => !data.translation)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
  const position = new Map(listed.map(({ id }, i) => [id, i]))
  const tags = [...new Set(listed.flatMap(({ data }) => data.tags))].sort()
  const tagPosition = new Map(tags.map((tag, i) => [tag, i]))
  const typed = listed.flatMap(({ id }, i) =>
    (edges.get(id) ?? []).flatMap(({ to, type }): [number, number, string][] => {
      const target = position.get(to)
      return target === undefined ? [] : [[i, target, edgeWords(type, locale)[0]]]
    }),
  )
  return {
    tags,
    ...(typed.length ? { typed } : {}),
    notes: listed.map(({ id, place, data }, i): GraphNote => {
      const targets = (links.get(id) ?? []).map((slug) => position.get(slug))
      const linked = new Set(targets.filter((n) => n !== undefined && n !== i) as number[])
      return [
        data.title,
        place ?? simplifySlug(id),
        [...linked],
        data.tags.map((t) => tagPosition.get(t)!),
      ]
    }),
  }
}
