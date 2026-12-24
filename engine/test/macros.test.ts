import assert from "node:assert/strict"
import test from "node:test"
import { renderMarkdown, slugIndex } from "../src/lib/markdown"
import { expandMacros, katexMacros, parseMacros } from "../src/lib/transformers/macros"

const source = String.raw`
% the notation of this vault
\newcommand{\Cat}{\mathcal{C}}      % [[Category|a category]]
\renewcommand\Hom[2]{\Cat(#1, #2)}  % the morphisms, see [[Hom Functor]] and more
\DeclareMathOperator*{\colim}{colim} % [[Colimit]]
\newcommand{\iso}{\cong}            % [[Isomorphism]]
\newcommand{\bigsum}{\sum}          % [[Colimit]]
\newcommand{\eps}{\varepsilon}      % small
\newcommand{\half}{\frac{1}
  {2}}
\newcommand{\open}{\left(}          % [[Category]]
\def\old{x}
`
const { macros, problems } = parseMacros(source)
const index = slugIndex(["index", "Category", "a/Hom-Functor", "Colimit", "Isomorphism"])
const render = (body: string, frontmatter = {}, slug = "Note") =>
  renderMarkdown(slug, body, { index, base: "/S", macros: { tex: macros, typst: "" } }, frontmatter)

test("macros.tex is read, with the comments behind", () => {
  assert.deepEqual(
    macros.map(({ name, args }) => name + args),
    ["\\Cat0", "\\Hom2", "\\colim0", "\\iso0", "\\bigsum0", "\\eps0", "\\half0", "\\open0"],
  )
  assert.deepEqual(problems, ["\\def\\old{x}"])
  assert.deepEqual(macros[1].about, {
    ...{ before: "the morphisms, see ", target: "Hom Functor" },
    ...{ text: "Hom Functor", after: " and more" },
  })
  assert.deepEqual(macros[5].about, { before: "small" })
  assert.equal(macros[6].about, undefined)
  assert.equal(macros[2].operator, "*")
})

test("a macro is marked where that changes nothing of its setting", () => {
  const marked = katexMacros(macros, true)
  assert.equal(marked["\\Cat"], "\\htmlData{define=0}{\\mathcal{C}}")
  assert.equal(marked["\\colim"], "\\operatorname*{\\htmlData{define=2}{colim}}")
  assert.equal(marked["\\iso"], "\\mathrel{\\htmlData{define=3}{\\cong}}")
  for (const name of ["\\bigsum", "\\eps", "\\open"])
    assert.equal(marked[name], katexMacros(macros)[name])
})

test("a symbol leads to its definition, once and not from there", async () => {
  const { html, messages, links } = await render("$\\Hom{a}{b} \\iso \\colim_i x$")
  assert.deepEqual(messages, [])
  const hrefs = [...html.matchAll(/<a[^>]*href="([^"]+)"/g)].map(([, href]) => href)
  assert.deepEqual(hrefs, ["/S/a/Hom-Functor", "/S/Isomorphism", "/S/Colimit"])
  assert.doesNotMatch(html, /data-define/)
  assert.match(html, /tabindex="-1"/)
  // the graph has no line for each symbol
  assert.deepEqual(links, [])
  const own = await render("$\\Cat$", {}, "Category")
  assert.doesNotMatch(own.html, /<a /)
  const inLink = await render("[[Colimit|$\\Cat$]]")
  assert.equal(inLink.html.match(/<a /g)?.length, 1)
})

test("a note lists the notation it uses, or all", async () => {
  const used = await render("$\\Cat$ and $\\eps$, $\\half$", { notation: true })
  const [, list] = used.html.split('<section class="notation">')
  assert.match(list, /<h2 id="notation">Notation<\/h2>/)
  assert.equal(list.match(/<li>/g)?.length, 2)
  assert.match(list, /: <a href="\/S\/Category" class="internal alias">a category<\/a>/)
  assert.match(list, /: small<\/li>/)
  const all = await render("", { notation: "all" })
  assert.equal(all.html.match(/<li>/g)?.length, 7)
  // half a pair of brackets is no formula
  assert.match(all.messages.at(-1)!, /could not render/)
})

test("macros in the words around a link, and for Typst and MathJax", async () => {
  const { linkContexts } = await render(
    "Every category $\\Cat$ has [[Colimit|colimits]] of a kind.",
  )
  assert.match(linkContexts["Colimit"], /<math>/)
  const typst = await renderMarkdown("n", "$cat$ and $ cat -> cat $", {
    ...{ index, base: "", math: ["typst"] },
    macros: {
      tex: [],
      typst: "#let cat = $cal(C)$ // [[Category]]\n#let hom(a, b) = $cat(#a, #b)$",
    },
  })
  assert.equal(typst.html.match(/<svg/g)?.length, 2)
  assert.doesNotMatch(typst.html, /math-error/)
  const mathjax = await renderMarkdown("n", "$\\Hom{a}{b}$", {
    ...{ index, base: "", math: ["mathjax"] },
    macros: { tex: macros, typst: "" },
  })
  assert.doesNotMatch(mathjax.html, /<g data-mml-node="merror"/)
})

test("a formula has its source, without the vault's macros and marks of gaps", async () => {
  const { html } = await render("$\\Hom{a}\\Cat \\iso x$ and\n\n$$\n\\cloze{\\half}\n$$")
  const sources = [...html.matchAll(/class="(katex[^"]*)" data-tex="([^"]*)"/g)]
  assert.deepEqual(
    sources.map((m) => m.slice(1)),
    [
      ["katex", "\\mathcal{C}(a, \\mathcal{C}) \\cong x"],
      ["katex-display", "{\\frac{1}{2}}"],
    ],
  )
  assert.doesNotMatch(html, /<span><span class="katex/)
  const expanded = (source: string) => expandMacros(source, macros)
  assert.equal(
    expanded("x_\\Cat + \\Cat^2 \\eps y"),
    "x_{\\mathcal{C}} + {\\mathcal{C}}^2 \\varepsilon y",
  )
  assert.equal(expanded("\\colim_i \\iso"), "\\operatorname*{colim}_i \\cong")
  assert.equal(expanded("\\Category \\\\Cat"), "\\Category \\\\Cat")
})
