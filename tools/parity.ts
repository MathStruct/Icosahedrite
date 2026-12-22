/**
 * A2: the parity harness. Reads built sites (output folders) and reports what a reader would
 * notice between two builds: URLs that disappeared or appeared, broken internal links, changed
 * titles, and how many bytes a page downloads.
 *
 *   npx tsx tools/parity.ts weigh DIR [--name NAME] [--base /PATH/] [--external /PATH/]...
 *                                     [--browser N|kinds] [--out FILE.json]
 *   npx tsx tools/parity.ts compare OLD.json NEW.json        # two results of `weigh`; exit 2 if
 *                                                            # a URL or file went missing, a
 *                                                            # link broke, or a page's content
 *                                                            # links or a redirect changed
 *   npx tsx tools/parity.ts summary A.json B.json ...        # a markdown table, one row per site
 *
 * `--base` is the site's path on its domain (default `/`); `--external` names the paths of other
 * sites on the same domain, so that absolute links to them are not taken for broken links.
 *
 * `weigh` reads every HTML file. Static weight: the page's HTML plus the local scripts (with the
 * modules they import) and stylesheets it references, gzipped (level 9; GitHub Pages serves gzip).
 * Resources on other hosts are listed by host, without bytes. `--browser N` also loads N pages (the
 * front page and pages spread over the site) in Chromium from a local server, at the site's path,
 * and records every request the page makes until the network is idle, which catches what scripts
 * fetch (e.g. the content index). `--browser kinds` loads the front page and, of the pages that
 * reference the same scripts and stylesheets, the largest.
 * Requests to other hosts are recorded but may fail in a sandbox; their bytes are not counted.
 */
import fs from "node:fs"
import path from "node:path"
import zlib from "node:zlib"
import http from "node:http"
import { pathToFileURL } from "node:url"
import { createRequire } from "node:module"
import { fromHtml } from "hast-util-from-html"
import { toString } from "hast-util-to-string"
import type { Element, Root, RootContent } from "hast"

export interface Page {
  url: string
  title: string
  redirect?: string
  /** what built the page, from its `<meta name="generator">` */
  generator?: string
  htmlBytes: number
  htmlGzip: number
  scripts: string[]
  styles: string[]
  external: string[]
  links: string[]
  /** the internal links inside the page's first `<article>` (its content), resolved, in order */
  contentLinks: string[]
  /** the article's text, whitespace collapsed */
  contentText?: string
  /** the article's elements, counted by tag, by `tag.class` (`span.katex`, `div.callout`), by
   * id (`#id`) and, if highlighted, as `code[data-language]` */
  contentMarks?: Record<string, number>
  /** the pages its listings (`.section-li` of folder and tag pages) link to, in order */
  listing?: string[]
  inlineScriptBytes: number
}

export interface Asset {
  bytes: number
  gzip: number
}

export interface BrowserLoad {
  url: string
  requests: { url: string; type: string; status: number; bytes: number; gzip: number }[]
  local: Record<string, Asset>
  externalHosts: string[]
  failed: string[]
}

export interface SiteWeight {
  name: string
  dir: string
  root: SiteRoot
  pages: Page[]
  assets: Record<string, Asset>
  files: string[]
  broken: { from: string; href: string }[]
  browser?: BrowserLoad[]
}

const gz = (b: Buffer | string) => zlib.gzipSync(b, { level: 9 }).length

/** the URL path a file is served at: `a/b.html` → `a/b`, `a/index.html` → `a/` */
export function urlOf(file: string): string {
  const f = file.split(path.sep).join("/")
  if (f === "index.html") return ""
  if (f.endsWith("/index.html")) return f.slice(0, -"index.html".length)
  return f.replace(/\.html$/, "")
}

/** the files a URL path may be served from, in GitHub Pages' order */
export function candidates(url: string): string[] {
  const u = url.replace(/^\/+/, "")
  if (u === "" || u.endsWith("/")) return [u + "index.html"]
  return [u, u + ".html", u + "/index.html"]
}

/**
 * Where a site sits on its domain: `base` is the path of its baseUrl (`/` for mathstruct.org,
 * `/Sophia/` for Sophia), `external` the paths of other sites on the same domain, whose
 * absolute links leave this site.
 */
