import assert from "node:assert/strict"
import { test } from "node:test"
import { addCode, codeIndex, excerpt, linkCode, symbolOf } from "../src/lib/code"
import { docMarkdown } from "../src/lib/documenter"
import { slugIndex } from "../src/lib/path"
import { definitionsIn, juliaBlocks, maskJulia } from "../src/lib/sources"
import { buildTree, explorerTree } from "../src/lib/tree"
import { parseNote, type Vault } from "../src/lib/vault"

const main = `"""
The package.
"""
module Len

export lens
include("lens.jl")

module Inner
const K = 3
end

end
`
const lens = `# function not() end
"""
    lens(x; y = 1)

A \\\\\`\\\\\`lens\\\\\`\\\\\` of \`\`\\\\alpha\`\`, see [\`Pair\`](@ref) and [\`K\`](@ref).
"""
function lens(x; y = begin 1 end)
    a = [i for i in x if i > 0]
    s = "end \$(f("end")) function"
    return a[end], :end, x', 'e'
end

lens(x::Int) = x +
    1
Base.show(io, p::Pair) = nothing

"A pair"
struct Pair{A,B} <: Any
    a::A
    b::B
end

# region: setup
x = 1
# endregion
abstract type Shape end
@inline function area(s::Shape) where {T}
    if s == 1
    end
end
macro m(x) end
`
const files = new Map([
  ["src/Len.jl", main],
  ["src/lens.jl", lens],
  [
    "Len.lean",
    "namespace Len\n/-- Doc. -/\ntheorem comm (a : Nat) :\n    a = a := by\n  rfl\n\nend Len\ndef top := 1\n",
  ],
])
const place = { repo: "https://github.com/o/r/", commit: "abc", dir: "/r" }

test("Julia's definitions by module, with their docstrings and ends", () => {
  assert.ok(juliaBlocks(maskJulia(lens).code).balanced)
  const brief = definitionsIn(files).map((d) => `${d.name} ${d.kind} ${d.line}-${d.end}`)
  assert.deepEqual(brief, [
    "Len.lens function 7-11",
    "Len.lens function 13-14",
    "Base.show function 15-15",
    "Len.Pair struct 18-21",
    "Len.Shape abstract type 26-26",
    "Len.area function 27-30",
    "Len.@m macro 31-31",
    "Len module 4-13",
    "Len.Inner.K const 10-10",
    "Len.comm theorem 3-5",
    "top def 8-8",
  ])
  const [first] = definitionsIn(files)
  assert.equal(first.signature, "function lens(x; y = begin 1 end)")
  assert.match(first.doc, /^ {4}lens\(x; y = 1\)\n\nA /)
  assert.match(first.doc, /``\\alpha``/)
})

test("names of code become links; notes, fences and formulas stay as they are", () => {
  const code = codeIndex(files, place)
  const warnings: string[] = []
  const text = (body: string) =>
    linkCode(body, code, {
      hrefOf: (name) => `/code/${name}`,
      isNote: (name) => name === "Len.lens.note",
      warn: (m) => warnings.push(m),
    })
  assert.equal(
    text("[`lens`](@ref), [the pair](@ref Len.Pair)"),
    "[`lens`](/code/Len.lens), [the pair](/code/Len.Pair)",
  )
  assert.equal(
    text("[[Len.lens]] [[src/lens|l]]"),
    "[`Len.lens`](/code/Len.lens) [l](/code/Len.lens)",
  )
  const same =
    "[[lens]] `K2` `x` `other.lens` `show` `a.lens(x)` `lens + 1` [`Len.lens`](x)\n\n```\n`Len.lens`\n```\n\n# `Len.lens`"
  assert.equal(text(same), same)
  assert.equal(
    text("`src/lens.jl:7-9` and `Len.lens`"),
    "[`src/lens.jl:7-9`](https://github.com/o/r/blob/abc/src/lens.jl#L7-L9) and [`Len.lens`](/code/Len.lens)",
  )
  assert.equal(text("`a\nb` and [`lens`](@ref)"), "`a\nb` and [`lens`](/code/Len.lens)")
  assert.equal(text("[`gone`](@ref)"), "`gone`")
  assert.deepEqual(warnings, ["@ref: there is no gone in the site's code"])
  assert.equal(symbolOf("K", code, "Len.Inner.x"), "Len.Inner.K")
})

