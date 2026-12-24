import assert from "node:assert/strict"
import type { Element } from "hast"
import { test } from "node:test"
import { comparedPairs, compareSlug, halfOf } from "../src/lib/compare"
import { renderMarkdown, slugIndex } from "../src/lib/markdown"

test("pairs come from the frontmatter and from contrasts, each once", () => {
  const note = (slug: string, compare?: unknown) => ({ slug, frontmatter: { compare } })
  const warnings: string[] = []
  const pairs = comparedPairs(
    [note("a", ["[[b]]", "gone"]), note("b", "[[a]]"), note("c")],
    new Map([
      ["c", [{ to: "a", type: "contrasts" }]],
      ["a", [{ to: "cards/x", type: "contrasts" }]],
    ]),
    (name) => (name === "gone" ? undefined : name),
    (slug, m) => warnings.push(`${slug} ${m}`),
  )
  assert.deepEqual(pairs.map(compareSlug), ["compare/a/b", "compare/c/a"])
  assert.deepEqual(warnings, ["a compares with gone, which is no page"])
})

const h = (tagName: string, ...children: Element[]): Element => ({
  ...{ type: "element", tagName, properties: { id: "x" } },
  children,
})

test("a half has no ids of its own", async () => {
  const { tree } = await renderMarkdown("a", "## H\n\n[to](#h)", {
    index: slugIndex(["a"]),
    base: "",
  })
  const text = JSON.stringify(halfOf(tree, "/S/a"))
  assert.doesNotMatch(text, /"id":/)
  const drawing = { type: "root" as const, children: [h("svg", h("g"))] }
  assert.match(JSON.stringify(halfOf(drawing, "")), /"id":"x"/)
  assert.match(text, /"href":"\/S\/a#h"/)
})