export interface SiteRoot {
  base: string
  external: string[]
}
export const domainRoot: SiteRoot = { base: "/", external: [] }

/** resolves a link on page `from` to a site-relative path, or null if it leaves the site */
export function resolveLink(
  from: string,
  href: string,
  root: SiteRoot = domainRoot,
): string | null {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//")) return null
  let bare = href.split("#")[0].split("?")[0]
  if (bare === "") return null
  if (bare.startsWith("/")) {
    if (root.external.some((p) => bare.startsWith(p) || bare === p.replace(/\/$/, ""))) return null
    const base = root.base.endsWith("/") ? root.base : root.base + "/"
    if (bare === base.replace(/\/$/, "")) bare = "/"
    else if (bare.startsWith(base)) bare = "/" + bare.slice(base.length)
    else return null
  }
  // a page `a/b` is the file a/b.html, so its links resolve from a/; a page `a/` from a/
  const dir = from.endsWith("/") || from === "" ? from : from.slice(0, from.lastIndexOf("/") + 1)
  const joined = bare.startsWith("/") ? bare : dir + bare
  const parts: string[] = []
  for (const p of joined.split("/")) {
    if (p === "..") parts.pop()
    else if (p !== "." && p !== "") parts.push(p)
  }
  let out = parts.join("/")
  if (bare.endsWith("/") && out !== "") out += "/"
  try {
    return decodeURIComponent(out)
  } catch {
    return out
  }
}

function walk(node: Root | RootContent, visit: (e: Element) => void) {
  if (node.type === "element") visit(node)
  if ("children" in node) for (const c of node.children) walk(c, visit)
}

