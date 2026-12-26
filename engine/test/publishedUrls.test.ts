import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { sitemap, type FeedNote } from "../src/lib/feeds"
import {
  describeLost,
  filesOfSitemap,
  gateOf,
  lostSince,
  previousUrls,
  urlsOf,
} from "../src/lib/publishedUrls"

const none = { addedPaths: [], removedPaths: [] }
const complete = (files: string[]) => ({ files, complete: true })

test("a URL is lost if nothing answers it any more", () => {
  const before = complete([
    "index.html",
    "Note.html",
    "a/index.html",
    "a/Gone.html",
    "pic.png",
    "b/c/One.html",
    "tags/x.html",
  ])
  // Note is a folder's page now, a/Gone an alias
  const files = new Set(["index.html", "Note/index.html", "a/index.html", "a/Gone.html"])
  const lost = lostSince(before, files, [], none)
  assert.deepEqual(lost, { urls: ["pic.png", "b/c/One"], tags: ["tags/x"], symbols: [], links: [] })
  assert.match(
    describeLost(lost)!,
    /^Published URLs that would be gone \(2\):\n {3}pic.png\n {3}b\/c\/One\n/,
  )

  // the page of a renamed function stops no build of a site with code
  const code = { repo: "https://github.com/o/r", sources: [] }
  const renamed = lostSince(complete(["code/Len/old.html"]), files, [], { ...none, code })
  assert.deepEqual([renamed.symbols, describeLost(renamed)], [["code/Len/old"], undefined])
  assert.deepEqual(lostSince(complete(["code/a.html"]), files, [], none).urls, ["code/a"])

  const allowed = { addedPaths: ["pic.png"], removedPaths: ["b/"] }
  assert.equal(describeLost(lostSince(before, files, [], allowed)), undefined)
})

test("links by a name that a second file has got are reported, others are not", () => {
  const files = new Set(["a/Twice.html", "b/Twice.html", "c/Old.html", "d/Old.html"])
  const ambiguous = [
    { file: "x.md", target: "Twice", slugs: ["a/Twice", "b/Twice"] },
    { file: "z.md", target: "Twice", slugs: ["a/Twice", "b/Twice"] },
    { file: "y.md", target: "Old", slugs: ["c/Old", "d/Old"] },
  ]
  const before = ["a/Twice.html", "c/Old.html", "d/Old.html"]
  assert.deepEqual(lostSince(complete(before), files, ambiguous, none).links, [
    "a/Twice shares its name with b/Twice; linked in x.md, z.md",
  ])
  // a sitemap leaves out redirects and translations, so it cannot tell
  assert.deepEqual(lostSince({ files: before, complete: false }, files, ambiguous, none).links, [])
})

test("a sitemap gives the files of its notes", () => {
  const ids = ["index", "a/index", "a/Größe-&-'x'", "b/Note"]
  const dates = { created: "", modified: "", published: "" }
  const notes = ids.map((id) => ({ id, data: { title: id, dates } }) as unknown as FeedNote)
  for (const [baseUrl, base] of [
    ["x.org", ""],
    ["x.org/S", "/S"],
  ]) {
    const xml = sitemap(notes, { baseUrl, defaultDateType: "created", pageTitle: "" })
    assert.deepEqual(filesOfSitemap(xml, base).sort(), ids.map((id) => id + ".html").sort())
  }
})

test("the list leaves out static files", () => {
  assert.deepEqual(urlsOf(new Set(["b.html", "static/icon.png", "a.html"])), ["a.html", "b.html"])
})

test("CI fails on the default branch and pull requests to it, and warns on others", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "event-"))
  const GITHUB_EVENT_PATH = path.join(dir, "event.json")
  fs.writeFileSync(GITHUB_EVENT_PATH, JSON.stringify({ repository: { default_branch: "main" } }))
  const ci = { GITHUB_ACTIONS: "true", GITHUB_EVENT_PATH, GITHUB_REF_NAME: "main" }
  try {
    assert.equal(gateOf({}), "off")
    assert.equal(gateOf(ci), "fail")
    assert.equal(gateOf({ ...ci, GITHUB_REF_NAME: "7/merge", GITHUB_BASE_REF: "main" }), "fail")
    assert.equal(gateOf({ ...ci, GITHUB_REF_NAME: "7/merge", GITHUB_BASE_REF: "dev" }), "warn")
    assert.equal(gateOf({ ...ci, GITHUB_REF_NAME: "dev" }), "warn")
    assert.equal(gateOf({ ...ci, SITE_BASEURL: "x.org/preview" }), "off")
    assert.equal(gateOf({ ...ci, ICOSAHEDRITE_URLS: "off" }), "off")
    assert.throws(() => gateOf({ ICOSAHEDRITE_URLS: "no" }))
  } finally {
    fs.rmSync(dir, { recursive: true })
  }
})

test("the live site's list is read, else its sitemap, else there is no site yet", async (t) => {
  const live: Record<string, string> = {}
  t.mock.method(globalThis, "fetch", async (url: string) =>
    url in live ? new Response(live[url]) : new Response("", { status: 404 }),
  )
  assert.equal(await previousUrls("x.org/S"), undefined)
  live["https://x.org/S/sitemap.xml"] = "<loc>https://x.org/S/a/</loc>"
  assert.deepEqual(await previousUrls("x.org/S"), { files: ["a/index.html"], complete: false })
  live["https://x.org/S/static/urls.json"] = '["b.html"]'
  assert.deepEqual(await previousUrls("x.org/S"), complete(["b.html"]))
})
