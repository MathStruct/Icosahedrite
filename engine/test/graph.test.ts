import assert from "node:assert/strict"
import { test } from "node:test"
import { graphView } from "../src/client/graphView"
import { graphData } from "../src/lib/graph"

const note = (id: string, links: string[], tags: string[] = [], translation?: unknown) => ({
  id,
  links,
  data: { title: id, tags, translation },
})
const notes = [
  note("b", ["a/index", "b", "file.pdf"], ["t"]),
  note("a/index", ["b", "c", "missing"]),
  note("c", [], ["t", "u"]),
  note("d", ["c"]),
  note("b-zh", ["b"], ["t"], { lang: "zh" }),
]
const data = graphData(notes, { links: new Map(notes.map(({ id, links }) => [id, links])) })

test("the graph has the notes by slug, their links to notes and their tags", () => {
  assert.deepEqual(data, {
    tags: ["t", "u"],
    notes: [
      ["a/index", "a/", [1, 2], []],
      ["b", "b", [0], [0]],
      ["c", "c", [], [0, 1]],
      ["d", "d", [2], []],
    ],
  })
})

test("the whole graph has one edge between two notes, and its tags", () => {
  const { nodes, edges } = graphView(data)
  assert.deepEqual(
    nodes.map(({ slug, label, degree }) => [slug, label, degree]),
    [
      ["a/", "a/index", 2],
      ["b", "b", 2],
      ["c", "c", 4],
      ["d", "d", 1],
      ["tags/t", "#t", 2],
      ["tags/u", "#u", 1],
    ],
  )
  assert.equal(edges.length, 6)
})

test("a note's graph has its neighbours and the edges among them", () => {
  const { nodes, edges } = graphView(data, "b")
  assert.deepEqual(new Set(nodes.map(({ slug }) => slug)), new Set(["b", "a/", "tags/t"]))
  assert.equal(edges.length, 2)
  assert.deepEqual(graphView(data, "404"), { nodes: [], edges: [], labels: new Map() })
})

test("a card is a node at its place, and a typed edge has its words", () => {
  const cards = [
    { id: "a", data: { title: "A", tags: [] } },
    { id: "cards/x", place: "cards/t#x", data: { title: "X", tags: [] } },
  ]
  const links = new Map([["a", ["cards/x"]]])
  const edges = new Map([["a", [{ to: "cards/x", type: "requires" }]]])
  const data = graphData(cards, { links, edges })
  assert.deepEqual(data.typed, [[0, 1, "Requires"]])
  const { nodes, labels } = graphView(data, "a")
  assert.deepEqual(nodes[1].slug, "cards/t#x")
  assert.deepEqual([...labels], [[0, "Requires"]])
})