export function readPage(file: string, html: string, root: SiteRoot = domainRoot): Page {
  const tree = fromHtml(html)
  const page: Page = {
    url: urlOf(file),
    title: "",
    htmlBytes: Buffer.byteLength(html),
    htmlGzip: gz(html),
    scripts: [],
    styles: [],
    external: [],
    links: [],
    contentLinks: [],
    inlineScriptBytes: 0,
  }
  const local = (ref: string, into: string[]) => {
    if (/^(https?:)?\/\//.test(ref)) page.external.push(ref)
    else {
      const r = resolveLink(page.url, ref, root)
      if (r !== null) into.push(r)
    }
  }
  walk(tree, (e) => {
    const p = e.properties
    if (e.tagName === "title" && !page.title) page.title = toString(e).trim()
    if (e.tagName === "meta" && String(p.httpEquiv ?? "").toLowerCase() === "refresh") {
      page.redirect = String(p.content ?? "").replace(/^\s*\d+\s*;\s*url=/i, "")
    }
    if (e.tagName === "meta" && p.name === "generator") page.generator = String(p.content ?? "")
    if (e.tagName === "script") {
      if (typeof p.src === "string") local(p.src, page.scripts)
      else page.inlineScriptBytes += Buffer.byteLength(toString(e))
    }
    if (e.tagName === "link" && typeof p.href === "string") {
      const rel = ([] as unknown[]).concat(p.rel ?? []).map(String)
      if (rel.includes("stylesheet")) local(p.href, page.styles)
      else if ((rel.includes("preload") && p.as !== "font") || rel.includes("modulepreload"))
        local(p.href, page.scripts)
    }
    if (e.tagName === "a" && typeof p.href === "string") page.links.push(p.href)
  })
  let article: Element | undefined
  walk(tree, (e) => {
    if (e.tagName === "article") article ??= e
  })
  if (article) {
    const marks: Record<string, number> = {}
    const mark = (k: string) => (marks[k] = (marks[k] ?? 0) + 1)
    walk(article, (e) => {
      mark(e.tagName)
      for (const c of ([] as unknown[]).concat(e.properties.className ?? []))
        mark(`${e.tagName}.${c}`)
      if (e.properties.dataLanguage) mark(`${e.tagName}[data-language]`)
      if (typeof e.properties.id === "string") mark(`#${e.properties.id}`)
      if (e.tagName !== "a" || typeof e.properties.href !== "string") return
      const r = resolveLink(page.url, e.properties.href, root)
      if (r !== null) page.contentLinks.push(r)
    })
    page.contentText = toString(article).replace(/\s+/g, " ").trim()
    page.contentMarks = marks
  }
  walk(tree, (e) => {
    if (!([] as unknown[]).concat(e.properties.className ?? []).includes("section-li")) return
    let to: string | null | undefined
    walk(e, (a) => {
      if (a.tagName === "a" && typeof a.properties.href === "string")
        to ??= resolveLink(page.url, a.properties.href, root)
    })
    ;(page.listing ??= []).push(to ?? "")
  })
  return page
}

/** the modules a script loads with it: what it imports, but not `import()`, which waits for use */
export function importsOf(code: string): string[] {
  const statement = /(?:^|[;}\s])(?:import|export)\s*(?:[\w$*{}\s,]+from\s*)?(["'])([^"']+)\1/g
  return [...code.matchAll(statement)].map((m) => m[2]).filter((m) => /^\.{0,2}\//.test(m))
}

function listFiles(dir: string): string[] {
  const out: string[] = []
  const rec = (d: string) => {
    for (const e of fs.readdirSync(path.join(dir, d), { withFileTypes: true })) {
      const rel = d ? `${d}/${e.name}` : e.name
      if (e.isDirectory()) rec(rel)
      else out.push(rel)
    }
  }
  rec("")
  return out.sort()
}

export function exists(files: Set<string>, sitePath: string): boolean {
  return candidates(sitePath).some((c) => files.has(c))
}

/**
 * Reads every page of a built site. A folder page (`a/index.html`) is served at both `a/` and
 * `a` (GitHub Pages answers both without a redirect, and sites link to both), so its links are
 * checked from both URLs; a link broken from either is reported with the URL it fails from.
 */
export function weighStatic(dir: string, name: string, root: SiteRoot = domainRoot): SiteWeight {
  const files = listFiles(dir)
  const fileSet = new Set(files)
  const pages: Page[] = []
  const assets: Record<string, Asset> = {}
  const broken: SiteWeight["broken"] = []
  const imports = new Map<string, string[]>()
  const importedBy = (script: string): string[] => {
    if (!imports.has(script)) {
      const code = fileSet.has(script) ? fs.readFileSync(path.join(dir, script), "utf8") : ""
      const found = importsOf(code).map((m) => resolveLink(script, m, root))
      imports.set(
        script,
        found.filter((m): m is string => m !== null && fileSet.has(m)),
      )
    }
    return imports.get(script)!
  }
  for (const f of files.filter((f) => f.endsWith(".html"))) {
    const page = readPage(f, fs.readFileSync(path.join(dir, f), "utf8"), root)
    pages.push(page)
    const scripts = new Set(page.scripts)
    // (a Set's iteration reaches what is added on the way)
    for (const s of scripts) for (const m of importedBy(s)) scripts.add(m)
    page.scripts = [...scripts]
    for (const a of [...page.scripts, ...page.styles]) {
      if (assets[a] || !fileSet.has(a)) continue
      const b = fs.readFileSync(path.join(dir, a))
      assets[a] = { bytes: b.length, gzip: gz(b) }
    }
    const froms = page.url.endsWith("/") ? [page.url, page.url.slice(0, -1)] : [page.url]
    for (const href of page.links) {
      for (const from of froms) {
        const target = resolveLink(from, href, root)
        if (target !== null && !exists(fileSet, target)) broken.push({ from, href })
      }
    }
  }
  return { name, dir, root, pages, assets, files, broken }
}

/** the pages a browser run loads: the front page and n-1 content pages spread over the site */
export function sample(pages: Page[], n: number): Page[] {
  const content = pages.filter((p) => !p.redirect && p.url !== "" && p.url !== "404")
  const front = pages.find((p) => p.url === "")
  const picked: Page[] = front ? [front] : []
  const k = Math.max(0, n - picked.length)
  for (let i = 0; i < k && i < content.length; i++) {
    picked.push(content[Math.floor((i * content.length) / k)])
  }
  return picked
}

/** the front page and the largest page of every kind: pages with the same scripts and stylesheets */
export function sampleKinds(pages: Page[]): Page[] {
  const largest = new Map<string, Page>()
  for (const p of pages) {
    if (p.redirect || p.url === "404") continue
    const kind = [...p.scripts, "", ...p.styles, "", ...p.external].join("\n")
    if (p.htmlGzip > (largest.get(kind)?.htmlGzip ?? 0)) largest.set(kind, p)
  }
  const front = pages.filter((p) => p.url === "")
  return [...front, ...[...largest.values()].filter((p) => p.url !== "")]
}

/** the part of Playwright's API the harness uses (Playwright is not a dependency, see below) */
interface Chromium {
  launch(): Promise<{
    newContext(): Promise<{
      newPage(): Promise<{
        on(event: "requestfailed", f: (r: { url(): string }) => void): void
        on(
          event: "response",
          f: (r: {
            url(): string
            status(): number
            body(): Promise<Buffer>
            request(): { resourceType(): string }
          }) => void,
        ): void
        goto(url: string, o: { waitUntil: "load" }): Promise<unknown>
        waitForLoadState(state: "networkidle", o: { timeout: number }): Promise<void>
      }>
      close(): Promise<void>
    }>
    close(): Promise<void>
  }>
}

/** serves a site at its path on the domain, below which its root-relative links lead */
async function serve(dir: string, base: string): Promise<{ origin: string; close: () => void }> {
  const handler = (await import("serve-handler")).default
  const server = http.createServer((req, res) => {
    if (!req.url?.startsWith(base)) {
      res.writeHead(404).end()
      return
    }
    req.url = "/" + req.url.slice(base.length)
    return handler(req, res, { public: dir, cleanUrls: true })
  })
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r))
  const port = (server.address() as { port: number }).port
  return { origin: `http://127.0.0.1:${port}`, close: () => server.close() }
}

export async function weighBrowser(dir: string, pages: Page[], base = "/"): Promise<BrowserLoad[]> {
  // Playwright is installed globally where the harness runs (NODE_PATH, which only require
  // honours); it is not a dependency of the engine
  const { chromium } = createRequire(import.meta.url)("playwright") as { chromium: Chromium }
  const { origin, close } = await serve(dir, base)
  const site = origin + base
  const browser = await chromium.launch()
  const loads: BrowserLoad[] = []
  try {
    for (const page of pages) {
      const ctx = await browser.newContext()
      const tab = await ctx.newPage()
      const load: BrowserLoad = {
        url: page.url,
        requests: [],
        local: {},
        externalHosts: [],
        failed: [],
      }
      const pending: Promise<void>[] = []
      tab.on("requestfailed", (r) => load.failed.push(r.url()))
      tab.on("response", (r) => {
        const u = r.url()
        if (!u.startsWith(origin)) {
          const host = new URL(u).host
          if (!load.externalHosts.includes(host)) load.externalHosts.push(host)
          load.requests.push({
            url: u,
            type: r.request().resourceType(),
            status: r.status(),
            bytes: 0,
            gzip: 0,
          })
          return
        }
        pending.push(
          r
            .body()
            .then((b) => {
              const rel = decodeURIComponent(
                u.slice(u.startsWith(site) ? site.length : origin.length).split("?")[0],
              )
              const entry = {
                url: rel,
                type: r.request().resourceType(),
                status: r.status(),
                bytes: b.length,
                gzip: gz(b),
              }
              load.requests.push(entry)
              load.local[rel] = { bytes: b.length, gzip: entry.gzip }
            })
            .catch(() => {}),
        )
      })
      await tab.goto(`${site}${encodeURI(page.url)}`, { waitUntil: "load" })
      await tab.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {})
      await Promise.all(pending)
      loads.push(load)
      await ctx.close()
    }
  } finally {
    await browser.close()
    close()
  }
  return loads
}

