import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, test } from "node:test"
import { createPipeline, renderMarkdown, renderNote, toHtmlString } from "../src/lib/markdown"
import { slugIndex } from "../src/lib/path"
import { datesOf, gitDates } from "../src/lib/transformers/dates"
import { mathEngines } from "../src/lib/transformers/math"
import { ofmText } from "../src/lib/transformers/ofm"
import { expandTransclusions } from "../src/lib/transformers/transclude"

const slugs = ["index", "Note", "Note-zh", "a/Deep-Note", "a/index", "Other", "img/pic.png"]
const index = slugIndex(slugs)
const ctx = { index, base: "/S" }
const render = (body: string, slug = "a/Deep-Note") =>
  renderMarkdown(slug, body, ctx).then((r) => r.html)

describe("the markdown pipeline", () => {
  test("wikilinks, with labels, headings and paths", async () => {
    assert.equal(
      await render("[[Note]]"),
      '<p><a href="/S/Note" class="internal" data-slug="Note">Note</a></p>',
    )
    assert.equal(
      await render("[[Note|a label]]"),
      '<p><a href="/S/Note" class="internal alias" data-slug="Note">a label</a></p>',
    )
    assert.equal(
      await render("[[Note#A Heading]]"),
      '<p><a href="/S/Note#a-heading" class="internal alias" data-slug="Note">A Heading</a></p>',
    )
    // pretty links: a path shows its last segment; as in Quartz, the label differs from the
    // percent-encoded target, hence "alias"
    assert.equal(
      await render("[[a/Deep Note]]", "Note"),
      '<p><a href="/S/a/Deep-Note" class="internal alias" data-slug="a/Deep-Note">Deep Note</a></p>',
    )
    assert.match(
      await render("[[a/]]", "Note"),
      /href="\/S\/a\/" class="internal" data-slug="a\/index"/,
    )
  })

  test("code stays as it is written", async () => {
    const source = "> [!note] T\n> [[Note#A B]] %% c %%\n\n[[Note#^x]]"
    for (const [before, after] of [
      ["````markdown\n", "\n````"],
      ["~~~\n", "\n~~~"],
      ["- ```\n", "\n  ```"],
    ])
      assert.equal(ofmText(before + source + after), before + source + after)
    assert.equal(
      ofmText("> ```mermaid\n> %%{init: {}}%%\n> ```"),
      "> ```mermaid\n> %%{init: {}}%%\n> ```",
    )
    assert.equal(ofmText("`[[Note#A]]` and ``%% ` %%``"), "`[[Note#A]]` and ``%% ` %%``")
    // around it nothing changes
    assert.equal(ofmText("a %% `b` %% c `%%` d %% e %%"), "a  c `%%` d ")
    assert.equal(ofmText("```\n```\n%% c %%\n```\n%%\n```"), "```\n```\n\n```\n%%\n```")
    assert.equal(ofmText("a \\` %% c %% `"), "a \\`  `")
    // a lone backtick reaches no further than its paragraph
    assert.equal(ofmText("a ` b\n\n%% c %%\n\n`"), "a ` b\n\n\n\n`")
    assert.match(await render("| a |\n|---|\n| `[[Note|b]]` |\n"), /<code>\[\[Note\|b\]\]<\/code>/)
  })

  test("a Typst formula that fails is reported", async () => {
    const { messages } = await renderMarkdown("Note", "```typst\nfrac(1\n```", ctx)
    assert.deepEqual(messages, ["Typst could not render a formula"])
  })

  test("the text of a tabs block has links, its code has none", () => {
    assert.equal(
      ofmText("````tabs\ntab: A\n[[Note#B]]\n```md\n[[Note#B]]\n```\n````"),
      "````tabs\ntab: A\n[[Note#b|B]]\n```md\n[[Note#B]]\n```\n````",
    )
  })

  test("a label with math or code is parsed as markdown", async () => {
    assert.match(
      await render("[[Note|`code`]]"),
      /<a href="\/S\/Note"[^>]*><code>code<\/code><\/a>/,
    )
    assert.match(await render("[[Note|$x$]]"), /<a href="\/S\/Note"[^>]*><span class="katex"[^>]*>/)
  })

  test("math is parsed before wikilinks and links", async () => {
    const html = await render("$[[p,q,q]]$ and $[F, G](a)$")
    assert.doesNotMatch(html, /<a /)
    assert.equal(html.match(/class="katex"/g)?.length, 2)
  })

  test("wikilinks in tables keep their labels; tables scroll in a container", async () => {
    const html = await render("| x |\n|---|\n| [[Note|label]] |\n")
    assert.match(html, /^<div class="table-container"><table>/)
    assert.match(
      html,
      /<td><a href="\/S\/Note" class="internal alias" data-slug="Note">label<\/a><\/td>/,
    )
  })

  test("a column's alignment is a style", async () => {
    const html = await render("| a | b |\n|--:|:-:|\n| 1 | 2 |\n")
    assert.match(html, /<th style="text-align:right">a<\/th>/)
    assert.match(html, /<td style="text-align:center">2<\/td>/)
  })

  test("markdown links, images and embeds resolve like wikilinks", async () => {
    assert.equal(
      await render("[text](Other)"),
      '<p><a href="/S/Other" class="internal alias" data-slug="Other">text</a></p>',
    )
    assert.equal(
      await render("![[pic.png|200]]"),
      '<p><img src="/S/img/pic.png" width="200" height="auto" alt=""></p>',
    )
    assert.match(await render("![[doc.pdf]]"), /<iframe src="\/S\/doc.pdf" class="pdf">/)
  })

  test("external links get their icon; anchors and code are left alone", async () => {
    const html = await render("[x](https://example.org) [y](#here) `[[Note]]`")
    assert.match(
      html,
      /^<p><a href="https:\/\/example.org" class="external">x<svg [^>]*class="external-icon"/,
    )
    assert.match(
      html,
      /<a href="#here" class="internal alias">y<\/a> <code>\[\[Note\]\]<\/code><\/p>$/,
    )
  })

  test("inline tags link to their tag page and join the frontmatter's", async () => {
    // as in Quartz, pretty links shorten a nested tag's label to its last segment
    const r = await renderMarkdown("a/Deep-Note", "#theorem #a/b #123 x#no", ctx, { tags: ["t"] })
    assert.equal(
      r.html,
      '<p><a href="/S/tags/theorem" class="tag-link internal alias" data-slug="tags/theorem">theorem</a> <a href="/S/tags/a/b" class="tag-link internal alias" data-slug="tags/a/b">b</a> #123 x#no</p>',
    )
    assert.deepEqual(r.tags, ["t", "theorem", "a/b"])
  })

  test("comments, highlights, arrows and smart quotes", async () => {
    assert.equal(
      await render('a %%hidden%% ==b== -> "c"'),
      '<p>a  <span class="text-highlight">b</span> <span>→</span> “c”</p>',
    )
  })

  test("a highlight holds formulas, links and =, and begins and ends without a space", async () => {
    const marks = async (md: string) =>
      [...(await render(md)).matchAll(/<span class="text-highlight">(.*?)<\/span>/gs)].map(
        (m) => m[1],
      )
    assert.match(
      await render("==$a = b$=="),
      /^<p><span class="text-highlight"><span class="katex"[^>]*>/,
    )
    assert.match(
      await render("x ==a < $b$ c=d== y"),
      /^<p>x <span class="text-highlight">a &#x3C; <span class="katex"[^>]*>.*<\/span> c=d<\/span> y<\/p>$/,
    )
    assert.match((await marks("==[[Note|x]]== y"))[0], /^<a [^>]*>x<\/a>$/)
    assert.deepEqual(await marks("a == b, c == d; `==x==` ==== x ==> y ==> z, a ==b"), [])
    assert.deepEqual(await marks("**==a==** then ==b\nc==."), ["a", "b\nc"])
    assert.match(await render("**==a==** b"), /<strong><span class="text-highlight">a<\/span>/)
  })

  test("callouts, with a title, folding and content", async () => {
    const html = await render("> [!warning]- Careful\n> body\n>\n> more")
    assert.match(
      html,
      /^<details class="callout warning is-collapsible" data-callout="warning" data-callout-fold="true">\n<summary class="callout-title">/,
    )
    assert.match(html, /<div class="callout-title-inner"><p>Careful <\/p><\/div>/)
    assert.match(await render("> [!note]+ Open\n> body"), /^<details class="[^"]*" open/)
    assert.match(
      await render("> [!note] Fixed\n> body"),
      /^<blockquote [^>]*>\n<div class="callout-title">/,
    )
    assert.match(html, /<div class="callout-content">\n<p>body<\/p>\n<p>more<\/p>\n<\/div>/)
    assert.match(await render("> [!important]\n> x"), /class="callout tip"[^>]*>.*Important/s)
  })

  test("tabs: a panel per tab, code highlighted, text parsed", async () => {
    const html = await render(
      "````tabs\ntab: Julia\n```julia\nx = 1\n```\nSee [[Note]].\ntab: Rust\n```rust\nlet x = 1;\n```\n````",
    )
    assert.match(
      html,
      /<button type="button" role="tab" aria-selected="true" class="tab-button active" data-tab="0">Julia<\/button><button type="button" role="tab" aria-selected="false" class="tab-button" data-tab="1">Rust<\/button>/,
    )
    assert.equal(html.match(/data-rehype-pretty-code-figure/g)?.length, 2)
    assert.match(html, /<a href="\/S\/Note" class="internal" data-slug="Note">Note<\/a>/)
  })

  test("headings get ids and anchors; the title heading is dropped; the table of contents", async () => {
    const r = await renderMarkdown(
      "a/Deep-Note",
      "# Deep Note\n\n## One\n\n### Two\n\n## One",
      ctx,
      {
        title: "Deep Note",
      },
    )
    assert.doesNotMatch(r.html, /<h1/)
    assert.match(
      r.html,
      /<h2 id="one">One<a role="anchor" aria-hidden="true" tabindex="-1" data-no-popover="true" href="#one" class="internal">/,
    )
    assert.match(r.html, /<h2 id="one-1">/)
    assert.deepEqual(r.toc, [
      { depth: 0, text: "One", slug: "one" },
      { depth: 1, text: "Two", slug: "two" },
      { depth: 0, text: "One", slug: "one-1" },
    ])
  })

  test("block ids", async () => {
    const r = await renderMarkdown("a/Deep-Note", "A claim. ^claim\n\n- item ^it", ctx)
    assert.match(r.html, /<p id="claim">A claim. <\/p>/)
    assert.match(r.html, /<li id="it">item <\/li>/)
    assert.deepEqual(Object.keys(r.blocks), ["claim", "it"])
  })

  test("video and YouTube", async () => {
    const html = await render("![](clip.mp4)\n\n![](https://youtu.be/dQw4w9WgXcQ)")
    assert.match(html, /<video controls src="\/S\/clip.mp4"><\/video>/)
    assert.match(
      html,
      /<iframe class="external-embed youtube"[^>]*src="https:\/\/www.youtube.com\/embed\/dQw4w9WgXcQ"/,
    )
  })

  test("Mermaid is drawn at build time; what does not parse stays as written", async () => {
    const r = await renderMarkdown("Other", "```mermaid\ngraph LR\n  A[One] -->|to| B\n```", ctx)
    assert.match(
      r.html,
      /^<figure class="diagram"><svg [^>]*class="mermaid[^>]*>.*One.*<\/svg><\/figure>$/s,
    )
    assert.deepEqual([r.features, r.messages], [["mermaid"], []])
    // the search finds a diagram's source
    assert.match(r.text, /A\[One\]/)

    const broken = await renderMarkdown("Other", "```mermaid\nflowchart LR\n  A[One --> \n```", ctx)
    assert.match(broken.html, /<pre><code class="mermaid">flowchart LR/)
    assert.equal(broken.messages.length, 1)
    assert.deepEqual(broken.features, ["code"])
  })

  test("the description: the frontmatter's, else the first sentences", async () => {
    const long = "First sentence here. " + "Second sentence is rather long. ".repeat(8)
    const r = await renderMarkdown("Other", long, ctx)
    assert.equal(
      r.description,
      "First sentence here. Second sentence is rather long. Second sentence is rather long. Second sentence is rather long. Second sentence is rather long.",
    )
    const s = await renderMarkdown("Other", "text", ctx, { description: "Given & https://x.org/a" })
    assert.equal(s.description, "Given & x.org/a")
  })

  test("the features a page uses", async () => {
    const r = await renderMarkdown("Other", "$x$ and\n\n```sh\nls\n```\n\n> [!note]\n> n", ctx)
    assert.deepEqual(r.features, ["callouts", "code", "highlighting", "katex"])
    const features = async (note: string) => (await renderMarkdown("Other", note, ctx)).features
    // a block without a language is not highlighted, but it is one
    assert.deepEqual(await features("```\nls\n```"), ["code"])
    assert.deepEqual(await features("Call `f(x){:ts}`."), ["highlighting"])
    assert.deepEqual(await features("Call `f(x)`."), [])
    assert.deepEqual(await features("$$\nx\n$$"), ["katex"])
  })

  test("a page pins its math engine; a site's chain", async () => {
    assert.deepEqual(mathEngines(["typst", "LaTeX"]), ["typst", "katex"])
    assert.throws(() => mathEngines("asciimath"))
    const r = await renderMarkdown("Other", "$x$", { ...ctx, math: ["katex"] }, { math: "mathjax" })
    assert.deepEqual(r.features, ["mathjax"])
    assert.match(r.html, /<mjx-container/)
  })

  test("a translation points its links at translations and drops its title's suffix", async () => {
    const pipeline = createPipeline(ctx)
    const r = await renderNote(pipeline, {
      slug: "Note-zh",
      file: "Note.zh.md",
      frontmatter: { title: "Note.zh" },
      body: "[[Note#h]] [[Other]]",
    })
    assert.equal(r.title, "Note")
    assert.equal(r.frontmatter.lang, "zh")
    assert.deepEqual(r.translation, { lang: "zh", original: "Note" })
    assert.match(toHtmlString(r.tree), /href="\/S\/Note-zh#h"[^>]*data-slug="Note-zh"/)
    assert.deepEqual(r.links.sort(), ["/S/Note-zh", "/S/Other"])
    const o = await renderNote(pipeline, {
      slug: "Note",
      file: "Note.md",
      frontmatter: { title: "Note" },
      body: "x",
    })
    assert.deepEqual(o.translations, { zh: "Note-zh" })
    // a translation knows the others too
    assert.deepEqual(r.translations, { zh: "Note-zh" })
  })

  test("embeds of notes, sections and blocks are expanded", async () => {
    const pipeline = createPipeline(ctx)
    const note = (slug: string, body: string) =>
      renderNote(pipeline, { slug, file: slug + ".md", frontmatter: { title: slug }, body })
    const other = await note("Other", "Intro.\n\n## Part\n\nIn part. ^b\n\n## Next\n\nafter")
    const page = await note("Note", "![[Other]]\n\n![[Other#Part]]\n\n![[Other#^b]]")
    assert.deepEqual(page.features, ["transclusion"])
    expandTransclusions(
      page.tree,
      "Note",
      (s) => (s === "Other" ? other : undefined),
      () => {},
    )
    const html = toHtmlString(page.tree)
    assert.match(html, /<blockquote class="transclude"[^>]*><h1>Other<\/h1>/)
    assert.equal(html.match(/In part/g)?.length, 3, "as a whole, in its section and as a block")
    assert.doesNotMatch(html, /Circular/)
  })

  test("the targets of a note's links are collected", async () => {
    const r = await renderMarkdown("Note", "[[Other]] [[a/Deep Note#h]] ![[pic.png]]", {
      index,
      base: "",
    })
    assert.deepEqual(r.links, ["/Other", "/a/Deep-Note", "/img/pic.png"])
  })
})

