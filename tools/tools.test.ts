import test, { describe } from "node:test"
import assert from "node:assert"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import {
  candidates,
  compare,
  firstDifference,
  importsOf,
  readPage,
  resolveLink,
  sampleKinds,
  urlOf,
  weighStatic,
} from "./parity"
import type { BrowserLoad, SiteWeight } from "./parity"
import { otherPagesBudget, overBudget, scriptAndDataBudget } from "./budget"
import { siteOptions } from "../engine/src/lib/site"
import { ignorePatternsOf, scan, splitCode, surveyNote, SiteSurvey } from "./survey"

describe("parity: URLs and links", () => {
  test("files map to the URLs they are served at", () => {
    assert.strictEqual(urlOf("index.html"), "")
    assert.strictEqual(urlOf("a/index.html"), "a/")
    assert.strictEqual(urlOf("a/Note-Name.html"), "a/Note-Name")
    assert.deepStrictEqual(candidates("a/b"), ["a/b", "a/b.html", "a/b/index.html"])
    assert.deepStrictEqual(candidates("a/"), ["a/index.html"])
  })

  test("links resolve from the page's folder", () => {
    assert.strictEqual(resolveLink("a/b", "./c"), "a/c")
    assert.strictEqual(resolveLink("a/b", "../c#h"), "c")
    assert.strictEqual(resolveLink("a/", "./c"), "a/c")
    assert.strictEqual(resolveLink("", "./tags/x/"), "tags/x/")
    assert.strictEqual(resolveLink("a/b", "./Caf%C3%A9"), "a/Café")
    assert.strictEqual(resolveLink("a/b", "https://mathstruct.org/x"), null)
    assert.strictEqual(resolveLink("a/b", "#top"), null)
  })

  test("absolute links resolve against the site's base path", () => {
    const sophia = { base: "/Sophia/", external: [] }
    assert.strictEqual(resolveLink("a/b", "/Sophia/c", sophia), "c")
    assert.strictEqual(resolveLink("404", "/Sophia", sophia), "")
    assert.strictEqual(resolveLink("a/b", "/Moonkale/c", sophia), null)
    const org = { base: "/", external: ["/Sophia/"] }
    assert.strictEqual(resolveLink("", "/about", org), "about")
    assert.strictEqual(resolveLink("", "/Sophia/", org), null)
  })

  test("a page's title, resources and redirect are read", () => {
    const p = readPage(
      "a/b.html",
      `<html><head><title>T</title><meta http-equiv="refresh" content="0; url=../c">
       <script src="../postscript.js"></script><script>let x = 1</script>
       <link rel="stylesheet" href="../index.css"><link rel="stylesheet" href="https://cdn.example/k.css">
       </head><body><a href="./d">d</a></body></html>`,
    )
    assert.strictEqual(p.title, "T")
    assert.strictEqual(p.redirect, "../c")
    assert.deepStrictEqual(p.scripts, ["postscript.js"])
    assert.deepStrictEqual(p.styles, ["index.css"])
    assert.deepStrictEqual(p.external, ["https://cdn.example/k.css"])
    assert.deepStrictEqual(p.links, ["./d"])
  })

  test("a folder page's links are checked from both of its URLs", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "parity-"))
    fs.mkdirSync(path.join(tmp, "g", "f"), { recursive: true })
    fs.mkdirSync(path.join(tmp, "tags"))
    fs.writeFileSync(path.join(tmp, "tags", "t.html"), "<title>t</title>")
    // written for the URL g/f (no slash): ../tags/t is right there, wrong from g/f/
    fs.writeFileSync(path.join(tmp, "g", "f", "index.html"), '<a href="../tags/t">t</a>')
    assert.deepStrictEqual(weighStatic(tmp, "t").broken, [{ from: "g/f/", href: "../tags/t" }])
    fs.rmSync(tmp, { recursive: true })
  })

  test("two builds are compared by URL, title and broken links", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "parity-"))
    const write = (root: string, files: Record<string, string>) => {
      for (const [f, html] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(tmp, root, f)), { recursive: true })
        fs.writeFileSync(path.join(tmp, root, f), html)
      }
    }
    const page = (title: string, links: string[] = []) =>
      `<title>${title}</title>${links.map((l) => `<a href="${l}">x</a>`).join("")}`
    write("old", {
      "index.html": page("Home", ["./a", "./b/"]),
      "a.html": page("A"),
      "b/index.html": page("B", ["../gone"]),
      "c.html": page("C"),
    })
    write("new", {
      "index.html": page("Home", ["./a", "./b/", "./missing"]),
      "a/index.html": page("A"),
      "b/index.html": page("B!"),
      "d.html": page("D"),
    })
    const old = weighStatic(path.join(tmp, "old"), "old")
    const neu = weighStatic(path.join(tmp, "new"), "new")
    // the folder page b/ is also served at b, where ../gone leaves the site's root and is
    // checked as /gone, still missing
    assert.deepStrictEqual(old.broken, [
      { from: "b/", href: "../gone" },
      { from: "b", href: "../gone" },
    ])
    const c = compare(old, neu)
    // a.html became a/index.html: the URL `a` still answers, but as `a/` it is a new page
    assert.deepStrictEqual(c.missing, ["c"])
    assert.deepStrictEqual(c.added, ["a/index", "d"])
    assert.deepStrictEqual(c.retitled, [{ url: "b/index", old: "B", new: "B!" }])
    assert.deepStrictEqual(c.newlyBroken, [{ from: "", href: "./missing" }])
    assert.deepStrictEqual(c.fixed, [
      { from: "b/", href: "../gone" },
      { from: "b", href: "../gone" },
    ])
    assert.deepStrictEqual(c.relinked, [])
    fs.rmSync(tmp, { recursive: true })
  })

  test("content links are compared by target, however they are written", () => {
    const root = { base: "/S/", external: [] }
    const article = (links: string[]) =>
      `<nav><a href="./nav">n</a></nav><article>${links.map((l) => `<a href="${l}">x</a>`).join("")}</article>`
    const page = (file: string, links: string[]) => readPage(file, article(links), root)
    // relative (Quartz) and root-relative (the new engine) links to the same targets
    const old = readPage(
      "a/b.html",
      article(["../c", "./d#h", "../e/", "https://x.org", "../c"]),
      root,
    )
    assert.deepStrictEqual(old.contentLinks, ["c", "a/d", "e/", "c"])
    const same = page("a/b.html", ["/S/c", "/S/a/d", "/S/e/", "/S/c"])
    const other = page("a/b.html", ["/S/c", "/S/a/d", "/S/f"])
    const site = (pages: ReturnType<typeof readPage>[]): SiteWeight => ({
      name: "",
      dir: "",
      root,
      pages,
      assets: {},
      files: [],
      broken: [],
    })
    assert.deepStrictEqual(compare(site([old]), site([same])).relinked, [])
    // the same broken target, written two ways, is neither newly broken nor fixed
    const brokenOld = { ...site([old]), broken: [{ from: "a/b", href: "../gone" }] }
    const brokenNew = { ...site([same]), broken: [{ from: "a/b", href: "/S/gone" }] }
    assert.deepStrictEqual(compare(brokenOld, brokenNew).newlyBroken, [])
    assert.deepStrictEqual(compare(brokenOld, brokenNew).fixed, [])
    assert.deepStrictEqual(compare(site([old]), site([other])).relinked, [
      { url: "a/b", lost: ["e/", "c"], gained: ["f"] },
    ])
  })
})