/** static bytes of one page: HTML plus its local scripts and stylesheets, gzipped */
export function staticGzip(site: SiteWeight, p: Page): number {
  return (
    p.htmlGzip + [...p.scripts, ...p.styles].reduce((t, a) => t + (site.assets[a]?.gzip ?? 0), 0)
  )
}

const pct = (xs: number[], q: number) => {
  if (xs.length === 0) return 0
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]
}
const kb = (b: number) => `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB`

export function summarise(site: SiteWeight) {
  const pages = site.pages.filter((p) => !p.redirect)
  const staticBytes = pages.map((p) => staticGzip(site, p))
  const js = (p: Page) => p.scripts.reduce((t, a) => t + (site.assets[a]?.gzip ?? 0), 0)
  const hosts = new Map<string, number>()
  for (const p of pages)
    for (const h of new Set(p.external.map((u) => new URL(u, "https://x/").host)))
      hosts.set(h, (hosts.get(h) ?? 0) + 1)
  const browserTotals = (site.browser ?? []).map((l) => ({
    url: l.url,
    gzip: Object.values(l.local).reduce((t, a) => t + a.gzip, 0),
    js: l.requests
      .filter((r) => r.type === "script" && !r.url.startsWith("http"))
      .reduce((t, r) => t + r.gzip, 0),
    data: l.requests
      .filter((r) => (r.type === "fetch" || r.type === "xhr") && !r.url.startsWith("http"))
      .reduce((t, r) => t + r.gzip, 0),
    requests: l.requests.length,
    external: l.externalHosts,
  }))
  return {
    name: site.name,
    pages: pages.length,
    redirects: site.pages.length - pages.length,
    files: site.files.length,
    outputBytes: site.files.reduce((t, f) => t + fs.statSync(path.join(site.dir, f)).size, 0),
    htmlGzipMedian: pct(
      pages.map((p) => p.htmlGzip),
      0.5,
    ),
    htmlGzipMax: Math.max(0, ...pages.map((p) => p.htmlGzip)),
    staticMedian: pct(staticBytes, 0.5),
    staticMax: Math.max(0, ...staticBytes),
    jsMedian: pct(pages.map(js), 0.5),
    broken: site.broken.length,
    externalHosts: [...hosts.entries()].sort((a, b) => b[1] - a[1]),
    browser: browserTotals,
  }
}

