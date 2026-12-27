import assert from "node:assert/strict"
import { test } from "node:test"
import { renderMarkdown, toHtmlString, type RenderedNote } from "../src/lib/markdown"
import { renderPage } from "../src/lib/pages"
import { slugIndex } from "../src/lib/path"
import { linkIndex } from "../src/lib/siteIndex"

/** a page of a site: its HTML, its ids, and where its links lead */
async function site(bodies: Record<string, string>) {
  const index = slugIndex(Object.keys(bodies))
  const notes = new Map<string, RenderedNote>()
  for (const [slug, body] of Object.entries(bodies))
    notes.set(slug, await renderMarkdown(slug, body, { index, base: "/S" }))
  const inputs = [...notes].map(([slug, n]) => ({ ...n, slug, file: slug, aliases: [] }))
  const files = new Set(Object.keys(bodies).map((slug) => `${slug}.html`))
  const warnings: string[] = []
  const ctx = {
    index: { ...linkIndex(inputs, new Map(), "/S"), files },
    notes,
    base: "/S",
    addedPaths: [],
    locale: "en",
    notFoundText: "",
    warn: (message: string) => void warnings.push(message),
  }
  return (slug: string) => {
    const html = toHtmlString(renderPage(slug, ctx).tree)
    const ids = [...html.matchAll(/ id="([^"]*)"/g)].map((m) => m[1])
    // the anchors of the headings apart
    const hrefs = [...html.replace(/<a role[^>]*>/g, "").matchAll(/<a href="([^"]*)"/g)]
    return { html, ids, hrefs: hrefs.map((m) => m[1]), warnings }
  }
}

/** every id once, and every link to a place on the page has one */
function sound({ ids, hrefs, html }: { ids: string[]; hrefs: string[]; html: string }) {
  assert.deepEqual(ids, [...new Set(ids)])
  for (const href of [...hrefs, ...[...html.matchAll(/href="(#[^"]*)"/g)].map((m) => m[1])])
    if (href.startsWith("#")) assert.ok(ids.includes(href.slice(1)), href)
}

const N =
  "## One\n\nFirst.[^a]\n\n## Two\n\nSecond.[^b] Again.[^a] [[#One]] [[#Two]]\n\n" +
  "Block.[^a] ^here\n\n[^a]: Note a.\n[^b]: Note b, see[^c].\n[^c]: Note c.\n"

test("an embedded section has its own footnotes, under their numbers", async () => {
  const page = (await site({ N, A: "Own.[^a]\n\n![[N#Two]]\n\n[^a]: Own note." }))("A")
  sound(page)
  assert.match(page.html, /Own note\./)
  // Two is the last section: the footnotes are not part of it
  assert.equal(page.html.match(/Note a\./g)?.length, 1)
  assert.match(page.html, /<li id="user-content-fn-b" value="2">/)
  // `b` refers to it
  assert.match(page.html, /<li id="user-content-fn-c" value="3">/)
  assert.match(page.html, /<li id="user-content-fn-a-2" value="1">/)
  // back to the reference in this section, not to the one in another
  assert.equal(page.html.match(/Back to reference 1-2/g)?.length, 1)
  assert.equal(page.html.match(/Back to reference 1"/g)?.length, 1, "the page's own")
  // the section's link to another one goes to its page
  assert.ok(page.hrefs.includes("/S/N#one") && page.hrefs.includes("#two"))
})

test("a section or block without footnotes brings none", async () => {
  const page = (await site({ N: "## One\n\nx ^b\n\n## Two\n\ny[^1]\n\n[^1]: z", A: "![[N#One]]\n\n![[N#^b]]" }))("A") // prettier-ignore
  sound(page)
  assert.doesNotMatch(page.html, /footnotes/)
})

test("a note may be embedded several times, and in its own way to itself", async () => {
  const page = await site({
    N,
    A: "## One\n\n![[N]]\n\n![[N]]\n\n![[N#^here]]\n\n[[#One]]",
    B: "![[C]]",
    C: "![[B]]",
    D: "## Part\n\nText.\n\n## Other\n\n![[#Part]]",
  })
  const a = page("A")
  sound(a)
  assert.deepEqual(a.warnings, [])
  // the page's own heading keeps its id
  assert.deepEqual(a.ids.filter((id) => /^one/.test(id)), ["one", "one-2", "one-3"]) // prettier-ignore
  assert.equal(a.hrefs.at(-1), "#one")
  assert.equal(a.html.match(/Block\./g)?.length, 3)
  sound(page("D"))
  assert.equal(page("D").html.match(/Text\./g)?.length, 2)
  assert.deepEqual(a.warnings, [])
  assert.match(page("B").html, /Circular transclusion detected: B/)
  assert.deepEqual(a.warnings, ["skipping a circular embed: B -> B"])
})

test("a block and a heading of one name are two places", async () => {
  const page = await site({
    N: "## Same\n\nThe block. ^same\n\n[[#Same]] [[#^same]]\n\n> [!proof] Fold\n> in it\n\n^fold\n\n## Fold",
    A: "[[N#Same]] [[N#^same]] [[N#^fold]] ![[N#^same]]",
  })
  sound(page("N"))
  assert.deepEqual(page("N").hrefs, ["#same", "#same-block"])
  const { hrefs, html } = page("A")
  assert.deepEqual(hrefs.slice(0, 3), ["/S/N#same", "/S/N#same-block", "/S/N#fold-block"])
  assert.match(html, /The block\./)
})
