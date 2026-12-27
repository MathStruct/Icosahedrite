import assert from "node:assert/strict"
import test from "node:test"
import { healthOf, healthReport, mostRows } from "../src/lib/health"

const links = new Map([
  ["index", ["a", "gone"]],
  ["a", ["a", "b/index"]],
  ["b/index", ["https"]],
  ["c", ["index"]],
  ["a-zh", []],
])
const files = new Set(["index.html", "a.html", "b/index.html", "c.html", "a-zh.html"])
const backlinks = new Map([["a", [{ from: "index" }, { from: "a" }]]])

test("orphans and dead ends", () => {
  const health = healthOf(
    { links, backlinks, files },
    ["index.md: gone"],
    ["c.md: a#x"],
    (s) => s === "a-zh",
  )
  assert.deepEqual(health, {
    ...{ notes: 4, broken: ["index.md: gone"], missing: ["c.md: a#x"] },
    ...{ orphans: ["c"], deadEnds: ["b/index"] },
  })
  const report = healthReport(health, "A site")
  assert.match(report, /\| 4 \| 1 \| 1 \| 1 \| 1 \|/)
  assert.match(report, /\| index\.md \| gone \|/)
  assert.match(report, /\| c\.md \| a#x \|/)
  assert.match(report, /<details><summary>Notes that no note links to/)
})

test("a table ends somewhere, and its cells hold", () => {
  const orphans = Array.from({ length: mostRows + 3 }, (_, i) => `n|${i}`)
  const report = healthReport({ notes: 1, broken: [], missing: [], orphans, deadEnds: [] }, "S")
  assert.match(report, /n\\\|0 \|/)
  assert.match(report, /… and 3 more/)
  assert.doesNotMatch(report, /leads to nothing published/)
})
