import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { renderMarkdown } from "../src/lib/markdown"
import { slugIndex } from "../src/lib/path"

const index = slugIndex(["index", "Note", "a/Deep-Note", "a/index", "Other", "img/pic.png"])
const render = (body: string, slug = "a/Deep-Note") =>
  renderMarkdown(slug, body, { index, base: "/S" }).then((r) => r.html)

describe("the markdown pipeline", () => {
  test("wikilinks, with labels, headings and paths", async () => {
    assert.equal(await render("[[Note]]"), '<p><a href="/S/Note" class="internal">Note</a></p>')
    assert.equal(
      await render("[[Note|a label]]"),
      '<p><a href="/S/Note" class="internal alias">a label</a></p>',
    )
    assert.equal(
      await render("[[Note#A Heading]]"),
      '<p><a href="/S/Note#a-heading" class="internal alias">A Heading</a></p>',
    )
    // pretty links: a path shows its last segment; as in Quartz, the label differs from the
    // percent-encoded target, hence "alias"
    assert.equal(
      await render("[[a/Deep Note]]", "Note"),
      '<p><a href="/S/a/Deep-Note" class="internal alias">Deep Note</a></p>',
    )
  })

  test("a label with math or code is parsed as markdown", async () => {
    assert.equal(
      await render("[[Note|`code`]]"),
      '<p><a href="/S/Note" class="internal"><code>code</code></a></p>',
    )
  })

  test("wikilinks in tables keep their labels", async () => {
    const html = await render("| x |\n|---|\n| [[Note|label]] |\n")
    assert.match(html, /<td><a href="\/S\/Note" class="internal alias">label<\/a><\/td>/)
  })

  test("markdown links, images and embeds resolve like wikilinks", async () => {
    assert.equal(
      await render("[text](Other)"),
      '<p><a href="/S/Other" class="internal alias">text</a></p>',
    )
    assert.equal(
      await render("![[pic.png|200]]"),
      '<p><img src="/S/img/pic.png" width="200" height="auto" alt=""></p>',
    )
  })

  test("external links, anchors and code are left alone", async () => {
    assert.equal(
      await render("[x](https://example.org) [y](#here) `[[Note]]`"),
      '<p><a href="https://example.org" class="external alias">x</a> <a href="#here" class="internal alias">y</a> <code>[[Note]]</code></p>',
    )
  })

  test("the targets of a note's links are collected", async () => {
    const r = await renderMarkdown("Note", "[[Other]] [[a/Deep Note#h]] ![[pic.png]]", {
      index,
      base: "",
    })
    assert.deepEqual(r.links, ["/Other", "/a/Deep-Note", "/img/pic.png"])
  })
})
