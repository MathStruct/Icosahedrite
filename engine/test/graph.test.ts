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

test("the whole graph has one edge between two notes, and its tags; what is linked to weighs", () => {
  const { nodes, edges } = graphView(data)
  assert.deepEqual(
    nodes.map(({ slug, label, weight, rank }) => [slug, label, weight, rank]),
    [
      ["a/", "a/index", 1, 1],
      ["b", "b", 1, 2],
      ["c", "c", 2, 0],
      ["d", "d", 0, 3],
      ["tags/t", "#t", 2, 0],
      ["tags/u", "#u", 1, 1],
    ],
  )
  assert.equal(edges.length, 6)
  assert.deepEqual(
    edges.filter(({ to }) => to < 4),
    [
      { from: 0, to: 1, mutual: true },
      { from: 0, to: 2, mutual: false },
      { from: 3, to: 2, mutual: false },
    ],
  )
})

test("a note's graph has its neighbours and the edges among them", () => {
  const { nodes, edges } = graphView(data, "b")
  assert.deepEqual(new Set(nodes.map(({ slug }) => slug)), new Set(["b", "a/", "tags/t"]))
  assert.equal(edges.length, 2)
  assert.deepEqual(graphView(data, "404"), { nodes: [], edges: [] })
})

test("a card is a node at its place, and a typed edge has its words", () => {
  const cards = [
    { id: "a", data: { title: "A", tags: [] } },
    { id: "cards/x", place: "cards/t#x", card: true, data: { title: "X", tags: [] } },
  ]
  const links = new Map([["a", ["cards/x"]]])
  const edges = new Map([["a", [{ to: "cards/x", type: "requires" }]]])
  const data = graphData(cards, { links, edges })
  assert.deepEqual(data.typed, [[0, 1, "Requires"]])
  assert.deepEqual(data.cards, [1])
  const { nodes, edges: shown } = graphView(data, "a")
  assert.deepEqual(nodes[1].slug, "cards/t#x")
  assert.deepEqual(
    nodes.map(({ kind }) => kind),
    ["note", "card"],
  )
  assert.deepEqual(shown, [{ from: 0, to: 1, mutual: false, label: "Requires", directed: true }])
})

test("a typed edge goes from where it is written, also if the other note links back", () => {
  const notes = [note("a", ["b"]), note("b", ["a"]), note("code/M/f", ["b"])]
  const links = new Map(notes.map(({ id, links }) => [id, links]))
  const view = (type: string) =>
    graphView(graphData(notes, { links, edges: new Map([["b", [{ to: "a", type }]]]) }))
  assert.deepEqual(view("proves").edges[0], {
    ...{ from: 1, to: 0, mutual: true },
    ...{ label: "Proves", directed: true },
  })
  assert.equal(view("contrasts").edges[0].directed, false)
  assert.equal(view("proves").nodes[2].kind, "code")
})
