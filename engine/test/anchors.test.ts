import assert from "node:assert/strict"
import { test } from "node:test"
import { renderMarkdown, toHtmlString, type RenderedNote } from "../src/lib/markdown"
import { renderPage } from "../src/lib/pages"
import { slugIndex } from "../src/lib/path"
import { linkIndex } from "../src/lib/siteIndex"

async function site(bodies: Record<string, string>, redirects: [string, string][] = []) {
  const index = slugIndex([...Object.keys(bodies), ...redirects.map(([from]) => from)])
  const notes = new Map<string, RenderedNote>()
  for (const [slug, body] of Object.entries(bodies))
    notes.set(slug, await renderMarkdown(slug, body, { index, base: "/S" }))
  const inputs = [...notes].map(([slug, n]) => ({ ...n, slug, file: slug, aliases: [] }))
  const files = new Set([...index.values()].flat().map((slug) => `${slug}.html`))
  const ctx = {
    index: { ...linkIndex(inputs, new Map(redirects), "/S"), files },
    notes,
    base: "/S",
    addedPaths: [],
    locale: "en",
    notFoundText: "",
    warn: () => {},
  }
  return (slug: string) => {
    const page = renderPage(slug, ctx)
    const html = toHtmlString(page.tree)
    return { ...page, html, hrefs: [...html.matchAll(/<a href="([^"]*)" class/g)].map((m) => m[1]) }
  }
}

const N = "## One -- two\n\n## Ratio a:b\n\n## Exercise 1-12\n\n## Same\n\n## Same\n\nText ^Block\n"

test("a link to a heading that is not there is listed, with its page", async () => {
  const page = await site({
    N,
    A:
      "## Here\n\n[[N#Same]] [[N#Gone]] [x](N.md#gone) [[#Here]] [[#Not here]] [[Old#Gone]] " +
      "[[N#^block]] [[N#^none]] [[Nowhere#x]] [w](https://a.org/#x) [[N#backlinks]]",
    Old: "",
  })
  assert.deepEqual(page("A").missing, ["N#^none", "N#gone", "#not-here", "Old#gone"])
  assert.deepEqual(page("A").broken, ["Nowhere"])
  assert.deepEqual(page("N").missing, [])
})

test("a heading is found where the link has other hyphens, but not another number", async () => {
  const page = await site({ N, A: "[[N#One -- two]] [[N#Ratio a b]] [[N#Exercise 11-2]]" })
  const { hrefs, missing } = page("A")
  assert.deepEqual(hrefs, ["/S/N#one--two", "/S/N#ratio-ab", "/S/N#exercise-11-2"])
  assert.deepEqual(missing, ["N#exercise-11-2"])
})

test("a renamed page and an embedded one have their headings", async () => {
  const page = await site({ N, E: "![[N]]", A: "[[Old#Same]] [[E#Same]] [[Old#Gone]]" }, [
    ["Old", "N"],
  ])
  assert.deepEqual(page("A").missing, ["N#gone"])
})

test("a section is embedded by such a link too", async () => {
  const page = await site({
    N: "## One -- two\n\nInside.\n\n## Next\n\nAfter.",
    A: "![[N#One -- two]]",
  })
  const { html, missing } = page("A")
  assert.match(html, /Inside\./)
  assert.doesNotMatch(html, /After\./)
  assert.deepEqual(missing, [])
})