describe("the size budget", () => {
  test("a script's imports are those it cannot run without", () => {
    const code =
      `import{t as e}from"./dom.js";import"./b.js";import * as d from "/S/c.js"\n` +
      `export{x as y}from'./d.js';export{e as z};const l=()=>import("./later.js");import x from "npm"`
    assert.deepStrictEqual(importsOf(code), ["./dom.js", "./b.js", "/S/c.js", "./d.js"])
  })

  /** a site of the new engine's kind below /S/, built from its files */
  const weigh = (files: Record<string, string>) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "budget-"))
    for (const [f, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true })
      fs.writeFileSync(path.join(tmp, f), text)
    }
    const site = weighStatic(tmp, "S", { base: "/S/", external: [] })
    fs.rmSync(tmp, { recursive: true })
    return site
  }
  const ours = '<meta name="generator" content="icosahedrite">'
  const script = (f: string) => `<script type="module" src="/S/${f}"></script>`
  const style = (f: string) => `<link rel="stylesheet" href="/S/${f}">`
  // does not compress to less than its length in bytes / 2
  const large = Array.from({ length: scriptAndDataBudget }, (_, i) =>
    Math.imul(i + 1, 2654435761).toString(36),
  ).join()

  test("scripts count with their imports, against the budget", () => {
    const site = weigh({
      "a.html": ours + script("a.js"),
      "b.html": ours + script("b.js"),
      "c.html": script("gone.js"),
      "a.js": 'import"./shared.js"',
      "b.js": 'import("./shared.js")',
      "shared.js": `"${large}"`,
    })
    assert.deepStrictEqual(site.pages[0].scripts, ["a.js", "shared.js"])
    const over = overBudget(site)
    assert.deepStrictEqual(
      over.map((o) => o.url),
      ["a", "c"],
    )
    assert.match(over[0].what, /KB of script$/)
    assert.strictEqual(over[1].what, "gone.js is not in the build")
  })

  test("a feature's files are on the pages that use it, and only there", () => {
    const formula = '<article><span class="katex">x</span></article>'
    const site = weigh({
      "good.html": style("katex.min.X.css") + formula,
      "plain.html": style("katex.min.X.css") + "<article>x</article>",
      "bare.html": formula,
      "inline.html": style("code.X.css") + "<article><code data-language='ts'>x</code></article>",
      "katex.min.X.css": "",
      "code.X.css": "",
    })
    assert.deepStrictEqual(overBudget(site), [
      { url: "bare", what: "has KaTeX, but not its files" },
      { url: "plain", what: "has no KaTeX, but loads katex.min.X.css" },
    ])
    // a page of each kind: the largest of those with the same files
    assert.deepStrictEqual(
      sampleKinds(site.pages).map((p) => p.url),
      ["bare", "good", "inline"],
    )
  })

  test("what a page requests before it is used", () => {
    const site = weigh({ "a.html": ours + "<article>x</article>" })
    const request = (url: string, type: string, gzip = 1, status = 200) => ({
      url,
      type,
      status,
      bytes: gzip,
      gzip,
    })
    const load = (...requests: BrowserLoad["requests"]): SiteWeight => ({
      ...site,
      browser: [{ url: "a", requests, local: {}, externalHosts: [], failed: [] }],
    })
    const what = (...requests: BrowserLoad["requests"]) =>
      overBudget(load(...requests)).map((o) => o.what)
    const half = scriptAndDataBudget / 2
    assert.deepStrictEqual(what(request("a", "document", 1e6), request("x.js", "script", half)), [])
    assert.deepStrictEqual(
      what(request("x.js", "script", half), request("x.json", "fetch", half + 1)),
      ["in the browser: 10.0 KB of script and data"],
    )
    // a page the engine did not build has more room
    delete site.pages[0].generator
    const most = request("x.js", "script", otherPagesBudget)
    assert.deepStrictEqual(what(most), [])
    assert.strictEqual(what(most, request("y.js", "script", 1)).length, 1)
    assert.deepStrictEqual(
      what(
        request("static/graph.json", "fetch"),
        request("KaTeX_Main.woff2", "font"),
        request("x.js", "script", 0, 404),
        request("gone.png", "image", 0, 404),
        request("https://giscus.app/client.js", "script"),
      ),
      [
        "in the browser: loads static/graph.json before it is used",
        "in the browser: has no KaTeX, but loads KaTeX_Main.woff2",
        "in the browser: x.js answers 404",
      ],
    )
  })
})

