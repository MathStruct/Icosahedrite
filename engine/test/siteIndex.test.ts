import assert from "node:assert/strict"
import { test } from "node:test"
import { renderMarkdown, toHtmlString, type RenderedNote } from "../src/lib/markdown"
import { renderPage } from "../src/lib/pages"
import { slugIndex } from "../src/lib/path"
import { linkIndex } from "../src/lib/siteIndex"

const note = (slug: string, links: string[] = [], more = {}) => ({
  slug,
  file: `${slug}.md`,
  aliases: [],
  title: slug,
  tags: [],
  links,
  ...more,
})

test("links are named by page, through redirects, each once; files and missing pages too", () => {
  const { links } = linkIndex(
    [note("A", ["/S/Old", "/S/B", "/S/f/", "/S/", "/S/pic.png", "/S/Gone"]), note("B")],
    new Map([["Old", "B"]]),
    "/S",
  )
  assert.deepEqual(links.get("A"), ["B", "f/index", "index", "pic.png", "Gone"])
  assert.deepEqual(links.get("B"), [])
})

test("backlinks are the notes linking to a page, by title, without translations", () => {
  const { backlinks } = linkIndex(
    [
      note("x", ["/S/T", "/S/f/"], { title: "Note 10" }),
      note("y", ["/S/T", "/S/Old"], { title: "Note 9" }),
      note("x-zh", ["/S/T"], { translation: { lang: "zh", original: "x" } }),
      note("T"),
    ],
    new Map([["Old", "T"]]),
    "/S",
  )
  assert.deepEqual(backlinks.get("T"), [{ from: "y" }, { from: "x" }])
  assert.deepEqual(backlinks.get("f/index"), [{ from: "x" }])
  assert.equal(backlinks.get("x"), undefined)
})

test("a backlink has the words around the link, through a redirect too", () => {
  const { backlinks } = linkIndex(
    [note("x", ["/S/Old"], { linkContexts: { Old: "as in <b>T</b>" } }), note("T")],
    new Map([["Old", "T"]]),
    "/S",
  )
  assert.deepEqual(backlinks.get("T"), [{ from: "x", context: "as in <b>T</b>" }])
})

async function pages(bodies: Record<string, string>, redirects: [string, string][]) {
  const index = slugIndex([...Object.keys(bodies), ...redirects.map(([from]) => from)])
  const notes = new Map<string, RenderedNote>()
  for (const [slug, body] of Object.entries(bodies))
    notes.set(slug, await renderMarkdown(slug, body, { index, base: "/S" }))
  const files = new Set([...index.values()].flat().map((slug) => `${slug}.html`))
  return (slug: string) => {
    const inputs = [...notes].map(([slug, n]) => ({ ...n, slug, file: slug, aliases: [] }))
    const page = renderPage(slug, {
      index: { ...linkIndex(inputs, new Map(redirects), "/S"), files },
      locale: "en",
      notes,
      base: "/S",
      addedPaths: [],
      notFoundText: "",
      warn: () => {},
    })
    return { ...page, html: toHtmlString(page.tree) }
  }
}

test("a link to an alias goes to the note itself and keeps its anchor", async () => {
  const page = await pages({ A: "[[Old#Part|x]] [[Old]] [[a/index|f]]", "a/index": "" }, [
    ["Old", "a/index"],
  ])
  assert.deepEqual(
    [...page("A").html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]),
    ["/S/a/#part", "/S/a/", "/S/a/"],
  )
})

test("a page has the features of what it embeds, by its alias and at any depth", async () => {
  const page = await pages(
    { A: "![[Old]]", B: "![[C]] [[Gone]]", C: "$x$\n\n```js\n1\n```", D: "plain ![[Gone]]" },
    [["Old", "B"]],
  )
  const { html, features, broken } = page("A")
  assert.match(html, /class="katex"/)
  assert.match(html, /<a href="\/S\/B" class="internal transclude-src">/)
  assert.deepEqual(features, ["code", "highlighting", "katex", "transclusion"])
  // the embedded note's broken links are its own to report, but marked here too
  assert.deepEqual(broken, [])
  assert.match(html, /<span class="broken-link"/)
  assert.deepEqual(page("B").broken, ["Gone"])
  assert.deepEqual(page("C").features, ["code", "highlighting", "katex"])
  assert.deepEqual(page("D").features, ["transclusion"])
})
