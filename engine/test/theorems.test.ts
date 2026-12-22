import assert from "node:assert/strict"
import { test } from "node:test"
import { renderMarkdown, toHtmlString, type RenderedNote } from "../src/lib/markdown"
import { renderPage } from "../src/lib/pages"
import { slugIndex } from "../src/lib/path"
import { linkIndex } from "../src/lib/siteIndex"

/** a small site: its pages, and the index */
async function site(bodies: Record<string, string>, redirects: [string, string][] = []) {
  const index = slugIndex([...Object.keys(bodies), ...redirects.map(([from]) => from)])
  const notes = new Map<string, RenderedNote>()
  for (const [slug, body] of Object.entries(bodies)) {
    const lang = body.startsWith("de:") ? { lang: "de" } : {}
    notes.set(
      slug,
      await renderMarkdown(slug, body.replace(/^de:/, ""), { index, base: "/S" }, lang),
    )
  }
  const inputs = [...notes].map(([slug, n]) => ({ ...n, slug, file: slug, aliases: [] }))
  const links = linkIndex(inputs, new Map(redirects), "/S")
  const files = new Set([...index.values()].flat().map((slug) => `${slug}.html`))
  const page = (slug: string) => {
    const result = renderPage(slug, {
      index: { ...links, files },
      notes,
      base: "/S",
      addedPaths: [],
      locale: "en",
      notFoundText: "",
      warn: () => {},
    })
    return { ...result, html: toHtmlString(result.tree) }
  }
  return { page, notes, links }
}
const labels = (html: string) => [...html.matchAll(/<strong>(.*?)<\/strong>/g)].map((m) => m[1])
const linksIn = (html: string) =>
  [...html.matchAll(/<a href="([^"]*)"[^>]*>(.*?)<\/a>/g)].map(
    ([, href, text]) => `${href} ${text}`,
  )

test("a theorem begins with its label and is one element with its id", async () => {
  const { page } = await site({
    N: "> [!theorem] Yoneda\n> For $x$.\n>\n> - a\n\n^thm-y\n\nafter\n\n> [!lemma]\n> Text. ^lem-1",
  })
  const { html, features } = page("N")
  assert.match(
    html,
    /^<div class="theorem" id="thm-y">\s*<p><strong>Theorem 1 \(Yoneda\)\.<\/strong> For /,
  )
  assert.match(
    html,
    /<div class="theorem" id="lem-1">\s*<p><strong>Lemma 2\.<\/strong> Text\. ?<\/p>\s*<\/div>/,
  )
  assert.doesNotMatch(html, /\^|callout|data-/)
  assert.deepEqual(features, ["katex", "theorems"])
})

test("one count for the counted kinds; written numbers stay and are not counted", async () => {
  const { page } = await site({
    N: [
      "[!lemma] A",
      "[!definition] Energy",
      "[!Proposition] 6.58 (Frobenius (weak) monoids)",
      "[!theorem] (5 lemma)",
      "[!corollary] 2a",
      "[!example]",
      "[!conjecture] (a) and (b)",
    ]
      .map((title) => `> ${title}\n> text`)
      .join("\n\n"),
    One: "> [!theorem] Only\n> text\n\n> [!theorem] 3\n> text",
  })
  assert.deepEqual(labels(page("N").html), [
    "Lemma 1 (A).",
    "Definition (Energy).",
    "Proposition 6.58 (Frobenius (weak) monoids).",
    "Theorem 2 (5 lemma).",
    "Corollary 2a.",
    "Example.",
    "Conjecture 3 ((a) and (b)).",
  ])
  assert.deepEqual(labels(page("One").html), ["Theorem (Only).", "Theorem 3."])
})

const two = "> [!lemma]\n> x\n\n> [!theorem] On $x$ and [[B]]\n> y [[#^thm-X]]\n\n^thm-X"

test("a link without a text of its own is named after the theorem, from anywhere", async () => {
  const { page } = await site(
    {
      A: two,
      B: "[[A#^thm-X]], [[Old#^thm-X]], [[A#^thm-X|mine]] and [[A#Part]]",
      C: "de:[[A#^thm-X]]",
    },
    [["Old", "A"]],
  )
  assert.match(
    page("A").html,
    /y <a href="#thm-X"[^>]*>Theorem 2 \(On <span class="katex">.*<\/span> and B\)<\/a>/,
  )
  const { html, features } = page("B")
  const [first, second, mine] = linksIn(html)
  assert.match(first, /^\/S\/A#thm-X Theorem 2 \(On <span class="katex">.*and B\) in <em>A<\/em>$/)
  assert.equal(second, first)
  assert.equal(mine, "/S/A#thm-X mine")
  // the formula in the name needs its stylesheet here
  assert.deepEqual(features, ["katex"])
  assert.match(page("C").html, /Satz 2 \(On /)
})

test("a link in a table is named after its theorem too", async () => {
  const { page } = await site({
    A: "> [!lemma] Zorn\n> x\n\n^lem-z",
    B: "| a | b |\n|---|---|\n| [[A#^lem-z]] | [[A#^lem-z\\|mine]] |\n",
  })
  assert.deepEqual(linksIn(page("B").html), [
    "/S/A#lem-z Lemma (Zorn) in <em>A</em>",
    "/S/A#lem-z mine",
  ])
})

test("an embedded theorem keeps its number, and the links in it their names", async () => {
  const { page } = await site({ A: two, B: "> [!theorem] Mine\n> z\n\n![[A#^thm-X]]" })
  const { html, features } = page("B")
  assert.match(html, /<strong>Theorem \(Mine\)\./)
  assert.match(html, /<strong>Theorem 2 \(On .*y <a [^>]*>Theorem 2 \(On /s)
  assert.ok(features.includes("theorems"))
})

test("text, descriptions and backlinks have the name, not the id", async () => {
  const { page, links } = await site({
    A: two,
    B: "This follows at once from [[A#^thm-X]], as shown.",
  })
  assert.match(page("B").text, /from Theorem 2 \(On x and B\), as shown/)
  assert.doesNotMatch(page("B").description, /\^/)
  const [{ context }] = links.backlinks.get("A")!
  assert.match(
    context!,
    /^This follows at once from <b>Theorem 2 \(On <math>.*<\/math> and B\)<\/b>, as shown\.$/,
  )
})

test("ids used twice and links to ids that are not there are reported", async () => {
  const { page, notes } = await site({
    A: "> [!theorem]\n> x\n\n^t\n\ntext ^t\n\n> [!theorem]\n> x ^t",
    B: "one ^b\n\n[[A#^t]] [[A#^gone|x]] [[#^b]] [[#^c]] [[A#Heading]]",
  })
  assert.deepEqual(notes.get("A")!.messages, Array(2).fill("the id ^t is used twice"))
  assert.deepEqual(page("B").missing, ["A#^gone", "B#^c"])
  assert.match(page("B").html, /<a href="#b"[^>]*>\^b<\/a>/)
})