describe("content comparison", () => {
  test("article text without whitespace, and elements by tag, class and id", () => {
    const root = { base: "/", external: [] }
    const site = (html: string): SiteWeight => ({
      name: "",
      dir: "",
      root,
      pages: [readPage("a.html", html, root)],
      assets: {},
      files: [],
      broken: [],
    })
    const old = site(
      '<h1>T</h1><article><p id="x">a b</p><table><tr><td>1</td></tr></table></article>',
    )
    const p = old.pages[0]
    assert.strictEqual(p.contentText, "a b1")
    assert.deepStrictEqual(p.contentMarks, {
      article: 1,
      p: 1,
      "#x": 1,
      table: 1,
      tbody: 1,
      tr: 1,
      td: 1,
    })
    // whitespace alone is no difference (Quartz drops it between table cells)
    const spaced = site(
      '<article><p id="x">a  b</p>\n<table><tr><td> 1</td></tr></table></article>',
    )
    assert.deepStrictEqual(compare(old, spaced).retexted, [])
    assert.deepStrictEqual(compare(old, spaced).reshaped, [])
    const changed = site('<article><p class="c">a c</p></article>')
    assert.deepStrictEqual(compare(old, changed).retexted, [{ url: "a", old: "ab1", new: "ac" }])
    assert.deepStrictEqual(compare(old, changed).reshaped, [
      { url: "a", marks: ["#x 1→0", "p.c 0→1", "table 1→0", "tbody 1→0", "td 1→0", "tr 1→0"] },
    ])
    assert.deepStrictEqual(firstDifference("abcdef", "abXdef", 1), ["bc", "bX"])
  })
})

