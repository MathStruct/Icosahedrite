import assert from "node:assert/strict"
import { test } from "node:test"
import { buildListings } from "../src/lib/listing"
import { splitBaseUrl } from "../src/lib/site"
import { parseNote } from "../src/lib/vault"

const note = (
  id: string,
  data: Partial<Parameters<typeof buildListings>[0][number]["data"]> = {},
) => ({ id, data: { title: id, ...data } })

test("entries are sorted by the site's date type", () => {
  const notes = [
    note("a/First", { dates: { created: "2025-01-01", modified: "2026-01-01" } }),
    note("a/Second", { dates: { created: "2025-02-01", modified: "2025-03-01" } }),
  ]
  const order = (type?: "created") =>
    buildListings(notes, "", { defaultDateType: type }).folderPages[0].sections[0].entries.map(
      (e) => e.title,
    )
  assert.deepEqual(order(), ["a/First", "a/Second"])
  assert.deepEqual(order("created"), ["a/Second", "a/First"])
})

test("folders show their index note and immediate children, with folders first", () => {
  const { folderPages } = buildListings(
    [
      note("index"),
      note("a/index"),
      note("a/First", { dates: { modified: "2025-01-01" } }),
      note("a/Second", { dates: { modified: "2026-01-01" } }),
      note("a/b/Leaf"),
      note("a/b/Leaf-zh", { translation: "zh" }),
      note("translations-only/Note-zh", { translation: "zh" }),
    ],
    "",
  )
  assert.deepEqual(
    folderPages.map((page) => page.slug),
    ["a/index", "a/b/index"],
  )
  assert.equal(folderPages[0].content, "a/index")
  assert.equal(folderPages[1].content, undefined)
  assert.deepEqual(
    folderPages[0].sections[0].entries.map(({ href }) => href),
    ["/a/b/", "/a/Second", "/a/First"],
  )
  assert.deepEqual(
    folderPages[1].sections[0].entries.map(({ href }) => href),
    ["/a/b/Leaf"],
  )
})

test("tag pages include prefixes, tag descriptions and base-aware links", () => {
  for (const prefix of ["", "/Sophia"]) {
    const { base } = splitBaseUrl("mathstruct.org" + prefix)
    const { tagPages } = buildListings(
      [
        note("Tagged", { tags: ["a/b", "a"] }),
        note("Untagged"),
        note("tags/a"),
        note("Translated", { tags: ["hidden"], translation: "zh" }),
      ],
      base,
    )
    assert.deepEqual(
      tagPages.map(({ slug }) => slug),
      ["tags/a", "tags/a/b", "tags/index"],
    )
    assert.equal(tagPages[0].content, "tags/a")
    assert.equal(tagPages[2].sections[0].heading?.href, prefix + "/tags/a")
    assert.equal(tagPages[2].sections[0].content, "tags/a")
    for (const page of tagPages.slice(0, 2)) {
      assert.deepEqual(
        page.sections[0].entries.map(({ href }) => href),
        [prefix + "/Tagged"],
      )
    }
  }
})

test("tag index previews have at most ten entries per tag", () => {
  const { tagPages } = buildListings(
    Array.from({ length: 11 }, (_, i) => note(`Note-${i}`, { tags: ["topic"] })),
    "",
  )
  assert.equal(tagPages[0].sections[0].entries.length, 11)
  assert.equal(tagPages[1].sections[0].entries.length, 10)
})

test("aliases use vault slugs and protect note and generated output", () => {
  const original = parseNote(
    "folder/Target.md",
    "---\naliases: [Existing, Old Title, ./Former, folder, tags/index, '404']\n---\n",
  )
  const { redirects, warnings } = buildListings(
    [note(original.slug, { aliases: original.aliases }), note("Existing")],
    "/Sophia",
  )
  assert.deepEqual(redirects, [
    { slug: "Old-Title", href: "/Sophia/folder/Target" },
    { slug: "folder/Former", href: "/Sophia/folder/Target" },
    // folder.html beside the folder page folder/index.html, as Quartz writes it
    { slug: "folder", href: "/Sophia/folder/Target" },
  ])
  assert.equal(warnings.length, 3)
  assert.match(warnings[0], /Existing/)
})

