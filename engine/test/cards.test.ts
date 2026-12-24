import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { cardLists, isCard, placeOf } from "../src/lib/cards"
import { edgeWords, readEdges, relationsOf } from "../src/lib/edges"
import { withId, withIdsInEdges } from "../src/lib/formatCards"
import { readVault } from "../src/lib/vault"

const a = "3f9a1c2e-7b4d-4e9a-8c1f-2a3b4c5d6e7f"
const b = "8c1d4e5f-1a2b-4c3d-9e8f-7a6b5c4d3e2f"

test("cards are read beside the notes, by id; one with page: true is a page", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cards-"))
  const write = (file: string, text: string) => fs.writeFileSync(path.join(dir, file), text)
  write("Note.md", "")
  write("one.card", `---\nid: ${a}\ntitle: Card One\ntags: [t]\n---\nText`)
  write("same.card", `---\nid: ${a}\n---\n`)
  write("Paged.card", `---\nid: ${b}\npage: true\n---\n`)
  write("bare.card", "No id")
  const vault = await readVault(dir, [])
  fs.rmSync(dir, { recursive: true })
  assert.deepEqual(vault.notes.map((n) => [n.slug, n.aliases]).sort(), [
    ["Note", []],
    ["Paged", [`cards/${b}`]],
  ])
  assert.deepEqual(
    vault.cards.map((c) => [c.slug, c.aliases, c.title]),
    [[`cards/${a}`, ["one", "Card-One"], "Card One"]],
  )
  assert.deepEqual(vault.index.get("Card-One"), ["Card-One"])
  assert.deepEqual(
    vault.problems.map(({ file }) => file),
    ["bare.card", "same.card"],
  )
})

test("where cards are shown", () => {
  assert.ok(isCard(`cards/${a}`))
  assert.ok(!isCard("cards/topology"))
  assert.equal(placeOf(`cards/${a}`, ["t", "u"]), `cards/t#${a}`)
  assert.equal(placeOf(`cards/${a}`, []), `cards/#${a}`)
  const card = (slug: string, title: string, tags: string[]) => ({
    ...{ slug, title },
    frontmatter: { title, tags },
  })
  assert.deepEqual(
    cardLists([card("2", "b", ["t"]), card("1", "a", ["t", "u"])]).map((l) => [l.slug, l.cards]),
    [
      ["cards/index", ["1", "2"]],
      ["cards/t", ["1", "2"]],
      ["cards/u", ["1"]],
    ],
  )
  assert.deepEqual(cardLists([]), [])
})

test("edges are read and seen from both ends", () => {
  const warnings: string[] = []
  const slugOf = (name: string) => ({ Monad: "m", [b]: "f" })[name]
  const edges = readEdges(
    {
      edges: [
        { to: "[[Monad|x]]", type: "generalizes", note: "n" },
        { to: [["Monad"]] },
        { to: b },
        { to: "Gone" },
      ],
    },
    slugOf,
    (m) => warnings.push(m),
  )
  assert.deepEqual(edges, [
    { to: "m", type: "generalizes", note: "n" },
    { to: "m", type: "related" },
    { to: "f", type: "related" },
  ])
  assert.deepEqual(warnings, ["an edge leads to Gone, which is neither a card nor a page"])

  const target = (title: string) => ({ title, blocks: {}, theorems: {}, features: [] })
  const index = {
    targets: new Map([
      ["a", target("A")],
      ["m", target("M")],
    ]),
    edges: new Map([
      ["a", edges.slice(0, 1)],
      ["m", [{ to: "a", type: "contrasts" }]],
    ]),
    cards: new Map([["m", "cards/t#m"]]),
  }
  assert.deepEqual(
    relationsOf("a", index, "/S", "en").map(({ label, items }) => [label, items[0].href]),
    [
      ["Generalizes", "/S/cards/t#m"],
      ["Contrasts with", "/S/cards/t#m"],
    ],
  )
  assert.deepEqual(
    relationsOf("m", index, "/S", "de").map(({ label }) => label),
    ["Im Gegensatz zu", "Verallgemeinert durch"],
  )
  assert.deepEqual(edgeWords("inspired-by", "en"), ["Inspired by", "← inspired by"])
})

test("the formatter gives ids and writes edges by them", () => {
  assert.equal(withId("Text", a), `---\nid: ${a}\n---\nText`)
  assert.equal(withId("---\ntitle: x\n---\n", a), `---\nid: ${a}\ntitle: x\n---\n`)
  const has = `---\ntitle: x\nid: ${b}\n---\n`
  assert.equal(withId(has, a), has)
  const known = {
    idOf: (name: string) => (name === "Monad" ? b : undefined),
    titleOf: (id: string) => (id === b ? "Monad" : undefined),
  }
  const source = (to: string) => `---\nedges:\n  - to: ${to}\n    type: x\n---\nto: "[[Monad]]"\n`
  const done = source(`${b} # Monad`)
  for (const to of ['"[[Monad]]"', "[[Monad]]", b, `${b} # Old title`])
    assert.equal(withIdsInEdges(source(to), known), done)
  assert.equal(withIdsInEdges(done, known), done)
  assert.equal(withIdsInEdges(source('"[[Page]]"'), known), source('"[[Page]]"'))
})
