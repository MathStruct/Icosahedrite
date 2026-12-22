/**
 * The graph of a site's notes: `static/graph.json`, written by the build and fetched when a reader
 * opens the graph (`src/client/graph.ts`).
 */
import type { GraphData, GraphNote } from "../client/graphView"
import { simplifySlug } from "./path"
import { slugOfUrl } from "./transformers/links"

interface Note {
  id: string
  data: { title: string; tags: string[]; links: string[]; translation?: unknown }
}

/** links to pages that are no note, to the note itself and to translations are left out */
export function graphData(notes: readonly Note[], base: string): GraphData {
  const listed = notes
    .filter(({ data }) => !data.translation)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
  const position = new Map(listed.map(({ id }, i) => [id, i]))
  const tags = [...new Set(listed.flatMap(({ data }) => data.tags))].sort()
  const tagPosition = new Map(tags.map((tag, i) => [tag, i]))
  return {
    tags,
    notes: listed.map(({ id, data }, i): GraphNote => {
      const targets = data.links.map((url) => position.get(slugOfUrl(url, base)))
      const links = new Set(targets.filter((n) => n !== undefined && n !== i) as number[])
      return [data.title, simplifySlug(id), [...links], data.tags.map((t) => tagPosition.get(t)!)]
    }),
  }
}
