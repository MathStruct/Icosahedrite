// The new engine (engine/) against Quartz: slugs and link targets must agree (Q-SPEC-001 §4).
import assert from "node:assert/strict"
import { describe, test } from "node:test"
// Quartz's own functions are the oracle: every note keeps its URL and every link its target
import * as quartz from "../quartz/util/path"
import { rootRelative, slugIndex, slugifyFilePath, transformLink } from "../engine/src/lib/path"

const files = [
  "index.md",
  "Note.md",
  "Note.zh.md",
  "Note Name.md",
  "a/b/Note Name.md",
  "a/index.md",
  "a/_index.md",
  "a/b.md",
  "Q&A.md",
  "100% sure?.md",
  "C# and #tags.md",
  "Löb's theorem (proof).md",
  "people/daniel.zh.md",
  "img/Diagram 1.PNG",
  "papers/paper.pdf",
  "dup/Note Name.md",
  "x.y.z.md",
]

const links = [
  "Note",
  "Note.md",
  "Note#Some Heading",
  "Note Name",
  "a/b/Note Name",
  "a/b",
  "a/",
  "a/index",
  "./b",
  "../Note",
  "Note.zh",
  "daniel.zh",
  "Diagram 1.PNG",
  "img/Diagram 1.PNG",
  "paper.pdf#page=2",
  "Q&A",
  "Löb's theorem (proof)",
  "Missing Note",
  "x.y.z",
  "Note%20Name",
]

describe("slugs and links match Quartz's", () => {
  const slugs = files.map((f) => quartz.slugifyFilePath(f as quartz.FilePath))
  const index = slugIndex(slugs)

  test("the slug of every file", () => {
    for (const f of files)
      assert.equal(slugifyFilePath(f), quartz.slugifyFilePath(f as quartz.FilePath), f)
  })

  test("every link from every note, resolved the shortest way", () => {
    for (const src of slugs.filter((s) => !/\.[A-Za-z]+$/.test(s))) {
      for (const link of links) {
        const theirs = quartz.transformLink(src as quartz.FullSlug, link, {
          strategy: "shortest",
          allSlugs: slugs as quartz.FullSlug[],
        })
        assert.equal(transformLink(src, link, index), theirs, `${src} -> ${link}`)
      }
    }
  })

  test("root-relative links point where Quartz's relative links point from the page's URL", () => {
    // `a/index` is served at a/, `a/b` at a/b
    assert.equal(rootRelative("a/b", "Note", index, "/S"), "/S/Note")
    assert.equal(rootRelative("a/index", "./b", index, "/S"), "/S/a/b")
    assert.equal(rootRelative("a/b/Note-Name", "a/", index, ""), "/a/")
    assert.equal(rootRelative("index", "Note#Some Heading", index, "/S"), "/S/Note#some-heading")
    assert.equal(rootRelative("Note", "Löb's theorem (proof)", index, ""), "/Löb's-theorem-(proof)")
    assert.equal(rootRelative("Note", "Diagram 1.PNG", index, ""), "/img/Diagram-1.PNG")
  })
})