export interface Comparison {
  missing: string[]
  added: string[]
  retitled: { url: string; old: string; new: string }[]
  newlyBroken: { from: string; href: string }[]
  fixed: { from: string; href: string }[]
  /** pages in both builds whose content links to other targets (`lost` in the old build only) */
  relinked: { url: string; lost: string[]; gained: string[] }[]
  /** pages in both builds whose article text differs other than in whitespace (Quartz drops the
   * whitespace between table cells): where it starts to */
  retexted: { url: string; old: string; new: string }[]
  /** pages in both builds whose article's elements differ: the marks whose counts differ */
  reshaped: { url: string; marks: string[] }[]
  /** redirects in both builds that lead to another page */
  redirected: { url: string; old: string; new: string }[]
  /** pages in both builds whose listings have other entries */
  relisted: { url: string; lost: string[]; gained: string[] }[]
  /** pages in both builds whose listings have the same entries in another order */
  reordered: string[]
  /** files other than pages (attachments, feeds, `static/`) only in the old build; Quartz's own
   * scripts and stylesheets left out */
  filesMissing: string[]
}

/** what Quartz writes for itself, not for the site */
const quartzOwn = /^(index\.css|prescript\.js|postscript\.js)$/

/** the two texts from shortly before the first character where they differ */
export function firstDifference(a: string, b: string, context = 40): [string, string] {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  const from = Math.max(0, i - context)
  return [a.slice(from, i + context), b.slice(from, i + context)]
}

/** the elements of `a` not matched by one in `b`, counting repeats */
function without(a: string[], b: string[]): string[] {
  const left = new Map<string, number>()
  for (const x of b) left.set(x, (left.get(x) ?? 0) + 1)
  return a.filter((x) => {
    const n = left.get(x) ?? 0
    if (n > 0) left.set(x, n - 1)
    return n === 0
  })
}