describe("dates", () => {
  test("git: the last commit that changed a file, not the first", () => {
    const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "dates-")))
    const git = (date: string, ...args: string[]) =>
      execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@t", ...args], {
        env: { ...process.env, GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date },
      })
    const commit = (day: string, ...files: string[]) => {
      for (const f of files) fs.writeFileSync(path.join(dir, f), day)
      git(`${day}T12:00:00Z`, "add", "-A")
      git(`${day}T12:00:00Z`, "-c", "commit.gpgsign=false", "commit", "-qm", day)
    }
    git("2026-01-01T12:00:00Z", "init", "-q")
    commit("2026-01-01", "Édited.md", "untouched.md")
    commit("2026-01-02", "Édited.md")
    commit("2026-01-03", "Édited.md")
    // a merge that adds a file dates it, and not the files its branch changed
    git("2026-01-04T12:00:00Z", "checkout", "-qb", "side")
    commit("2026-01-04", "branch.md")
    git("2026-01-05T12:00:00Z", "checkout", "-q", "-")
    git("2026-01-05T12:00:00Z", "merge", "-q", "--no-ff", "--no-commit", "side")
    commit("2026-01-05", "merged.md")
    const dates = gitDates(dir)!
    const day = (f: string) => new Date(dates.get(path.join(dir, f))!).toISOString().slice(0, 10)
    assert.equal(day("Édited.md"), "2026-01-03")
    assert.equal(day("untouched.md"), "2026-01-01")
    assert.equal(day("branch.md"), "2026-01-04")
    assert.equal(day("merged.md"), "2026-01-05")
    fs.rmSync(dir, { recursive: true })
  })

  test("git: a note in a linked folder has the date of the file it leads to", () => {
    const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "dates-")))
    for (const d of ["vault", "other"]) fs.mkdirSync(path.join(dir, d))
    fs.writeFileSync(path.join(dir, "other", "n.md"), "")
    fs.symlinkSync("../other", path.join(dir, "vault", "linked"))
    const git = new Map([[path.join(dir, "other", "n.md"), Date.UTC(2026, 0, 2)]])
    const linked = path.join(dir, "vault", "linked", "n.md")
    const d = datesOf("linked/n.md", linked, {}, ["frontmatter", "git", "filesystem"], git)
    assert.equal(d.modified.toISOString(), "2026-01-02T00:00:00.000Z")
    fs.rmSync(dir, { recursive: true })
  })

  test("from the sources in order", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dates-"))
    const file = path.join(fs.realpathSync(dir), "n.md")
    fs.writeFileSync(file, "")
    const git = new Map([[file, Date.UTC(2026, 0, 2)]])
    const d = datesOf(
      "n.md",
      file,
      { date: "2026-01-01" },
      ["frontmatter", "git", "filesystem"],
      git,
    )
    assert.equal(d.created.getTime(), new Date("2026-01-01T00:00:00").getTime())
    assert.equal(d.modified.getTime(), d.created.getTime(), "modified defaults to created")
    const g = datesOf("n.md", file, {}, ["frontmatter", "git"], git)
    assert.equal(g.modified.toISOString(), "2026-01-02T00:00:00.000Z")
    const warnings: string[] = []
    datesOf("n.md", file, { created: "soon" }, ["frontmatter"], undefined, (m) => warnings.push(m))
    assert.equal(warnings.length, 2, "created, and modified, which defaults to it")
    fs.rmSync(dir, { recursive: true })
  })
})

test("comments in code have the contrast that small text needs", async () => {
  const { tree } = await renderMarkdown("N", "```python\nx = 1  # one\n```", {
    index: slugIndex(["N"]),
    base: "",
  })
  const html = toHtmlString(tree)
  assert.match(html, /--shiki-light:#616A74;--shiki-dark:#7D8590/)
  assert.doesNotMatch(html, /#6A737D/)
})