describe("listings, redirects and files", () => {
  test("listing entries, their order, where redirects lead, and files beside the pages", () => {
    const root = { base: "/S/", external: [] }
    const li = (href: string) =>
      `<li class="section-li"><a href="${href}">x</a><a href="./tags/t">t</a></li>`
    const site = (list: string, redirect: string, files: string[] = []): SiteWeight => ({
      name: "",
      dir: "",
      root,
      pages: [
        readPage("a/index.html", `<ul>${list}</ul>`, root),
        readPage("old.html", `<meta http-equiv="refresh" content="0; url=${redirect}">`, root),
      ],
      assets: {},
      files,
      broken: [],
    })
    const old = site(li("./x") + li("./y/"), "./a/", ["old.html", "index.css", "b.png", "c.pdf"])
    assert.deepStrictEqual(old.pages[0].listing, ["a/x", "a/y/"])
    const same = compare(old, site(li("/S/a/x") + li("/S/a/y"), "/S/a", ["b.png"]))
    assert.deepStrictEqual([same.relisted, same.reordered, same.redirected], [[], [], []])
    assert.deepStrictEqual(same.filesMissing, ["c.pdf"])
    const turned = compare(old, site(li("/S/a/y") + li("/S/a/x"), "/S/b"))
    assert.deepStrictEqual(turned.relisted, [])
    assert.deepStrictEqual(turned.reordered, ["a/index"])
    assert.deepStrictEqual(turned.redirected, [{ url: "old", old: "a", new: "b" }])
    const other = compare(old, site(li("/S/a/x"), "/S/a"))
    assert.deepStrictEqual(other.relisted, [{ url: "a/index", lost: ["a/y"], gained: [] }])
  })
})

