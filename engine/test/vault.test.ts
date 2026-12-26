import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, test } from "node:test"
import { foldersOf } from "../src/lib/live"
import { renderedAt } from "../src/lib/preview"
import { routeOf } from "../src/lib/route"
import { readSite, siteOptions, splitBaseUrl } from "../src/lib/site"
import { parseNote, readVault } from "../src/lib/vault"

describe("the vault", () => {
  test("files, drafts, ignored folders and slugs shared by two files", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vault-"))
    const write = (f: string, s: string) => {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true })
      fs.writeFileSync(path.join(dir, f), s)
    }
    write("index.md", "# Home")
    write("A Note.md", "---\ntitle: Titled\n---\nbody")
    write("A-Note.md", "same slug")
    write("Draft.md", "---\ndraft: true\n---\n")
    write("private/Secret.md", "")
    write("skip/Skipped.md", "")
    write("img/pic.png", "")
    write("noext", "")
    const v = await readVault(dir, ["skip"])
    assert.deepEqual(
      v.notes.map((n) => [n.file, n.slug, n.title]),
      [
        ["A Note.md", "A-Note", "Titled"],
        ["index.md", "index", "index"],
      ],
    )
    // drafts keep their slug, so links to them resolve as in Quartz
    assert.deepEqual(v.slugs, ["A-Note", "A-Note", "Draft", "img/pic.png", "index"])
    assert.deepEqual(v.collisions, [{ slug: "A-Note", files: ["A Note.md", "A-Note.md"] }])
    fs.rmSync(dir, { recursive: true })
  })

  test("a frontmatter that does not parse leaves the note as text", () => {
    const n = parseNote("x/Bad.md", "---\n: : :\n---\ntext")
    assert.equal(n.title, "Bad")
    assert.deepEqual(n.frontmatter, { title: "Bad" })
  })

  test("a frontmatter written as JavaScript is not run", () => {
    for (const name of ["js", "javascript", "JS", " js"]) {
      const n = parseNote("x/Js.md", `---${name}\n{ title: (globalThis.ran = "yes") }\n---\ntext`)
      assert.equal((globalThis as { ran?: string }).ran, undefined)
      assert.equal(n.title, "Js")
    }
  })

  test("folder pages are rendered at a stand-in route", () => {
    assert.equal(routeOf("index"), undefined)
    assert.equal(routeOf("a/index"), "a/_index")
    assert.equal(routeOf("a/b"), "a/b")
  })

  test("the dev server renders a folder's page at both of its URLs", () => {
    const pages = ["index", "a/index", "a/b", "c", "c/d", "x/y/z"]
    const at = (slug: string) => renderedAt(slug, pages)
    assert.equal(at(""), "")
    assert.equal(at("a"), "a/_index")
    assert.equal(at("a/"), "a/_index")
    assert.equal(at("a/b"), "a/b")
    // a note beside a folder of its name: GitHub Pages serves the note without the slash
    assert.equal(at("c"), "c")
    assert.equal(at("c/"), "c/_index")
    assert.equal(at("x/y"), "x/y/_index")
    assert.equal(at("tags"), "tags/_index")
    assert.equal(at("tags/t"), "tags/t")
    assert.equal(at("nowhere"), "nowhere")
  })

  test("only the folders with files of the site are watched", () => {
    assert.deepEqual([...foldersOf(["index.md", "a/b/c.md", "a/b/d.md"])], ["", "a/b", "a"])
  })

  test("site configuration", async () => {
    assert.deepEqual(splitBaseUrl("mathstruct.org/Sophia/"), {
      origin: "https://mathstruct.org",
      base: "/Sophia",
    })
    assert.deepEqual(splitBaseUrl("mathstruct.org"), { origin: "https://mathstruct.org", base: "" })
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-"))
    const config = path.join(dir, "site.config.ts")
    // for tsx, which runs the tests; Node itself recognises the module
    fs.writeFileSync(path.join(dir, "package.json"), '{ "type": "module" }')
    const read = () => readSite({ dir, vault: path.join(dir, "notes"), config })
    await assert.rejects(read, /site\.config\.ts does not exist/)
    fs.writeFileSync(
      config,
      'const url: string = "example.org/x"\nexport default { pageTitle: "X", baseUrl: url }',
    )
    await assert.rejects(read, /there is no folder of notes/)
    fs.mkdirSync(path.join(dir, "notes"))
    const site = await read()
    assert.equal(site.vault, path.join(dir, "notes"))
    assert.equal(site.tikzCache, path.join(dir, ".tikz-cache"))
    assert.equal(site.baseUrl, "example.org/x")
    assert.equal(site.examples, undefined)
    assert.equal(site.math, "katex")
    process.env.SITE_BASEURL = "example.org/x/preview"
    try {
      assert.equal((await read()).baseUrl, "example.org/x/preview")
    } finally {
      delete process.env.SITE_BASEURL
    }
    fs.rmSync(dir, { recursive: true })
  })

  test("a wrong option is named", () => {
    const options = { pageTitle: "X", baseUrl: "example.org" }
    assert.throws(
      () => siteOptions({ baseUrl: "https://x.org", title: "X", math: ["latex"], rss: "no" }),
      {
        message:
          "baseUrl is not an address without protocol; there is no option title; " +
          "math is not one of katex, typst, mathjax, or a list of them; " +
          "rss is not true or false; pageTitle is missing",
      },
    )
    assert.throws(() => siteOptions(undefined), /not an object/)
    // an option left undefined has its default
    assert.equal(siteOptions({ ...options, locale: undefined }).locale, "en-US")
  })
})

test("the option `examples` names a language that can be run", () => {
  const given = (examples: unknown) => () =>
    siteOptions({ baseUrl: "x.org", pageTitle: "X", examples })
  given({ julia: { command: ["julia", "--project"], dir: "..", depends: ["src/*.jl"] } })()
  given({ julia: {} })()
  for (const wrong of [
    { python: {} },
    { julia: { command: [] } },
    { julia: { command: "julia" } },
    { julia: { project: "x" } },
  ])
    assert.throws(given(wrong), /examples is not/)
})