/** what changed from `a` to `b`: URLs are compared as served (`x` and `x.html` are one URL) */
export function compare(a: SiteWeight, b: SiteWeight): Comparison {
  const key = (p: Page) => p.url.replace(/\/$/, "/index")
  const urlsA = new Map(a.pages.map((p) => [key(p), p]))
  const urlsB = new Map(b.pages.map((p) => [key(p), p]))
  const filesB = new Set(b.files)
  const missing = [...urlsA.keys()].filter((u) => !urlsB.has(u)).sort()
  const added = [...urlsB.keys()].filter((u) => !urlsA.has(u)).sort()
  // a page that became another kind of file (e.g. a PDF) still answers
  const missingReally = missing.filter((u) => !exists(filesB, u.replace(/\/index$/, "/")))
  const retitled: Comparison["retitled"] = []
  const relinked: Comparison["relinked"] = []
  const retexted: Comparison["retexted"] = []
  const reshaped: Comparison["reshaped"] = []
  const redirected: Comparison["redirected"] = []
  const relisted: Comparison["relisted"] = []
  const reordered: string[] = []
  // a folder is linked as `a` or `a/`
  const same = (t: string) => t.replace(/\/$/, "")
  const leadsTo = (p: Page, root: SiteRoot) =>
    same(resolveLink(p.url, p.redirect ?? "", root) ?? p.redirect ?? "")
  for (const [u, p] of urlsA) {
    const q = urlsB.get(u)
    if (!q) continue
    if (q.title !== p.title) retitled.push({ url: u, old: p.title, new: q.title })
    const lost = without(p.contentLinks ?? [], q.contentLinks ?? [])
    const gained = without(q.contentLinks ?? [], p.contentLinks ?? [])
    if (lost.length || gained.length) relinked.push({ url: u, lost, gained })
    if (leadsTo(p, a.root) !== leadsTo(q, b.root))
      redirected.push({ url: u, old: leadsTo(p, a.root), new: leadsTo(q, b.root) })
    const [listA, listB] = [(p.listing ?? []).map(same), (q.listing ?? []).map(same)]
    const [unlisted, newlyListed] = [without(listA, listB), without(listB, listA)]
    if (unlisted.length || newlyListed.length)
      relisted.push({ url: u, lost: unlisted, gained: newlyListed })
    else if (listA.some((e, i) => e !== listB[i])) reordered.push(u)
    const bare = (t: string) => t.replace(/\s+/g, "")
    if (
      p.contentText !== undefined &&
      q.contentText !== undefined &&
      bare(p.contentText) !== bare(q.contentText)
    ) {
      const [old, neu] = firstDifference(bare(p.contentText), bare(q.contentText))
      retexted.push({ url: u, old, new: neu })
    }
    if (p.contentMarks && q.contentMarks) {
      const keys = new Set([...Object.keys(p.contentMarks), ...Object.keys(q.contentMarks)])
      const marks = [...keys]
        .filter((k) => (p.contentMarks![k] ?? 0) !== (q.contentMarks![k] ?? 0))
        .sort()
        .map((k) => `${k} ${p.contentMarks![k] ?? 0}→${q.contentMarks![k] ?? 0}`)
      if (marks.length) reshaped.push({ url: u, marks })
    }
  }
  // a broken link is identified by its page and target, not by how its href is written
  // (relative in one build, root-relative in the other)
  const id = (root: SiteRoot) => (x: { from: string; href: string }) =>
    `${x.from} -> ${resolveLink(x.from, x.href, root) ?? x.href}`
  const brokenA = new Set(a.broken.map(id(a.root)))
  const brokenB = new Set(b.broken.map(id(b.root)))
  return {
    missing: missingReally,
    added,
    retitled,
    newlyBroken: b.broken.filter((x) => !brokenA.has(id(b.root)(x))),
    fixed: a.broken.filter((x) => !brokenB.has(id(a.root)(x))),
    relinked,
    retexted,
    reshaped,
    redirected,
    relisted,
    reordered,
    filesMissing: a.files.filter(
      (f) => !f.endsWith(".html") && !filesB.has(f) && !quartzOwn.test(f),
    ),
  }
}

export function summaryTable(sites: SiteWeight[]): string {
  let out =
    "| site | pages | redirects | output | HTML per page (median / max) | static per page (median / max) | JS per page (median) | broken links | other hosts (pages) |\n" +
    "|---|---|---|---|---|---|---|---|---|\n"
  for (const s of sites.map(summarise)) {
    out += `| ${s.name} | ${s.pages} | ${s.redirects} | ${(s.outputBytes / 1048576).toFixed(1)} MB | ${kb(s.htmlGzipMedian)} / ${kb(s.htmlGzipMax)} | ${kb(s.staticMedian)} / ${kb(s.staticMax)} | ${kb(s.jsMedian)} | ${s.broken} | ${s.externalHosts.map(([h, n]) => `${h} (${n})`).join(", ")} |\n`
  }
  const withBrowser = sites.filter((s) => s.browser?.length)
  if (withBrowser.length) {
    out +=
      "\n| site | page | loaded in the browser (gzip) | of it scripts | of it fetched data | requests | other hosts |\n" +
      "|---|---|---|---|---|---|---|\n"
    for (const s of withBrowser.map(summarise))
      for (const l of s.browser)
        out += `| ${s.name} | \`/${l.url}\` | ${kb(l.gzip)} | ${kb(l.js)} | ${kb(l.data)} | ${l.requests} | ${l.external.join(", ")} |\n`
  }
  return out
}

