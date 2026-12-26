import assert from "node:assert/strict"
import { test } from "node:test"
import { addCode, codeIndex } from "../src/lib/code"
import { slugIndex } from "../src/lib/path"
import { definitionsIn } from "../src/lib/sources"
import { parseNote, type Vault } from "../src/lib/vault"

const walks = `import Mathlib.Order.Basic
import Len.Base

/-!
# Walks in a \`Graph\`

After \`vault/Topic/Paths (new).md\` and \`Base.lean\`. The result is \`closed\`.
-/

namespace Len.Walks

/-! ### The model -/

variable {I : Type*} [Fintype I]
  {n : ℕ}

/-- A walk, see \`Len.base\`. -/
structure Walk (n : ℕ) where
  /-- its length -/
  length : ℕ
  pos : 0 < length

omit [Fintype I] in
theorem closed (w : Walk n) :
    0 < w.length := by
  exact w.pos

/-- Its end. -/
@[simp] noncomputable def Walk.end' (w : Walk n) : ℕ :=
  w.length

private theorem secret : True := trivial

instance : Inhabited (Walk 1) :=
  ⟨⟨1, one_pos⟩⟩

variable (n) in
lemma short : True := trivial
end Len.Walks
`
const files = new Map([
  ["lean/Len.lean", "import Len.Base\nimport Len.Walks\n"],
  ["lean/Len/Base.lean", "/-! No title. -/\ndef Len.base := 1\n"],
  ["lean/Len/Walks.lean", walks],
  ["lean/Len/Walks/More.lean", "import Len.Walks\ntheorem more : True := trivial\n"],
])

function build(notes: Record<string, string>, leanFiles = true) {
  const parsed = Object.entries(notes).map(([file, source]) => parseNote(file, source))
  const slugs = parsed.map(({ slug }) => slug)
  const vault: Vault = {
    ...{ dir: "/r/vault", notes: parsed, cards: [], problems: [], slugs, collisions: [] },
    index: slugIndex(slugs),
  }
  const place = { repo: "https://example.org/r", commit: "c0", dir: "/r" }
  addCode(vault, codeIndex(files, place), "en", assert.fail, { leanFiles })
  return { vault, note: (slug: string) => vault.notes.find((n) => n.slug === slug)! }
}
const notes = {
  "Topic/Paths (new).md":
    "`Len.Walks.closed`, `Walks.lean`, `Walks.lean:3`, `Len.Base`, [[Len.Walks.Walk]]",
}

test("a Lean declaration ends before what is another's", () => {
  const found = definitionsIn(files).filter(({ file }) => file.endsWith("Walks.lean"))
  assert.deepEqual(
    found.map(({ name, line, end, hidden }) => [name, line, end, hidden]),
    [
      ["Len.Walks.Walk", 18, 21, undefined],
      ["Len.Walks.closed", 24, 26, undefined],
      ["Len.Walks.Walk.end'", 29, 30, undefined],
      ["Len.Walks.secret", 32, 32, true],
      ["Len.Walks.short", 38, 38, undefined],
    ],
  )
})

test("each Lean file that says something has a page, with its text and declarations in order", () => {
  const { vault, note } = build(notes)
  assert.deepEqual(vault.notes.map(({ slug }) => slug).sort(), [
    "Topic/Paths-(new)",
    "code/Len/Walks/Walk",
    "code/Len/Walks/closed",
    "code/lean/Len/Base",
    "code/lean/Len/Walks/More",
    // a folder has its name too
    "code/lean/Len/Walks/index",
  ])
  const page = note("code/lean/Len/Walks/index")
  assert.equal(page.title, "Walks in a Graph")
  assert.equal(page.file, "../lean/Len/Walks.lean")
  assert.equal(note("code/lean/Len/Base").title, "Len.Base")
  const body = page.body
  assert.match(body, /^`Len\.Walks` · defined in \[`lean\/Len\/Walks\.lean`\]\(https:/)
  // of the imports those that are here
  assert.match(body, /\n\nImports \[`Len\.Base`\]\(\/code\/lean\/Len\/Base\)\n\n/)
  assert.match(
    body,
    /After \[\[Topic\/Paths-\(new\)\|Paths \(new\)\]\] and \[`Base\.lean`\]\(\/code\/lean\/Len\/Base\)\. The result is \[`closed`\]\(\/code\/Len\/Walks\/closed\)/,
  )
  const order = [
    "### The model",
    "variable {I",
    "**[`Walk`",
    "**[`closed`",
    "**[`Walk.end'`",
    "`instance`",
  ]
  const places = order.map((text) => body.indexOf(text))
  assert.ok(places.every((at, i) => at > (places[i - 1] ?? 0)))
  // its own page if it has one; else where it stands
  assert.match(body, /theorem \*\*\[`closed`\]\(\/code\/Len\/Walks\/closed\)\*\* \[line 24\]\(/)
  assert.match(body, /id="lean-len-walks-walk-end-prime">\n\ndef \*\*\[`Walk\.end'`\]\(#lean-/)
  // no page: a place on its file's page
  assert.match(body, /see \[`Len\.base`\]\(\/code\/lean\/Len\/Base#lean-len-base\)/)
  // a structure with its fields, a theorem without its proof
  assert.match(body, /pos : 0 < length\n```/)
  assert.doesNotMatch(body, /exact w\.pos|secret|omit/)
  assert.match(
    note("code/Len/Walks/closed").body,
    /· \[in its file\]\(\/code\/lean\/Len\/Walks\/#lean-len-walks-closed\)/,
  )
})

test("a file's name leads to its page, one with a line to the repository", () => {
  const { note } = build(notes)
  const { body } = note("Topic/Paths-(new)")
  assert.match(body, /\[`Walks\.lean`\]\(\/code\/lean\/Len\/Walks\/\)/)
  assert.match(body, /\[`Walks\.lean:3`\]\(https:\/\/example\.org\/r\/blob\/c0\/lean\/Len\/Walks/)
  assert.match(body, /\[`Len\.Base`\]\(\/code\/lean\/Len\/Base\)/)
  // in the graph are those that a note names
  assert.equal(note("code/lean/Len/Base").frontmatter.mentioned, undefined)
  assert.equal(note("code/lean/Len/Walks/More").frontmatter.mentioned, true)
})

test("without the option there are no such pages", () => {
  const { vault, note } = build(notes, false)
  assert.ok(!vault.notes.some(({ slug }) => slug.startsWith("code/lean")))
  assert.match(note("Topic/Paths-(new)").body, /\[`Walks\.lean`\]\(https:/)
  assert.doesNotMatch(note("code/Len/Walks/closed").body, /in its file/)
})
