import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import {
  brokenLinks,
  describeBroken,
  isPublished,
  markBrokenLinks,
  publishedFiles,
} from "../src/lib/brokenLinks"
import { buildListings } from "../src/lib/listing"
import { renderMarkdown, toHtmlString } from "../src/lib/markdown"
import { slugIndex } from "../src/lib/path"

const note = (id: string, data = {}) => ({ id, data: { title: id, ...data } })

test("published are notes, folders, tags, aliases, attachments and static files", async () => {
  const vault = fs.mkdtempSync(path.join(os.tmpdir(), "vault-"))
  fs.mkdirSync(path.join(vault, "public"))
  fs.writeFileSync(path.join(vault, "a pic.png"), "")
  fs.writeFileSync(path.join(vault, "public/old.png"), "")
  try {
    const files = await publishedFiles(
      buildListings([note("index"), note("a/Note", { tags: ["x/y"], aliases: ["Old"] })], ""),
      { vault, ignorePatterns: [], static: [path.join(vault, "none")], rss: false, addedPaths: [] },
      path.join(vault, "public"),
    )
    const yes = ["", "a", "a/", "a/Note", "tags/x", "tags/x/y", "Old", "a-pic.png"]
    const no = ["Note", "a/Note/", "tags/z", "public/old.png", "index.xml"]
    for (const target of [...yes, "static/icon.png"]) assert.ok(isPublished(target, files), target)
    for (const target of no) assert.ok(!isPublished(target, files), target)
  } finally {
    fs.rmSync(vault, { recursive: true })
  }
})

test("paths the site adds are published, a folder with all below it", () => {
  const added = ["about", "projects/"]
  const published = (target: string) => isPublished(target, new Set(), added)
  assert.ok(["about", "projects", "projects/", "projects/a"].every(published))
  assert.ok(!["about/a", "abouts", "projects2"].some(published))
})

test("a broken link becomes marked text and is listed; others stay", async () => {
  const index = slugIndex(["index", "Note", "a/Twice", "b/Twice"])
  const check = { files: new Set(["index.html", "Note.html"]), base: "/S" }
  const { tree } = await renderMarkdown(
    "index",
    "[[Note#h]] [a `label`](Gone) [[Gone]] [[Twice]] [w](https://a.org) [m](mailto:a@b.org) " +
      "[h](#x) [[Mehr ü]] ![](no.png) ![[Missing]]",
    { index, base: "/S" },
  )
  const targets = brokenLinks(tree, check)
  assert.deepEqual(targets, ["Gone", "Twice", "Mehr-ü", "no.png", "Missing"])
  assert.equal(
    describeBroken("index.md", targets.slice(0, 2), index),
    "index.md: Gone, Twice (2 files have this name: give the path)",
  )
  markBrokenLinks(tree, check, "not here")
  const html = toHtmlString(tree)
  assert.match(html, /<a href="\/S\/Note#h"/)
  assert.match(html, /<span class="broken-link" title="not here">a <code>label<\/code><\/span>/)
  assert.match(html, /<img src="\/S\/no.png"/)
  assert.deepEqual(
    [...html.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]),
    ["/S/Note#h", "https://a.org", "mailto:a@b.org", "#x"],
  )
})
