import assert from "node:assert/strict"
import { test } from "node:test"
import { feedContent } from "../src/lib/feedContent"
import { extraFeeds, rss } from "../src/lib/feeds"
import { renderMarkdown } from "../src/lib/markdown"
import { slugIndex } from "../src/lib/path"
import { readingPaths } from "../src/lib/paths"
import { buildShell, type ShellNote } from "../src/lib/shell"
import { siteOptions } from "../src/lib/site"

const render = (body: string) =>
  renderMarkdown("a", body, { index: slugIndex(["a", "Note"]), base: "/S" })
const dates = { created: "2026-01-01", modified: "2026-01-01", published: "2026-01-01" }

test("a reading path is read from links, names and what YAML makes of them", () => {
  const slugs = ["Track", "a/Set", "Function", "Old"]
  const warnings: string[] = []
  const read = (path: unknown) =>
    readingPaths(
      { slug: "Track", frontmatter: { path } },
      {
        index: slugIndex(slugs),
        base: "/S",
        noteOf: (slug) => (slug === "Old" ? "Function" : slugs.find((s) => s === slug)),
        warn: (m) => warnings.push(m),
      },
    )
  assert.deepEqual(read(["[[Set|sets]]", "Function", [["Old"]]]), [
    { name: undefined, parts: ["a/Set", "Function"] },
  ])
  assert.deepEqual(read({ One: ["Set"], Two: "Set" }), [{ name: "One", parts: ["a/Set"] }])
  assert.deepEqual(read("a string"), [])
  read(["Gone"])
  assert.deepEqual(warnings, [
    "the reading path Two is not a list of notes",
    "a reading path has Gone, which is no note",
  ])
})

test("a note has its place in each path", () => {
  const note = (id: string, paths: ShellNote["data"]["paths"] = []): ShellNote => ({
    id,
    data: { title: `T ${id}`, file: "", frontmatter: {}, tags: [], dates, paths },
  })
  const site = {
    ...siteOptions({ pageTitle: "S", baseUrl: "x.org/S" }),
    ...{
      vault: "",
      static: "",
      tikzCache: "",
      exampleCache: "",
      flashcards: "",
      siteUrl: "x.org/S",
    },
  }
  const shell = buildShell(
    [note("i", [{ parts: ["a", "b"] }, { name: "N", parts: ["b"] }]), note("a"), note("b")],
    site,
    { backlinks: new Map() },
  )
  assert.equal(shell.paths("i").lists.length, 2)
  const i = { title: "T i", href: "/S/i" }
  const previous = { title: "T a", href: "/S/a" }
  assert.deepEqual(shell.paths("b").places, [
    { ...i, at: 2, of: 2, previous, next: undefined },
    { ...i, title: "N", at: 1, of: 1, previous: undefined, next: undefined },
  ])
})

test("the feeds of a folder and a tag", () => {
  const [folder, tag] = extraFeeds(["my blog/", "#Topology"])
  assert.deepEqual([folder.file, folder.page], ["my-blog/index.xml", "my-blog/index"])
  const inFeed = (id: string, tags: string[]) => ({ id, data: { tags } })
  assert.ok(folder.has(inFeed("my-blog/x", [])))
  assert.ok(!folder.has(inFeed("my-blog/index", [])))
  const written = tag.page.slice("tags/".length)
  assert.ok(tag.has(inFeed("x", [`${written}/algebraic`])))
  assert.ok(!tag.has(inFeed("x", [`${written}s`])))
  assert.throws(() => siteOptions({ pageTitle: "S", baseUrl: "x.org", feeds: ["blog"] }), /feeds/)
  const data = { title: "N", file: "", frontmatter: {}, tags: [], description: "", text: "", dates }
  const own = { title: "Blog", page: "blog/index", contentOf: () => "<p>x</p>" }
  const site = { baseUrl: "x.org/S", defaultDateType: "modified" as const, pageTitle: "S" }
  const xml = rss([{ id: "blog/n", data }], site, own)
  assert.match(xml, /<title>Blog · S<\/title>\n<link>https:\/\/x\.org\/S\/blog\/<\/link>/)
  assert.match(xml, /<content:encoded>&lt;p&gt;x&lt;\/p&gt;<\/content:encoded>/)
})

test("a feed has formulas a reader can show, and whole addresses", async () => {
  const { html } = await render("## H\n\nLet $x^2$ be [[Note]].\n\n$$\ny\n$$")
  const content = feedContent(html, "https://x.org/S/a", "Diagram")
  assert.match(content, /<msup>/)
  assert.match(content, /<math display="block">/)
  assert.match(content, /href="https:\/\/x\.org\/S\/Note"/)
  assert.doesNotMatch(content, /class=|role="anchor"|katex/)
  const figure = '<figure class="tikz" data-tikz="x"><svg></svg></figure>'
  assert.equal(
    feedContent(figure, "https://x.org/S/a", "Diagram"),
    '<p><a href="https://x.org/S/a">Diagram</a></p>',
  )
})

test("a Lean declaration is a badge, or a link with a text", async () => {
  const { html, links } = await render("<lean:Nat.add_comm> [](lean:Nat.succ') [this](lean:Nat)")
  const badges = [
    ...html.matchAll(/<a href="([^"]*)" title="([^"]*)" class="external lean">Lean</g),
  ]
  assert.deepEqual(
    badges.map((m) => m[2]),
    ["Nat.add_comm", "Nat.succ&#x27;"],
  )
  assert.match(badges[0][1], /mathlib4_docs\/find\/\?pattern=Nat\.add_comm#doc$/)
  assert.match(html, /class="external">this</)
  assert.deepEqual(links, [])
})
