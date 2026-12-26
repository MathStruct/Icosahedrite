import assert from "node:assert/strict"
import { test } from "node:test"
import { explorerItems, type ExplorerNode } from "../src/lib/explorer"
import { authorsOf } from "../src/lib/people"
import { buildShell, type ShellNote } from "../src/lib/shell"
import { siteOptions, sitesOtherThan } from "../src/lib/site"
import { formatDate, statusLabel, stringsFor } from "../src/lib/strings"

const site = {
  ...siteOptions({ pageTitle: "Site", baseUrl: "mathstruct.org/Site" }),
  vault: "",
  static: [],
  tikzCache: "",
  exampleCache: "",
  flashcards: "",
  siteUrl: "mathstruct.org/Site",
}
const none = { backlinks: new Map() }
const day = (n: number) => `2026-01-0${n}T00:00:00.000Z`
const note = (id: string, data: Partial<ShellNote["data"]> = {}): ShellNote => ({
  id,
  data: {
    title: id.split("/").at(-1)!,
    file: `${id}.md`,
    frontmatter: {},
    tags: [],
    dates: { created: day(1), modified: day(1), published: day(1) },
    ...data,
  },
})
const titles = (nodes: readonly ExplorerNode[]) => nodes.map(([title]) => title)

test("the explorer lists folders first, by title, numbers by value, without tag pages", () => {
  const notes = ["Note 10", "Note 9", "b/x", "a/y", "src/z", "tags/t", "index"].map((id) =>
    note(id),
  )
  assert.deepEqual(titles(buildShell(notes, site, none).tree), [
    "a",
    "b",
    "src",
    "Note 9",
    "Note 10",
  ])
  assert.deepEqual(titles(buildShell(notes, { ...site, folderOrder: ["src"] }, none).tree), [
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
    none,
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
    none,
  )
  assert.deepEqual(breadcrumbs("my-folder/sub-folder/A-Note"), [
    { title: "Home", href: "/Site/" },
    { title: "T-Algebras", href: "/Site/my-folder/" },
    { title: "sub folder", href: "/Site/my-folder/sub-folder/" },
    { title: "A-Note", href: "/Site/my-folder/sub-folder/A-Note" },
  ])
  assert.deepEqual(breadcrumbs("tags/none"), [])
})

test("a page's backlinks are the index's, with titles and URLs", () => {
  const { backlinks } = buildShell([note("a/index", { title: "A" }), note("B")], site, {
    backlinks: new Map([["B", [{ from: "a/index", context: "see <b>B</b>" }]]]),
  })
  assert.deepEqual(backlinks("B"), [{ title: "A", href: "/Site/a/", context: "see <b>B</b>" }])
  assert.deepEqual(backlinks("a/index"), [])
})

test("a source file's page and those of what it defines are no backlinks of each other", () => {
  const code = (id: string, file: string, more = {}) =>
    note(id, { file, frontmatter: { symbol: id, ...more } })
  const notes = [
    code("code/lean/A", "A.lean", { codeFile: true }),
    ...[code("code/x", "A.lean"), code("code/y", "A.lean"), code("code/z", "B.lean")],
  ]
  const all = notes.map(({ id }) => ({ from: id }))
  const { backlinks } = buildShell(notes, site, {
    backlinks: new Map([
      ["code/lean/A", all.slice(1)],
      ["code/x", [all[0], ...all.slice(2)]],
    ]),
  })
  const from = (slug: string) => backlinks(slug).map(({ title }) => title)
  assert.deepEqual(from("code/lean/A"), ["z"])
  assert.deepEqual(from("code/x"), ["y", "z"])
})

test("recent notes are the newest of a folder, if the site wants them", () => {
  const dated = (id: string, n: number) =>
    note(id, { dates: { created: day(n), modified: day(1), published: day(1) } })
  const notes = [dated("blog/index", 9), dated("blog/Old", 1), dated("blog/New", 3), dated("X", 5)]
  assert.equal(buildShell(notes, site, none).recent, undefined)
  const dates = { defaultDateType: "created", recentNotes: { limit: 1, folder: "blog/" } } as const
  const { recent } = buildShell(notes, { ...site, ...dates }, none)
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

test("a site's own words for how finished a note is, and where its files are", () => {
  const minimal = { pageTitle: "Site", baseUrl: "x.org/S" }
  const own = siteOptions({ ...minimal, statuses: ["planned", "draft", "reviewed"] })
  assert.deepEqual(own.statuses, ["planned", "draft", "reviewed"])
  assert.equal(statusLabel(stringsFor("en"), "reviewed"), "Reviewed")
  assert.equal(statusLabel(stringsFor("de"), "growing"), "In Arbeit")
  assert.throws(() => siteOptions({ ...minimal, sourceUrl: "https://x.org/wiki" }), /ends in \//)
})