test("a name alone leads to the one symbol it means, or to a list of those it may", () => {
  const module = (name: string, body: string) => `module ${name}\n${body}\nend\n`
  const code = codeIndex(
    new Map([
      [
        "Core.jl",
        module("Core", '"What it is."\nfunction energy end\nstruct Dense end\n_chol(x) = 1\nT = 2'),
      ],
      [
        "Net.jl",
        module(
          "Net",
          `using Core: Core as C
import CommonSolve: init,
    step!
import Core: Dense
const D = Core
"Another."
C.energy(x::Bool) = 1
energy(x) = 2
C._chol(x::Int) = 3
D._chol(x::Bool) = 4
const energy2 = C.energy
const _chol = Core._chol
"Goes on."
step!(x) = 1
init(x) = 1
Base.size(x::Int) = 1
macro net(x) end`,
        ),
      ],
      [
        "lean/A.lean",
        "theorem unique_answer : True := trivial\ndef map := 1\nnamespace B\ndef energy := 1\nend B\n",
      ],
    ]),
    place,
  )
  assert.deepEqual(
    [...code.symbols].map(([name, all]) => `${name} ${all.length}`),
    [
      ...["Core.energy 2", "Core.Dense 1", "Core._chol 3", "Net.energy 1", "Net.energy2 1"],
      ...["CommonSolve.step! 1", "CommonSolve.init 1", "Base.size 1", "Net.@net 1"],
      "unique_answer 1",
      "map 1",
      "B.energy 1",
    ],
  )
  const lists: Record<string, string[]> = {}
  const text = (body: string, from?: string) =>
    linkCode(body, code, {
      hrefOf: (name) => `/${name}`,
      listOf: (name, meanings) => {
        lists[name] = meanings
        return meanings.length ? `/list/${name}` : undefined
      },
      plain: new Set(["energy2"]),
      isNote: () => false,
      warn: assert.fail,
      from,
    })
  assert.equal(
    text("`Dense` `Dense(1, f(2))` `@net` `step!` `unique_answer` `_chol`"),
    "[`Dense`](/Core.Dense) [`Dense(1, f(2))`](/Core.Dense) [`@net`](/Net.@net) " +
      "[`step!`](/CommonSolve.step!) [`unique_answer`](/unique_answer) [`_chol`](/Core._chol)",
  )
  // Julia's own function, another package's without a word on it here, and one left plain
  const same = "`size` `init` `energy2` `gone` `T` [`Dense`](x) `Dense(1) + 2`"
  assert.equal(text(same), same)
  assert.equal(text("`energy`"), "[`energy`](/list/energy)")
  assert.deepEqual(lists.energy, ["Core.energy", "Net.energy"])
  // a plain word is Lean's if the text names the file with it
  assert.equal(text("`map`"), "`map`")
  const file = "[`A.lean`](https://github.com/o/r/blob/abc/lean/A.lean)"
  assert.equal(
    text("`map`, `energy` in `A.lean`\n\n`map` `energy`"),
    `[\`map\`](/map), [\`energy\`](/B.energy) in ${file}\n\n\`map\` [\`energy\`](/list/energy)`,
  )
  assert.equal(text("`energy`", "Net"), "[`energy`](/Net.energy)")

  const slugs = ["A", "lib/Net.jl/B"]
  const notes = slugs.map((slug) => parseNote(`${slug}.md`, "`energy`"))
  const vault: Vault = {
    ...{ dir: "/v", notes, cards: [], problems: [], slugs, collisions: [] },
    index: slugIndex(slugs),
  }
  addCode(vault, code, "en", assert.fail)
  assert.deepEqual(
    vault.notes.map(({ slug }) => slug),
    [...slugs, "code/Core/energy", "code/Net/energy", "code/energy"],
  )
  assert.equal(vault.notes[4].file, "../r/Core.jl")
  // its own definition goes before a method that another module adds
  assert.match(
    vault.notes[2].body,
    /^function · defined in \[`Core\.jl:3`\][\s\S]*What it is\.\n\nAnother\./,
  )
  // only mentioned, so not in the graph
  assert.deepEqual(
    vault.notes.map(({ frontmatter }) => frontmatter.mentioned),
    [undefined, undefined, true, true, true],
  )
  // the explorer leads to the code, and does not list it on every page
  const tree = buildTree(
    vault.notes.map(({ slug: id, title, file }) => ({ id, data: { title, file } })),
  )
  assert.deepEqual(explorerTree(tree.root), [
    ["lib", "lib", [["Net.jl", "Net.jl", [["B", "B"]]]]],
    ["A", "A"],
    ["code", "code/"],
  ])
  assert.equal(vault.notes[1].body, "[`energy`](/code/Net/energy)")
  assert.match(vault.notes[4].body, /^- \[`Core\.energy`\]\(\/code\/Core\/energy\): function, /)
})

