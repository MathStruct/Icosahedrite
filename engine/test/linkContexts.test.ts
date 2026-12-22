import assert from "node:assert/strict"
import { test } from "node:test"
import { renderMarkdown, type RenderContext } from "../src/lib/markdown"
import { slugIndex } from "../src/lib/path"

const index = slugIndex(["Note", "T", "U", "a/index"])
const contexts = async (body: string, more: Partial<RenderContext> = {}) =>
  (await renderMarkdown("Note", body, { index, base: "/S", ...more })).linkContexts
const contextOf = async (body: string, more?: Partial<RenderContext>) =>
  (await contexts(body, more)).T

test("the sentence with the link, the link marked, other formatting but code left out", async () => {
  assert.equal(
    await contextOf(
      "One before. This *uses* `f<x>` from [the **big**\ntheorem](T) and [[a/index|more]]. One after.",
    ),
    "This uses <code>f&lt;x&gt;</code> from <b>the big theorem</b> and more.",
  )
  assert.equal(
    await contextOf("First. As shown, cf. [[T]] and Def. 3 of the book. Last."),
    "As shown, cf. <b>T</b> and Def. 3 of the book.",
  )
})

test("links are named by page, with or without an anchor", async () => {
  const found = await contexts("The first part of [[a/index#x|A]] is short.")
  assert.deepEqual(Object.keys(found), ["a/index"])
})

test("a link that stands alone or in a list of links has none; the first telling one is taken", async () => {
  assert.equal(
    await contextOf("Related: [[T]], [[U]], [[a/index]].\n\n- [[T]]\n\n![[T]]"),
    undefined,
  )
  assert.equal(
    await contextOf(
      "> Related: [[T]], [[U]].\n\n- [[T]]\n- this one follows from [[T]]\n  - below",
    ),
    "this one follows from <b>T</b>",
  )
})

test("a table cell with only the link is read with its row", async () => {
  assert.equal(
    await contextOf("| a | b | c |\n|---|---|---|\n| [[T]] | | what it is about |"),
    "<b>T</b> · what it is about",
  )
  assert.equal(
    await contextOf("| a | b |\n|---|---|\n| X | proved long ago in [[T]] |"),
    "proved long ago in <b>T</b>",
  )
})

test("a long sentence is cut at words around the link", async () => {
  const text = (await contextOf(`${"left ".repeat(60)}[[T]] ${"right ".repeat(60)}`))!
  assert.match(text, /^… left .* left <b>T<\/b> right .* right …$/)
  const { length } = text.replace(/<.*?>/g, "")
  assert.ok(length > 150 && length < 210, String(length))
  const late = (await contextOf(`${"left ".repeat(60)}[[T]]`))!
  assert.match(late, /^… left .* left <b>T<\/b>$/)
  assert.ok(late.length > 150)
})

test("formulas are MathML, without a stylesheet; Typst's and unreadable ones their source", async () => {
  const math = (await contextOf("Every $x \\in A$ is mapped by [[T]]."))!
  assert.match(math, /^Every <math><mrow><mi>x<\/mi>.*<\/math> is mapped by <b>T<\/b>\.$/)
  assert.doesNotMatch(math, /annotation|class/)
  const letters = await contextOf(
    "In $\\mathcal{CB}$, $\\mathbb{R}$ and $\\mathbf{Set}$, see [[T]] there.",
  )
  assert.match(letters!, /<mi>𝒞<\/mi><mi>ℬ<.*>ℝ<.*<mi mathvariant="bold">S</)
  const typst = { math: ["typst", "katex"] as const }
  assert.equal(
    await contextOf("The map $arrow(x)$ is given by [[T]].", { math: [...typst.math] }),
    "The map <code>arrow(x)</code> is given by <b>T</b>.",
  )
  assert.equal(
    await contextOf("The map $\\mine<x$ is given by [[T]]."),
    "The map <code>\\mine&lt;x</code> is given by <b>T</b>.",
  )
})
