import assert from "node:assert/strict"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { randomFrom } from "../src/card"
import { renderMarkdown, slugIndex } from "../src/lib/markdown"
import { readPrograms } from "../src/lib/programs"

const folder = (files: Record<string, string>) => {
  const dir = mkdtempSync(path.join(tmpdir(), "programs-"))
  for (const [file, text] of Object.entries(files)) writeFileSync(path.join(dir, file), text)
  return dir
}

test("a module is made into one file, named by its content", async () => {
  const warnings: string[] = []
  const dir = folder({
    "sum.ts": `import { add } from "./Shared"; export default (e: Element) => { e.append(add(1, 2)) }`,
    "Shared.ts": `export const add = (a: number, b: number) => String(a + b)`,
    "none.ts": `export const x = 1`,
    "far.ts": `import x from "https://example.org/x.js"; export default x`,
    "broken.ts": `export default (`,
  })
  const programs = await readPrograms(dir, (m) => warnings.push(m))
  assert.deepEqual([...programs.keys()], ["sum"])
  const { file, code } = programs.get("sum")!
  assert.match(file, /^sum\.[0-9a-f]{8}$/)
  assert.doesNotMatch(code, /import/)
  assert.equal(warnings.length, 3)
  assert.match(warnings.join("\n"), /would load https:\/\/example.org\/x.js/)
  assert.match(warnings.join("\n"), /no default export/)
  assert.equal((await readPrograms(path.join(dir, "nowhere"), assert.fail)).size, 0)
})

const programs = new Map([["sum", { file: "sum.01234567", code: "" }]])
const render = (body: string) =>
  renderMarkdown("A", body, { index: slugIndex(["A"]), base: "/S", programs })
const card = (block: string) => `> [!flashcard] How much?\n> Add.\n> ${block}\n\n^c`

test("a flashcard with a program", async () => {
  const { html, items, features, messages } = await render(card("```program sum\n> most: 9\n> ```"))
  assert.deepEqual(messages, [])
  assert.ok(features.includes("programs"))
  assert.match(
    html,
    /<div class="program"[^>]* data-program="\/S\/static\/programs\/sum\.01234567\.js"/,
  )
  const [item] = items!.items
  assert.equal(items!.items.length, 1)
  assert.deepEqual(
    [item.id, item.kind, item.ask, item.title, item.hidden],
    ["c", "program", "play", "How much?", false],
  )
  assert.deepEqual(JSON.parse(item.program!.parameters), { most: 9 })
  const other = await render(card("```program sum\n> most: 8\n> ```"))
  assert.notEqual(other.items!.items[0].hash, item.hash)
})

test("what is wrong with a program card is said, and the block stays", async () => {
  for (const [body, problem] of [
    [card("```program product\n> ```"), /no such module/],
    [card("```program sum\n> - 1\n> ```"), /parameters/],
    ["```program sum\n```", /not in a flashcard/],
  ] as const) {
    const { html, messages, features } = await render(body)
    assert.match(messages.join(), problem)
    assert.match(html, /<pre/)
    assert.ok(!features.includes("programs"))
  }
})

test("a seed gives the same numbers in every program", () => {
  const random = randomFrom(42)
  assert.deepEqual(
    [random(), random(), random()].map((n) => n.toFixed(6)),
    ["0.601104", "0.448291", "0.852466"],
  )
})
