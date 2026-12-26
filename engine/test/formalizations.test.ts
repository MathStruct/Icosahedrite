import assert from "node:assert/strict"
import { test } from "node:test"
import { addCode, codeIndex } from "../src/lib/code"
import { slugIndex } from "../src/lib/path"
import { parseNote, type Vault } from "../src/lib/vault"

const files = new Map([
  [
    "Trees.lean",
    "namespace Trees\n/-- Exact. -/\ntheorem exact_tree : 1 = 1 := rfl\ntheorem bound : 1 = 1 := rfl\nend Trees\n",
  ],
  ["Loops.lean", "namespace Loops\ntheorem bound : 2 = 2 := rfl\nend Loops\n"],
  ["src/T.jl", "module T\nexact_tree(x) = x\nend\n"],
])
const table = (rows: string[], head = "| statement | Lean | what differs |") =>
  `---\nformalizations: true\n---\n${head}\n|---|---|---|\n${rows.join("\n")}\n`

function build(notes: Record<string, string>) {
  const parsed = Object.entries(notes).map(([file, source]) => parseNote(file, source))
  const slugs = parsed.map(({ slug }) => slug)
  const vault: Vault = {
    ...{ dir: "/v", notes: parsed, cards: [], problems: [], slugs, collisions: [] },
    index: slugIndex(slugs),
  }
  const warnings: string[] = []
  const place = { repo: "https://example.org/r", commit: "c0", dir: "/r" }
  addCode(vault, codeIndex(files, place), "en", (m) => warnings.push(m))
  return { body: (slug: string) => vault.notes.find((n) => n.slug === slug)!.body, warnings }
}
const exact = "[`exact_tree`](/code/Trees/exact_tree)"

test("a row is shown after the theorem that it links to, and at the declaration", () => {
  const { body, warnings } = build({
    "a/On Trees.md": "> [!theorem] T\n> Text.\n\n^thm-t\n\n> [!proof]\n> P.\n",
    "Lean.md": table(["| [[On Trees#^thm-t\\|Trees]], §1 | `exact_tree` | only $1 \\| 2$ |"]),
  })
  assert.deepEqual(warnings, [])
  const what = "*What differs:* only $1 | 2$"
  assert.equal(
    body("a/On-Trees"),
    `> [!theorem] T\n> Text.\n\n^thm-t\n\n**Lean:** ${exact}. ${what}\n\n> [!proof]\n> P.\n`,
  )
  const page = body("code/Trees/exact_tree")
  assert.ok(page.includes(`**Formalizes:** [[On Trees#^thm-t|Trees]], §1\n\n${what}`), page)
  // the name in the table is Lean's, not Julia's of the same name
  assert.ok(body("Lean").includes(`| ${exact} |`))
})

test("an id in the last line of a quote, and one in a fence", () => {
  const { body } = build({
    "A.md": "```\n^i\n```\n\n> [!lemma]\n> One ^i\n> two\n\nAfter\n",
    "Lean.md": table(["| [[A#^i]] | `exact_tree` | |", "| [[A#^i]] | `Loops.bound` | |"]),
  })
  assert.equal(
    body("A"),
    `\`\`\`\n^i\n\`\`\`\n\n> [!lemma]\n> One ^i\n> two\n\n**Lean:** ${exact}.\n\n**Lean:** [\`Loops.bound\`](/code/Loops/bound).\n\nAfter\n`,
  )
})

test("a statement without an id is listed at the end of its note, with those that are the same note's", () => {
  const { body, warnings } = build({
    "A.md": "Text.\n",
    "B.md": "Text.\n",
    "Lean.md": table([
      "| [[A]]: it is exact | `exact_tree`, `bound` | finite |",
      "| the same, §2 | `exact_tree` | |",
      "| [[A]] and [[B]]: both | `exact_tree` | |",
      "| no note | `exact_tree` | |",
      "| the same | `exact_tree` | |",
    ]),
  })
  assert.deepEqual(warnings, [])
  // `bound` is that of the file that the row's other name is in
  assert.equal(
    body("A"),
    [
      ...["Text.", "", "## Formalized in Lean", ""],
      `- It is exact: ${exact}, [\`bound\`](/code/Trees/bound). *What differs:* finite`,
      `- §2: ${exact}.`,
      `- [[A]] and [[B]]: both: ${exact}.`,
      `- ${exact}.`,
      "",
    ].join("\n"),
  )
  assert.match(body("B"), /^Text\.\n\n## Formalized in Lean\n\n- \[\[A\]\] and \[\[B\]\]: both: /)
  assert.match(body("code/Trees/exact_tree"), /\*\*Formalizes:\*\* \[\[A\|A\]\], §2/)
})

test("what is not there is reported", () => {
  const { warnings } = build({
    "A.md": "Text.\n",
    "Lean.md": table(["| [[A#^no]] | `gone`, `exact_tree` | |"]),
    "Rocq.md": table(["| [[A]] | `x` | |"], "| a | Rocq | b |"),
  })
  assert.deepEqual(warnings, [
    "Lean.md: there is no gone in the Lean code",
    "Rocq.md: no table has a second column headed Lean or Julia",
    "Lean.md: there is no ^no in A.md",
  ])
})

test("a table in a note that does not say so is a table", () => {
  const { body } = build({ "A.md": "T\n", "L.md": "| a | Lean |\n|---|---|\n| [[A]] | `x` |\n" })
  assert.equal(body("A"), "T\n")
})