function report(c: Comparison): string {
  const list = (title: string, xs: string[]) =>
    `${title}: ${xs.length}\n` +
    xs
      .slice(0, 50)
      .map((x) => `  ${x}\n`)
      .join("") +
    (xs.length > 50 ? `  … ${xs.length - 50} more\n` : "")
  return (
    list("URLs missing in the new build", c.missing) +
    list("URLs only in the new build", c.added) +
    list(
      "titles changed",
      c.retitled.map((r) => `${r.url}: "${r.old}" -> "${r.new}"`),
    ) +
    list(
      "links newly broken",
      c.newlyBroken.map((x) => `${x.from} -> ${x.href}`),
    ) +
    list(
      "links fixed",
      c.fixed.map((x) => `${x.from} -> ${x.href}`),
    ) +
    list(
      "pages whose content links elsewhere",
      c.relinked.map(
        (r) => `${r.url}: lost [${r.lost.join(", ")}] gained [${r.gained.join(", ")}]`,
      ),
    ) +
    list(
      "pages whose content text differs",
      c.retexted.map((r) => `${r.url}:\n      old …${r.old}…\n      new …${r.new}…`),
    ) +
    list(
      "pages whose content elements differ",
      c.reshaped.map(
        (r) => `${r.url}: ${r.marks.slice(0, 12).join(", ")}${r.marks.length > 12 ? ", …" : ""}`,
      ),
    ) +
    list(
      "redirects that lead elsewhere",
      c.redirected.map((r) => `${r.url}: "${r.old}" -> "${r.new}"`),
    ) +
    list(
      "pages whose listings differ",
      c.relisted.map(
        (r) => `${r.url}: lost [${r.lost.join(", ")}] gained [${r.gained.join(", ")}]`,
      ),
    ) +
    list("pages whose listings are in another order", c.reordered) +
    list("files other than pages missing in the new build", c.filesMissing)
  )
}

async function main(argv: string[]) {
  const [cmd, ...rest] = argv
  const read = (f: string) => JSON.parse(fs.readFileSync(f, "utf8")) as SiteWeight
  if (cmd === "summary") {
    process.stdout.write(summaryTable(rest.map(read)))
    return
  }
  if (cmd === "compare") {
    const [a, b] = rest.map(read)
    const c = compare(a, b)
    process.stdout.write(report(c))
    process.stdout.write("\n" + summaryTable([a, b]))
    const failed = [c.missing, c.newlyBroken, c.relinked, c.redirected, c.filesMissing]
    if (failed.some((x) => x.length)) process.exitCode = 2
    return
  }
  if (cmd !== "weigh")
    throw new Error("usage: parity.ts weigh DIR ... | compare A.json B.json | summary A.json ...")
  let dir = "",
    name = "",
    out = "",
    browser = "0"
  const root: SiteRoot = { base: "/", external: [] }
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i]
    if (a === "--name") name = rest[++i]
    else if (a === "--base") root.base = rest[++i]
    else if (a === "--external") root.external.push(rest[++i])
    else if (a === "--out") out = rest[++i]
    else if (a === "--browser") browser = rest[++i]
    else dir = a
  }
  if (!dir) throw new Error("no directory given")
  dir = path.resolve(dir)
  const site = weighStatic(dir, name || path.basename(dir), root)
  const picked = browser === "kinds" ? sampleKinds(site.pages) : sample(site.pages, Number(browser))
  if (browser !== "0") site.browser = await weighBrowser(dir, picked, root.base)
  if (out) fs.writeFileSync(out, JSON.stringify(site))
  process.stdout.write(summaryTable([site]))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  })
}
