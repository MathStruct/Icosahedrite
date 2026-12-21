import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, test } from "node:test"
import sharp from "sharp"
import { escapeHTML, unescapeHTML } from "../src/lib/escape"
import { contentIndex, rss, rssLimit, sitemap, type FeedNote } from "../src/lib/feeds"
import { copyAttachments, writeSearchIndex, writeSiteFiles } from "../src/lib/files"

const site = {
  baseUrl: "example.org/S",
  defaultDateType: "modified" as const,
  pageTitle: "A & B",
}

const iso = (day: number) => new Date(Date.UTC(2026, 0, day)).toISOString()
const note = (id: string, day: number, data: Partial<FeedNote["data"]> = {}): FeedNote => ({
  id,
  data: {
    title: id,
    file: `${id}.md`,
    frontmatter: {},
    tags: [],
    links: [],
    description: "",
    text: "",
    dates: { created: iso(31 - day), modified: iso(day), published: iso(1) },
    ...data,
  },
})

const all = (xml: string, tag: string) =>
  [...xml.matchAll(new RegExp(`<${tag}>(.*?)</${tag}>`, "gs"))].map((m) => m[1])

describe("feeds", () => {
  test("the sitemap has every note but translations, at its encoded URL", () => {
    const xml = sitemap(
      [
        note("index", 1),
        note("a/index", 2),
        note("a/Café-'x'", 3),
        note("a/N-zh", 4, { translation: { lang: "zh" } }),
      ],
      site,
    )
    assert.deepEqual(all(xml, "loc"), [
      "https://example.org/S/a/Caf%C3%A9-&#039;x&#039;",
      "https://example.org/S/a/",
      "https://example.org/S/",
    ])
    assert.deepEqual(all(xml, "lastmod"), [iso(3), iso(2), iso(1)])
  })

  test("the RSS feed has the newest notes by the site's date type, escaped", () => {
    const notes = Array.from({ length: rssLimit + 5 }, (_, i) => note(`N${i + 10}`, i + 1))
    notes.push(
      note("Text", 30, { title: "x < y", description: "p &lt; q" }),
      note("Own", 29, { description: "p < q", frontmatter: { description: "p < q" } }),
      note("Old-zh", 31, { translation: { lang: "zh" } }),
    )
    const xml = rss(notes, site)
    assert.deepEqual(all(xml, "title").slice(0, 4), ["A &amp; B", "x &lt; y", "Own", "N24"])
    assert.equal(all(xml, "item").length, rssLimit)
    // a description is HTML in XML: escaped twice, the page's and the frontmatter's alike
    assert.deepEqual(all(xml, "description").slice(1, 3), ["p &amp;lt; q", "p &amp;lt; q"])
    assert.equal(all(xml, "pubDate")[0], "Fri, 30 Jan 2026 00:00:00 GMT")
    const created = rss(notes, { ...site, defaultDateType: "created" })
    assert.equal(all(created, "title")[1], "N10")
  })

  test("the content index is Quartz's, with links to notes only", () => {
    const index = contentIndex(
      [
        note("a/index", 1, {
          text: "p &lt; q",
          tags: ["t"],
          links: ["/S/b", "/S/", "/S/pic.png", "/S/gone"],
        }),
        note("b", 1),
        note("index", 1),
        note("b-zh", 1, { translation: { lang: "zh" } }),
      ],
      "/S",
    )
    assert.deepEqual(Object.keys(index), ["a/index", "b", "index"])
    assert.deepEqual(index["a/index"], {
      slug: "a/index",
      filePath: "a/index.md",
      title: "a/index",
      links: ["b", "/"],
      tags: ["t"],
      content: "p &lt; q",
    })
  })

  test("escaping is undone exactly", () => {
    const s = `&lt; <a href="x">'&amp;'</a>`
    assert.equal(unescapeHTML(escapeHTML(s)), s)
  })
})

describe("files beside the pages", () => {
  const setup = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "files-"))
    const write = (f: string, s: string | Buffer) => {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true })
      fs.writeFileSync(path.join(dir, f), s)
    }
    const read = (f: string) => fs.readFileSync(path.join(dir, f), "utf8")
    const list = (d: string) =>
      (fs.readdirSync(path.join(dir, d), { recursive: true, withFileTypes: true }) as fs.Dirent[])
        .filter((e) => e.isFile())
        .map((e) => path.relative(path.join(dir, d), path.join(e.parentPath, e.name)))
        .sort()
    return { dir, write, read, list, done: () => fs.rmSync(dir, { recursive: true }) }
  }

  test("attachments go to their slugs; notes, ignored files and the output do not", async () => {
    const { dir, write, read, list, done } = setup()
    write("v/Note.md", "")
    write("v/a b/pic 1.png", "png")
    write("v/a b/Makefile", "make")
    write("v/private/secret.pdf", "")
    write("v/skip/x.pdf", "")
    write("v/taken.xml", "the vault's")
    write("v/out/taken.xml", "the site's")
    write("v/out/old.pdf", "")
    const warnings: string[] = []
    const vault = { vault: path.join(dir, "v"), ignorePatterns: ["skip"] }
    const n = await copyAttachments(vault, path.join(dir, "v/out"), (m) => warnings.push(m))
    assert.equal(n, 2)
    assert.deepEqual(list("v/out"), ["a-b/Makefile", "a-b/pic-1.png", "old.pdf", "taken.xml"])
    assert.equal(read("v/out/taken.xml"), "the site's")
    assert.deepEqual(warnings, [
      "taken.xml is not published: the site has another file at taken.xml",
    ])
    done()
  })

  test("static files, the favicon and CNAME", async () => {
    const { dir, write, read, list, done } = setup()
    const red = { width: 96, height: 96, channels: 3 as const, background: "#f00" }
    write("static/icon.png", await sharp({ create: red }).png().toBuffer())
    write("static/own/x.txt", "x")
    const out = path.join(dir, "out")
    fs.mkdirSync(out)
    const options = { baseUrl: "example.org/S", static: path.join(dir, "static"), cname: true }
    await writeSiteFiles(options, out)
    assert.ok(["static/og-image.png", "static/own/x.txt"].every((f) => list("out").includes(f)))
    assert.equal(read("out/CNAME"), "example.org")
    // made from the site's icon, not the engine's
    const icon = sharp(path.join(out, "favicon.ico"))
    const { width, height } = await icon.metadata()
    assert.deepEqual([width, height], [48, 48])
    assert.deepEqual([...(await icon.removeAlpha().raw().toBuffer()).subarray(0, 3)], [255, 0, 0])

    fs.rmSync(out, { recursive: true })
    fs.mkdirSync(out)
    await writeSiteFiles({ ...options, static: path.join(dir, "none"), cname: false }, out)
    assert.ok(list("out").includes("static/icon.png") && !list("out").includes("CNAME"))
    done()
  })

  test("the search index has every note, and none of Pagefind's own pages", async () => {
    const { dir, read, list, done } = setup()
    const notes = contentIndex([note("a/index", 1, { text: "one" }), note("b", 1)], "/S")
    await writeSearchIndex(Object.values(notes), "en-GB", dir)
    const entry = JSON.parse(read("pagefind/pagefind-entry.json"))
    assert.deepEqual(
      Object.entries<{ page_count: number }>(entry.languages).map(([l, x]) => [l, x.page_count]),
      [["en", 2]],
    )
    assert.ok(list("pagefind").includes("pagefind.js"))
    assert.deepEqual(
      list("pagefind").filter((f) => /ui|highlight/.test(f)),
      [],
    )
    done()
  })
})
