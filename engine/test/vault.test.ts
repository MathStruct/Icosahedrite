import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, test } from "node:test"
import { routeOf } from "../src/lib/route"
import { loadSite, splitBaseUrl } from "../src/lib/site"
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

  test("folder pages are rendered at a stand-in route", () => {
    assert.equal(routeOf("index"), undefined)
    assert.equal(routeOf("a/index"), "a/_index")
    assert.equal(routeOf("a/b"), "a/b")
  })

  test("site configuration", () => {
    assert.deepEqual(splitBaseUrl("mathstruct.org/Sophia/"), {
      origin: "https://mathstruct.org",
      base: "/Sophia",
    })
    assert.deepEqual(splitBaseUrl("mathstruct.org"), { origin: "https://mathstruct.org", base: "" })
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-"))
    fs.writeFileSync(path.join(dir, "site.json"), '{"vault": "notes", "baseUrl": "example.org/x"}')
    const site = loadSite(path.join(dir, "site.json"))
    assert.equal(site.vault, path.join(dir, "notes"))
    assert.equal(site.pageTitle, "example.org/x")
    assert.deepEqual(site.ignorePatterns, [])
    fs.rmSync(dir, { recursive: true })
  })
})