test("aliases to the root index resolve to the home URL", () => {
  for (const base of ["", "/Sophia"]) {
    const { redirects, noteSlugs } = buildListings([note("index", { aliases: ["home"] })], base)
    assert.deepEqual(noteSlugs, ["index"])
    assert.deepEqual(redirects, [{ slug: "home", href: base + "/" }])
  }
})

test("an empty vault emits only the empty tag index among listing pages", () => {
  const { folderPages, tagPages, redirects } = buildListings([], "")
  assert.deepEqual(folderPages, [])
  assert.deepEqual(redirects, [])
  assert.deepEqual(
    tagPages.map(({ slug, sections }) => ({ slug, sections })),
    [{ slug: "tags/index", sections: [] }],
  )
})

// review findings 1-4 (2026-12-18): an alias is skipped only when its output file is emitted
test("an alias named like a folder is written beside the folder page", () => {
  const { redirects, warnings } = buildListings(
    [note("LA", { aliases: ["Linear-Algebra"] }), note("Linear-Algebra/x")],
    "",
  )
  assert.deepEqual(redirects, [{ slug: "Linear-Algebra", href: "/LA" }])
  assert.deepEqual(warnings, [])
})

test("an alias a/index beside a note a is written", () => {
  const { redirects } = buildListings([note("a"), note("b", { aliases: ["a/index"] })], "")
  assert.deepEqual(redirects, [{ slug: "a/index", href: "/b" }])
})

test("an alias at the path of a note that is not emitted is written", () => {
  const { redirects } = buildListings(
    [note("tags/notatag"), note("b", { aliases: ["tags/notatag"] })],
    "",
  )
  assert.deepEqual(redirects, [{ slug: "tags/notatag", href: "/b" }])
})

test("a relative alias resolves as Quartz resolves it", () => {
  const { redirects, warnings } = buildListings(
    [
      note("index", { aliases: ["./c"] }),
      note("a/b", { aliases: ["./d"] }),
      note("a/index", { aliases: ["./e"] }),
    ],
    "",
  )
  assert.deepEqual(
    redirects.map((r) => [r.slug, r.href]),
    [
      ["c", "/"],
      ["a/d", "/a/b"],
      ["e", "/a/"],
    ],
  )
  assert.deepEqual(warnings, [])
})

test("entries have their date, byline and tags; sections say how many there are", () => {
  const notes = [
    note("a/First", {
      dates: { modified: "2026-01-01T00:00:00.000Z" },
      frontmatter: { authors: ["Ada Lovelace"] },
      tags: ["t"],
    }),
    note("a/b/c/Deep", { dates: { modified: "2026-02-01T00:00:00.000Z" }, tags: ["t"] }),
  ]
  const { folderPages, tagPages } = buildListings(notes, "/S", {
    peoplePages: "https://x.org/people/",
  })
  const [{ summary, entries }] = folderPages[0].sections
  assert.equal(summary, "2 items under this folder.")
  // a folder without a note has the date of the newest note in it, at any depth
  assert.deepEqual(
    entries.map(({ title, date }) => [title, date]),
    [
      ["b", "2026-02-01T00:00:00.000Z"],
      ["a/First", "2026-01-01T00:00:00.000Z"],
    ],
  )
  assert.deepEqual(entries[1].authors, [
    { name: "Ada Lovelace", href: "https://x.org/people/ada-lovelace" },
  ])
  assert.deepEqual(entries[1].tags, [{ title: "t", href: "/S/tags/t" }])
  const index = tagPages.find(({ slug }) => slug === "tags/index")!
  assert.equal(index.summary, "Found 1 total tags.")
  assert.equal(index.sections[0].summary, "2 items with this tag.")
})
