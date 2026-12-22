import assert from "node:assert/strict"
import { test } from "node:test"
import { explorerItems, type ExplorerNode } from "../src/lib/explorer"
import { authorsOf } from "../src/lib/people"
import { buildShell, type ShellNote } from "../src/lib/shell"
import { siteOptions, sitesOtherThan } from "../src/lib/site"
import { formatDate, stringsFor } from "../src/lib/strings"

const site = {
  ...siteOptions({ pageTitle: "Site", baseUrl: "mathstruct.org/Site" }),
  vault: "",
  static: "",
  tikzCache: "",
}
const day = (n: number) => `2026-01-0${n}T00:00:00.000Z`
const note = (id: string, data: Partial<ShellNote["data"]> = {}): ShellNote => ({
  id,
  data: {
    title: id.split("/").at(-1)!,
    file: `${id}.md`,
    frontmatter: {},
    tags: [],
    links: [],
    dates: { created: day(1), modified: day(1), published: day(1) },
    ...data,
  },
})
const titles = (nodes: readonly ExplorerNode[]) => nodes.map(([title]) => title)

test("the explorer lists folders first, by title, numbers by value, without tag pages", () => {
  const notes = ["Note 10", "Note 9", "b/x", "a/y", "src/z", "tags/t", "index"].map((id) =>
    note(id),
  )
  assert.deepEqual(titles(buildShell(notes, site).tree), ["a", "b", "src", "Note 9", "Note 10"])
  assert.deepEqual(titles(buildShell(notes, { ...site, folderOrder: ["src"] }).tree), [
    "src",
    "a",
    "b",
    "Note 9",
    "Note 10",
  ])
})

test("the explorer is open down to the page, and only there", () => {
  const { explorer } = buildShell(
    [note("a/b/One"), note("a/Two"), note("ab/Three"), note("only/index", { title: "Only" })],
    site,
  )
  const html = explorer("a/b/One")
  assert.match(html, /<details open><summary><a href="\/Site\/a\/">a<\/a>/)
  assert.match(html, /<a href="\/Site\/a\/b\/One" aria-current="page">One<\/a>/)
  assert.match(html, /<details><summary><a href="\/Site\/ab\/">ab<\/a><\/summary><ul><\/ul>/)
  assert.doesNotMatch(html, /Three/)
  // a folder with only its index note has nothing to open
  assert.match(html, /<li><a href="\/Site\/only\/">Only<\/a><\/li>/)
  assert.match(explorer("a/index"), /<a href="\/Site\/a\/" aria-current="page">/)
  assert.doesNotMatch(explorer("404"), /open|aria-current/)
  assert.match(
    explorerItems([["<a>", 'x"y']], "/", "", () => false),
    /href="\/x&quot;y">&lt;a&gt;</,
  )
})

test("breadcrumbs name folders by their index note, else by the folder", () => {
  const { breadcrumbs } = buildShell(
    [
      note("my-folder/index", { title: "T-Algebras" }),
      note("my-folder/sub-folder/A-Note", {
        title: "A-Note",
        file: "my-folder/sub-folder/A-Note.md",
      }),
    ],
    site,
  )
  assert.deepEqual(breadcrumbs("my-folder/sub-folder/A-Note"), [
    { title: "Home", href: "/Site/" },
    { title: "T-Algebras", href: "/Site/my-folder/" },
    { title: "sub folder", href: "/Site/my-folder/sub-folder/" },
    { title: "A-Note", href: "/Site/my-folder/sub-folder/A-Note" },
  ])
  assert.deepEqual(breadcrumbs("tags/none"), [])
})

test("backlinks are the notes linking to a page, once each, without translations", () => {
  const { backlinks } = buildShell(
    [
      note("Target"),
      note("folder/index"),
      note("B", { links: ["/Site/Target", "/Site/folder/"] }),
      note("A", { links: ["/Site/Target"] }),
      note("A-zh", { links: ["/Site/Target"], translation: { lang: "zh", original: "A" } }),
    ],
    site,
  )
  assert.deepEqual(
    backlinks("Target").map(({ href }) => href),
    ["/Site/A", "/Site/B"],
  )
  assert.deepEqual(
    backlinks("folder/index").map(({ href }) => href),
    ["/Site/B"],
  )
  assert.deepEqual(backlinks("A"), [])
})

test("recent notes are the newest of a folder, if the site wants them", () => {
  const dated = (id: string, n: number) =>
    note(id, { dates: { created: day(n), modified: day(1), published: day(1) } })
  const notes = [dated("blog/index", 9), dated("blog/Old", 1), dated("blog/New", 3), dated("X", 5)]
  assert.equal(buildShell(notes, site).recent, undefined)
  const { recent } = buildShell(notes, {
    ...site,
    defaultDateType: "created",
    recentNotes: { limit: 1, folder: "blog/" },
  })
  assert.deepEqual(
    recent?.notes.map(({ title }) => title),
    ["New"],
  )
  assert.equal(recent?.more, 1)
  assert.equal(recent?.href, "/Site/blog/")
})

test("bylines take a list or commas and link to the people's pages", () => {
  assert.deepEqual(
    authorsOf({ author: "Ada Lovelace, Emmy Noether" }, "https://x.org/people", ""),
    [
      { name: "Ada Lovelace", href: "https://x.org/people/ada-lovelace" },
      { name: "Emmy Noether", href: "https://x.org/people/emmy-noether" },
    ],
  )
  assert.equal(authorsOf({ authors: ["A B"] }, "people/", "")[0].href, "/people/a-b")
  assert.equal(authorsOf({ authors: ["A B"] }, "people/", "/Site")[0].href, "/Site/people/a-b")
  assert.deepEqual(authorsOf({}, "people/", ""), [])
})

test("dates are the same in every time zone", () => {
  assert.equal(formatDate("2026-12-04T00:00:00.000Z", "en-US"), "Dec 04, 2026")
  assert.equal(formatDate("2026-12-04T23:59:00.000Z", "en-GB"), "04 Dec 2026")
})

test("a translation has the engine's words in its language, an unknown one in English", () => {
  assert.equal(stringsFor("zh-CN").readingTime(3), "3分钟阅读")
  assert.equal(stringsFor("en-GB").contents, "Table of Contents")
  assert.equal(stringsFor("fr-FR").contents, "Table of Contents")
})

test("the search leaves out the site it is on, also in a preview build of it", () => {
  const sites = ["mathstruct.org", "mathstruct.org/Sophia"].map((url) => ({ name: url, url }))
  const others = (baseUrl: string) => sitesOtherThan(sites, baseUrl).map(({ url }) => url)
  assert.deepEqual(others("mathstruct.org"), ["mathstruct.org/Sophia"])
  assert.deepEqual(others("mathstruct.org/Sophia/preview/"), ["mathstruct.org"])
  assert.deepEqual(others("mathstruct.org/SophiaX"), ["mathstruct.org/Sophia"])
  assert.deepEqual(others("example.org"), ["mathstruct.org", "mathstruct.org/Sophia"])
})