describe("survey", () => {
  const empty = (): SiteSurvey => ({
    name: "t",
    dir: "",
    notes: 0,
    noteBytes: 0,
    largestNote: { file: "", bytes: 0 },
    translations: {},
    features: {},
    fences: {},
    callouts: {},
    frontmatter: {},
    frontmatterErrors: [],
    attachments: {},
  })

  test("code is kept apart from text", () => {
    const { text, fences } = splitCode(
      "a [[x]]\n```tikz\n[[not]]\n```\nb `[[no]]` c\n~~~\n$$\n~~~\n",
    )
    assert.deepStrictEqual(fences, ["tikz", "(none)"])
    assert.ok(text.includes("[[x]]"))
    assert.ok(!text.includes("[[not]]") && !text.includes("[[no]]") && !text.includes("$$"))
  })

  test("a note's syntax and frontmatter are counted", () => {
    const s = empty()
    surveyNote(
      [
        "---",
        "title: T",
        "math: typst",
        "---",
        "#definition #open-problem",
        "",
        "See [[A]], [[B|b]], [[C#h]] and ![[img.png]]. Text with $x^2$ and a price of 5 $.",
        "",
        "> [!note]- Folded",
        "> body",
        "",
        "$$",
        "y",
        "$$",
        "",
        "==marked== %%hidden%% a footnote[^1] ^block-1",
        "",
        "| a | b |",
        "|---|---|",
        "| 1 | 2 |",
        "",
        "- [ ] task",
        "",
        "```typst",
        "$ #x $",
        "```",
      ].join("\n"),
      s,
      "n.md",
    )
    const f = (k: string) => s.features[Object.keys(s.features).find((n) => n.startsWith(k))!]
    assert.deepStrictEqual(s.frontmatter, { title: 1, math: 1 })
    assert.strictEqual(f("wikilinks").uses, 3)
    assert.strictEqual(f("… with a heading").uses, 1)
    assert.strictEqual(f("… with a label").uses, 1)
    assert.strictEqual(f("embeds").uses, 1)
    assert.strictEqual(f("inline tags").uses, 2)
    assert.strictEqual(f("inline math").uses, 1)
    assert.strictEqual(f("display math").uses, 1)
    assert.strictEqual(f("callouts").uses, 1)
    assert.strictEqual(f("… foldable").uses, 1)
    assert.strictEqual(f("highlights").uses, 1)
    assert.strictEqual(f("comments").uses, 1)
    assert.strictEqual(f("footnotes").uses, 1)
    assert.strictEqual(f("block ids").uses, 1)
    assert.strictEqual(f("tables").uses, 1)
    assert.strictEqual(f("task lists").uses, 1)
    assert.deepStrictEqual(s.fences, { typst: { files: 1, uses: 1 } })
    assert.deepStrictEqual(s.callouts, { note: 1 })
  })

  test("a folder is scanned with ignore patterns, translations and attachments", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "survey-"))
    fs.mkdirSync(path.join(tmp, "private"))
    fs.writeFileSync(path.join(tmp, "Note.md"), "x")
    fs.writeFileSync(path.join(tmp, "Note.zh.md"), "y")
    fs.writeFileSync(path.join(tmp, "private", "Secret.md"), "z")
    fs.writeFileSync(path.join(tmp, "fig.png"), "png")
    const s = await scan(tmp, "t", ["private"])
    assert.strictEqual(s.notes, 2)
    assert.deepStrictEqual(s.translations, { zh: 1 })
    assert.deepStrictEqual(s.attachments, { ".png": { files: 1, bytes: 3 } })
    fs.rmSync(tmp, { recursive: true })
  })

  test("ignore patterns are read from a config's text", () => {
    const cfg = `siteConfig({
      ignorePatterns: [
        // sources: "**/*.rs" is not a comment
        "**/*.rs", 'meta', /* old: "x" */
        "sophia/**/Cargo.lock",
      ],
    })`
    assert.deepStrictEqual(ignorePatternsOf(cfg), [
      "private",
      ".obsidian",
      ".tikz-cache",
      "**/*.rs",
      "meta",
      "sophia/**/Cargo.lock",
    ])
    assert.deepStrictEqual(ignorePatternsOf("siteConfig({})"), [
      "private",
      ".obsidian",
      ".tikz-cache",
    ])
    assert.throws(() => ignorePatternsOf("ignorePatterns: [...shared, 'x']"))
  })
})

describe("the sites' configurations for the new engine", () => {
  const dir = path.join(import.meta.dirname, "sites")
  for (const file of fs.readdirSync(dir)) {
    test(file, async () => {
      const options = siteOptions((await import(path.join(dir, file))).default)
      assert.match(options.baseUrl, /^mathstruct\.org/)
      // `tools/survey.ts` reads the patterns from the text
      const text = fs.readFileSync(path.join(dir, file), "utf8")
      assert.deepStrictEqual(ignorePatternsOf(text).slice(3), options.ignorePatterns)
    })
  }
})
