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
  assert.doesNotMatch(html, /\^|callout|data-(?!tex)/)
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
    /y <a href="#thm-X"[^>]*>Theorem 2 \(On <span class="katex"[^>]*>.*<\/span> and B\)<\/a>/,
  )
  const { html, features } = page("B")
  const [first, second, mine] = linksIn(html)
  assert.match(
    first,
    /^\/S\/A#thm-X Theorem 2 \(On <span class="katex"[^>]*>.*and B\) in <em>A<\/em>$/,
  )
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
  assert.deepEqual(page("B").missing, ["A#^gone", "B#^c", "A#heading"])
  assert.match(page("B").html, /<a href="#b"[^>]*>\^b<\/a>/)
})

test("proofs, hints and solutions fold; only a proof is open unless told otherwise", async () => {
  const { page } = await site({
    N: "> [!proof]\n> By $x$.\n\n> [!proof]- of (1)\n> a\n\n> [!hint]\n> b\n\n> [!solution]+ 3.3\n> c",
  })
  const { html, features } = page("N")
  assert.match(
    html,
    /^<details class="fold" open><summary><strong>Proof<\/strong><\/summary><div>\s*<p>By .*<\/p>\s*<\/div><\/details>/s,
  )
  assert.deepEqual(
    [...html.matchAll(/<details class="fold"( open)?><summary><strong>(.*?)<\/strong>/g)].map(
      ([, open, label]) => label + (open ?? ""),
    ),
    ["Proof open", "Proof of (1)", "Hint", "Solution 3.3 open"],
  )
  assert.doesNotMatch(html, /callout|data-(?!tex)/)
  assert.deepEqual(features, ["katex", "theorems"])
})

test("exercises have a count of their own, and hold their hints and solutions", async () => {
  const { page } = await site({
    N: "> [!theorem] T\n> t\n\n> [!exercise] Cups\n> Count $x$.\n>\n> > [!hint]\n> > Use $y$.\n>\n> > [!solution]\n> > Five.\n> >\n> > ^sol\n\n^ex\n\n> [!exercise]\n> z",
    B: "[[N#^ex]], [[N#^sol]], ![[N#^sol]]",
  })
  const { html } = page("N")
  assert.deepEqual(labels(html), [
    "Theorem (T).",
    "Exercise 1 (Cups).",
    "Hint",
    "Solution",
    "Exercise 2.",
  ])
  assert.match(html, /<div class="theorem" id="ex">.*Use .*Five\..*<\/details>\s*<\/div>/s)
  const b = page("B").html
  assert.deepEqual(linksIn(b).slice(0, 2), [
    "/S/N#ex Exercise 1 (Cups) in <em>N</em>",
    "/S/N#sol Solution in <em>N</em>",
  ])
  assert.match(b, /<details class="fold"><summary>.*Five/s)
})

test("a fold's id is on its text, which a browser opens it for", async () => {
  const { page } = await site({
    A: "> [!solution] of $x$\n> a\n\n^s\n\n> [!proof]\n> b ^p",
    B: "de:[[A#^s]] and [[A#^p]]",
  })
  assert.match(page("A").html, /<\/summary><div id="s">.*<\/summary><div id="p">\s*<p>b ?<\/p>/s)
  const [solution, proof] = linksIn(page("B").html)
  assert.match(solution, /^\/S\/A#s Lösung of <span class="katex"[^>]*>.* in <em>A<\/em>$/)
  assert.equal(proof, "/S/A#p Beweis in <em>A</em>")
})

test("an id on a line of its own in the quote is the theorem's; an image is no empty line", async () => {
  const { page, notes } = await site({
    A: "> [!lemma]\n> x\n>\n> - a\n>\n> ^l\n\n> [!proof]\n> y\n>\n> ![](z.svg)",
  })
  assert.match(page("A").html, /^<div class="theorem" id="l">[^^]*<\/ul>\s*<\/div>/)
  assert.match(page("A").html, /<img [^>]*z\.svg/)
  assert.deepEqual(notes.get("A")!.messages, [])
})

test("a flashcard with a title folds under it; its hint is outside the back", async () => {
  const { page, notes } = await site({
    A: "> [!flashcard] 3 laws of $x$?\n> Back.\n\n^c\n\n> [!flashcard]+ Front\n> Back.\n>\n> > [!hint]\n> > Think.\n\n^d",
    B: "[[A#^c]] [[A#^d]] ![[A#^d]]",
  })
  const { html, features } = page("A")
  assert.match(
    html,
    /^<details class="fold"><summary><strong>3 laws of <span class="katex"[^>]*>.*\?<\/strong><\/summary><div id="c">\s*<p>Back\.<\/p>\s*<\/div><\/details>/s,
  )
  const withHint =
    /<div class="flashcard"><details class="fold" open><summary><strong>Front<\/strong><\/summary><div id="d">\s*<p>Back\.<\/p>\s*<\/div><\/details><details class="fold"><summary><strong>Hint<\/strong>/
  assert.match(html, withHint)
  assert.deepEqual(features, ["katex", "theorems"])
  const b = page("B").html
  assert.match(b, withHint)
  const [front, second] = linksIn(b)
  assert.match(front, /^\/S\/A#c 3 laws of <span class="katex"[^>]*>.*\? in <em>A<\/em>$/)
  assert.equal(second, "/S/A#d Front in <em>A</em>")
  assert.deepEqual(notes.get("A")!.messages, [])
})

test("a flashcard with gaps is shown in full", async () => {
  const { page, notes } = await site({
    A: "> [!flashcard]\n> Left adjoints preserve ==colimits==.\n\n^c\n\n> [!flashcard]\n> $a = \\cloze{b}$",
    B: "[[A#^c]]",
  })
  const { html } = page("A")
  assert.match(
    html,
    /^<div class="theorem" id="c">\s*<p>Left adjoints preserve <span class="text-highlight">colimits<\/span>\.<\/p>\s*<\/div>/,
  )
  assert.doesNotMatch(html, /cloze|error|<strong>/)
  assert.deepEqual(linksIn(page("B").html), ["/S/A#c Flashcard in <em>A</em>"])
  assert.deepEqual(notes.get("A")!.messages, [])
})

test("a flashcard with nothing to ask is reported", async () => {
  const { notes } = await site({ A: "> [!flashcard]\n> Text.\n\n> [!flashcard] Front" })
  assert.deepEqual(notes.get("A")!.messages, [
    "a flashcard has neither a title nor a gap",
    "a flashcard has no back",
  ])
})
