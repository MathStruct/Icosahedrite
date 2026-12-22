/**
 * Slugs and link targets are those of Quartz, which built the sites until December 2026, so every
 * URL and link of theirs still works (Q-SPEC-001 §4). `quartzPaths.json` holds what Quartz's own
 * functions answered (`quartz/util/path.ts` at commit 1da9008): the slug of each file, and the
 * target of each link from each note.
 */
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { rootRelative, slugIndex, slugifyFilePath, transformLink } from "../src/lib/path"
import quartz from "./quartzPaths.json" with { type: "json" }

describe("slugs and links are Quartz's", () => {
  const index = slugIndex(Object.values(quartz.slugs))

  test("the slug of every file", () => {
    for (const [file, slug] of Object.entries(quartz.slugs))
      assert.equal(slugifyFilePath(file), slug, file)
  })

  test("every link from every note, resolved the shortest way", () => {
    for (const [src, links] of Object.entries(quartz.targets))
      for (const [link, target] of Object.entries(links))
        assert.equal(transformLink(src, link, index), target, `${src} -> ${link}`)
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
