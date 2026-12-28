/** The nodes and edges a graph shows, from `static/graph.json` (`src/lib/graph.ts`). */

/** a note: its title, its simple slug (`a/` for a folder's note), the notes it links to and its
 * tags, both as positions in the lists of the graph */
export type GraphNote = [title: string, slug: string, links: number[], tags: number[]]

export interface GraphData {
  notes: GraphNote[]
  tags: string[]
  /** the positions in `notes` of what is written as a `.card` */
  cards?: number[]
  /** the edges with a type, between positions in `notes`: how it reads from the first; with a 1 if
   * it reads the same from the second */
  typed?: [from: number, to: number, label: string, even?: 1][]
}

export type Kind = "note" | "card" | "code" | "tag"

export interface GraphNode {
  slug: string
  label: string
  kind: Kind
  /** how prominent it is: in the whole graph, how many notes link to it or have the tag; around a
   * note, how many edges it has in what is shown */
  weight: number
  /** its place by weight among the tags or among all others, from 0 */
  rank: number
}

/** from the note that links to the one linked to, positions in `nodes`; to a tag from what has it */
export interface GraphEdge {
  from: number
  to: number
  /** the second links to the first too */
  mutual: boolean
  /** what the edge says, if it has a type */
  label?: string
  /** it has a type that reads one way, from `from` to `to` */
  directed?: boolean
}

export interface GraphView {
  nodes: GraphNode[]
  /** two notes that link to each other have one edge */
  edges: GraphEdge[]
}

/** the whole site; or, around a note (`slug`), it, its neighbours and the edges among them */
export function graphView(
  { notes, tags, cards = [], typed = [] }: GraphData,
  slug?: string,
): GraphView {
  const isCard = new Set(cards)
  const nodes: GraphNode[] = [
    ...notes.map(([title, slug], i) => {
      const kind: Kind = isCard.has(i) ? "card" : slug.startsWith("code/") ? "code" : "note"
      return { slug, label: title, kind, weight: 0, rank: 0 }
    }),
    ...tags.map((tag) => ({
      ...{ slug: `tags/${tag}`, label: `#${tag}`, kind: "tag" as const },
      ...{ weight: 0, rank: 0 },
    })),
  ]
  const keyOf = (a: number, b: number) => Math.min(a, b) * nodes.length + Math.max(a, b)
  const between = new Map<number, GraphEdge>()
  notes.forEach(([, , links, tagged], from) => {
    for (const to of [...links, ...tagged.map((tag) => tag + notes.length)]) {
      const edge = between.get(keyOf(from, to))
      if (edge) edge.mutual ||= edge.from === to
      else between.set(keyOf(from, to), { from, to, mutual: false })
    }
  })
  for (const [from, to, label, even] of typed) {
    const edge = between.get(keyOf(from, to))
    if (edge && edge.label === undefined) Object.assign(edge, { from, to, label, directed: !even })
  }

  let edges = [...between.values()]
  let shown = nodes.map((_, i) => i)
  if (slug !== undefined) {
    const centre = nodes.findIndex((node) => node.slug === slug)
    const near = new Set(centre < 0 ? [] : [centre])
    for (const { from, to } of edges) {
      if (from === centre) near.add(to)
      if (to === centre) near.add(from)
    }
    shown = [...near]
    edges = edges.filter(({ from, to }) => near.has(from) && near.has(to))
  }
  for (const { from, to, mutual } of edges) {
    nodes[to].weight++
    if (mutual || slug !== undefined) nodes[from].weight++
  }
  const place = new Map(shown.map((old, i) => [old, i]))
  edges = edges.map((edge) => ({
    ...edge,
    from: place.get(edge.from)!,
    to: place.get(edge.to)!,
  }))
  const result = shown.map((i) => nodes[i])
  const byWeight = [...result].sort((a, b) => b.weight - a.weight)
  for (const tag of [true, false])
    byWeight
      .filter(({ kind }) => (kind === "tag") === tag)
      .forEach((node, rank) => (node.rank = rank))
  return { nodes: result, edges }
}
