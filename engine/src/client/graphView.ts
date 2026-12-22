/** The nodes and edges a graph shows, from `static/graph.json` (`src/lib/graph.ts`). */

/** a note: its title, its simple slug (`a/` for a folder's note), the notes it links to and its
 * tags, both as positions in the lists of the graph */
export type GraphNote = [title: string, slug: string, links: number[], tags: number[]]

export interface GraphData {
  notes: GraphNote[]
  tags: string[]
}

export interface GraphNode {
  slug: string
  label: string
  isTag: boolean
  /** how many edges it has in what is shown */
  degree: number
}

export interface GraphView {
  nodes: GraphNode[]
  /** positions in `nodes`; two notes that link to each other have one edge */
  edges: [number, number][]
}

/** the whole site; or, around a note (`slug`), it, its neighbours and the edges among them */
export function graphView({ notes, tags }: GraphData, slug?: string): GraphView {
  const nodes: GraphNode[] = [
    ...notes.map(([title, slug]) => ({ slug, label: title, isTag: false, degree: 0 })),
    ...tags.map((tag) => ({ slug: `tags/${tag}`, label: `#${tag}`, isTag: true, degree: 0 })),
  ]
  let edges: [number, number][] = []
  const seen = new Set<number>()
  notes.forEach(([, , links, tagged], from) => {
    for (const to of [...links, ...tagged.map((tag) => tag + notes.length)]) {
      const key = Math.min(from, to) * nodes.length + Math.max(from, to)
      if (!seen.has(key)) edges.push([from, to])
      seen.add(key)
    }
  })

  let shown = nodes.map((_, i) => i)
  if (slug !== undefined) {
    const centre = nodes.findIndex((node) => node.slug === slug)
    const near = new Set(centre < 0 ? [] : [centre])
    for (const [a, b] of edges) {
      if (a === centre) near.add(b)
      if (b === centre) near.add(a)
    }
    shown = [...near]
    edges = edges.filter(([a, b]) => near.has(a) && near.has(b))
  }
  const place = new Map(shown.map((old, i) => [old, i]))
  edges = edges.map(([a, b]) => [place.get(a)!, place.get(b)!])
  const result = shown.map((i) => nodes[i])
  for (const edge of edges) for (const i of edge) result[i].degree++
  return { nodes: result, edges }
}
