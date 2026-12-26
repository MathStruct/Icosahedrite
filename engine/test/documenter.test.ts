import assert from "node:assert/strict"
import { test } from "node:test"
import { addCode, codeIndex } from "../src/lib/code"
import { firstSentence } from "../src/lib/documenter"
import { slugIndex } from "../src/lib/path"
import { parseNote, type Vault } from "../src/lib/vault"

const files = new Map([
  [
    "src/Len.jl",
    `"The package."
module Len
export lens, Pair,
    bare
include("lens.jl")
include("extra.jl")
end
`,
  ],
  [
    "src/lens.jl",
    `"""
    lens(x)

A lens, e.g. \`\`x\`\` in [the guide](@ref guide). More [smith2020](@cite).
"""
lens(x) = x
"A pair."
struct Pair end
bare(x) = x
"For us."
_inner(x) = x
undocumented(x) = x
`,
  ],
  ["src/extra.jl", `"Extra."\nextra(x) = x\n`],
  ["Len.lean", "namespace Len\n/-- Lean's. -/\ntheorem comm : 1 = 1 := rfl\nend Len\n"],
])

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
  return { vault, warnings, note: (slug: string) => vault.notes.find((n) => n.slug === slug)! }
}
const fence = (kind: string, text = "") => `\`\`\`@${kind}\n${text}\n\`\`\`\n`

test("@autodocs lists what is documented, by kind and then as in the files", () => {
  const { note, warnings } = build({
    "api/a.md": fence("autodocs", 'Modules = [Len]\nPages = ["extra.jl", "lens.jl"]'),
    "api/guide.md": "# [Guide](@id guide)\n",
  })
  assert.equal(
    note("api/a").body,
    [
      "- [`Pair`](/code/Len/Pair): A pair",
      "- [`extra`](/code/Len/extra): Extra",
      "- [`lens`](/code/Len/lens): A lens, e.g. $x$ in [[api/guide|the guide]]",
      "- [`_inner`](/code/Len/_inner): For us\n",
    ].join("\n"),
  )
  // the docstring's page has the link and the citation too
  assert.match(
    note("code/Len/lens").body,
    /in \[\[api\/guide\|the guide\]\]\. More \[@smith2020\]\./,
  )
  assert.deepEqual(warnings, ["exported without a docstring: Len.bare"])
})

test("what @autodocs is to show, and what is in none", () => {
  const { note, warnings } = build({
    "a.md": fence("autodocs", "Modules = [Len]\nPrivate = false\nOrder = [:function]"),
    "b.md": fence("autodocs", 'Pages = ["none.jl"]'),
  })
  assert.equal(
    note("a").body.trim(),
    "- [`lens`](/code/Len/lens): A lens, e.g. $x$ in [the guide](@ref guide)".replace(
      "[the guide](@ref guide)",
      "the guide",
    ),
  )
  assert.deepEqual(warnings.slice(0, 3), [
    'b.md: @autodocs finds nothing: Pages = ["none.jl"]',
    "exported without a docstring: Len.bare",
    "exported and in no @docs or @autodocs: Len.Pair",
  ])
})

test("@docs, @index and @meta", () => {
  const { note, warnings } = build({
    "a.md": `${fence("meta", "CurrentModule = Len")}\n${fence("docs", "Pair\ngone")}\n${fence("index")}`,
  })
  const { body } = note("a")
  assert.ok(
    body.includes("**[`Pair`](/code/Len/Pair)**\n\n```julia\nstruct Pair end\n```\n\nA pair."),
    body,
  )
  assert.ok(body.includes("> [!abstract]- Index (5)\n> [`extra`](/code/Len/extra) · "), body)
  assert.ok(!body.includes("CurrentModule"))
  assert.equal(warnings[0], "a.md: @docs: there is no gone in the site's code")
})

test("a page of Documenter's: its title, links, pictures, admonitions, works and examples", () => {
  const { note, vault, warnings } = build({
    "api/sub/page.md": [
      "# [The `Page`](@id page)\n",
      "[up](../other.md#x), ![](a.png), [out](https://e.org), `[no](x.md)`, [to](@ref part)\n",
      '!!! note "T"\n    ``y``, [a, b](@cite), [a](@citet)\n',
      "## [A part](@id part)\n",
      "```@example one\n1 + 1\n```\n",
      "```@setup one\nz = 1\n```\n",
      fence("contents"),
      fence("bibliography"),
      fence("eval", "1"),
    ].join("\n"),
    "page.md": "[[page]]",
  })
  const page = note("api/sub/page")
  assert.equal(page.title, "The Page")
  assert.ok(!page.body.includes("(@id"))
  assert.ok(
    page.body.includes(
      "[up](/api/other#x), ![](/api/sub/a.png), [out](https://e.org), `[no](x.md)`, [[api/sub/page#A part|to]]",
    ),
    page.body,
  )
  assert.ok(page.body.includes("> [!note] T\n> $y$, [@a; @b], @a"), page.body)
  assert.ok(page.body.includes("```julia @example one\n1 + 1\n```"))
  assert.ok(page.body.includes("```julia @example one\nz = 1 # hide\n```"))
  assert.equal(page.frontmatter.bibliography, "all")
  assert.deepEqual(warnings, ["api/sub/page.md: @eval is Documenter's alone and left out"])
  // `[[page]]` is the note
  assert.deepEqual(vault.index.get("page"), ["page"])
})

test("a tutorial as Literate writes it: code with four ticks is left alone", () => {
  const code = "````julia\nf[1](x) # ``y`` [a](b.md)\n````\n\n````\n[2](z)\n````\n"
  const { note } = build({
    "t/one.md": `# [One](@id one)\n\n\`\`x\`\`\n\n${code}![](one-3.png)\n`,
  })
  assert.equal(note("t/one").body, `\n\n$x$\n\n${code}![](/t/one-3.png)\n`)
})

test("other notes are left alone", () => {
  const body = "# T\n\n``x``, [a](b.md)\n\n```@example\n1\n```\n"
  assert.equal(build({ "a/n.md": body }).note("a/n").body, body)
})

test("the first sentence", () => {
  assert.equal(
    firstSentence("A `a. b` of $x. y$ (cf. z. w), i.e. it: so.\nMore. x"),
    "A `a. b` of $x. y$ (cf. z. w), i.e. it: so",
  )
  assert.equal(firstSentence("No end\n- list"), "No end")
  assert.equal(firstSentence("```\ncode\n```"), "")
})