test("code is shown by symbol and region; of lines, the build says when they changed", () => {
  const code = codeIndex(files, place)
  const of = (target: string) => excerpt(code, target)
  const text = (target: string) => {
    const found = of(target)
    return typeof found === "string"
      ? found
      : `${found.line}-${found.end} ${found.text.split("\n")[0]}`
  }
  assert.equal(text("src/lens.jl#Pair"), "18-21 struct Pair{A,B} <: Any")
  assert.equal(text("src/lens.jl#setup"), "24-24 x = 1")
  assert.equal(text("src/lens.jl#none"), "src/lens.jl has no symbol or region none")
  const lines = of("src/lens.jl#L18-L19")
  assert.ok(typeof lines === "object" && lines.problem)
  const hash = lines.problem.match(/@(\w+)/)![1]
  const kept = of(`src/lens.jl#L18-L19@${hash}`)
  assert.ok(typeof kept === "object" && !kept.problem)
  const drifted = of(`src/lens.jl#L19-L20@${hash}`)
  assert.match(typeof drifted === "object" ? drifted.problem! : "", /not those they were/)

  const names = { hrefOf: () => undefined, isNote: () => false, warn: () => {} }
  const shown = linkCode("> ```@file src/lens.jl#setup\n> ```", code, names)
  assert.equal(
    shown,
    "> ```julia\n> x = 1\n> ```\n>\n> [`src/lens.jl:24`](https://github.com/o/r/blob/abc/src/lens.jl#L24)",
  )
})

test("Documenter's formulas and admonitions", () => {
  const doc =
    'A ``x^2``.\n\n```math\ny\n```\n\n# Title\n\n!!! note "T"\n    One.\n\n    Two.\nafter'
  assert.equal(
    docMarkdown(doc),
    "A $x^2$.\n\n$$\ny\n$$\n\n### Title\n\n> [!note] T\n> One.\n> \n> Two.\nafter",
  )
})

test("a symbol that is named gets a page, others none", () => {
  const notes = [
    parseNote("A.md", "---\nedges:\n  - { to: '[[Len.Pair]]', type: implements }\n---\n`Len.lens`"),
  ]
  const slugs = ["A"]
  const vault: Vault = {
    ...{ dir: "/v", notes, cards: [], problems: [], slugs, collisions: [] },
    index: slugIndex(slugs),
  }
  addCode(vault, codeIndex(files, place), "en", assert.fail)
  assert.deepEqual(
    vault.notes.map(({ slug, file }) => [slug, file]),
    [
      ["A", "A.md"],
      ["code/Len/Pair", "../r/src/lens.jl"],
      ["code/Len/lens", "../r/src/lens.jl"],
    ],
  )
  assert.deepEqual(vault.notes[0].frontmatter.edges, [
    { to: "[[code/Len/Pair]]", type: "implements" },
  ])
  const page = vault.notes[2].body
  assert.match(page, /^function · defined in \[`src\/lens\.jl:7`\]\(https:.*#L7-L11\)/)
  assert.match(page, /see \[`Pair`\]\(\/code\/Len\/Pair\) and \[`K`\]\(https:/)
  assert.match(page, /- `lens\(x::Int\)` \[`src\/lens\.jl:13`\]/)
})
