/**
 * The dev server answers as GitHub Pages does with the built site: folder pages at their URLs
 * (`route.ts`), and the files that a build writes beside the pages (`files.ts`), read from where
 * they are.
 */
import { existsSync } from "node:fs"
import { readFile, stat } from "node:fs/promises"
import type { IncomingMessage, ServerResponse } from "node:http"
import path from "node:path"
import type { IndexedNote } from "./feeds"
import { attachments, engineStatic, favicon, searchIndex } from "./files"
import { live } from "./live"
import { indexStandIn } from "./route"
import { splitBaseUrl, type SiteConfig } from "./site"

const types: Record<string, string> = {
  css: "text/css",
  gif: "image/gif",
  html: "text/html",
  ico: "image/x-icon",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  js: "text/javascript",
  json: "application/json",
  mp4: "video/mp4",
  pdf: "application/pdf",
  png: "image/png",
  svg: "image/svg+xml",
  txt: "text/plain; charset=utf-8",
  webm: "video/webm",
  webp: "image/webp",
}

/**
 * The path, below the site's base, at which the dev server renders the page that the built site
 * serves at `slug`: `a/` is the folder's page, and so is `a` unless there is a note `a`.
 */
export function renderedAt(slug: string, pages: readonly string[]): string {
  if (slug === "") return ""
  if (slug.endsWith("/")) return slug + indexStandIn
  const isFolder = slug === "tags" || pages.some((page) => page.startsWith(`${slug}/`))
  return isFolder && !pages.includes(slug) ? `${slug}/${indexStandIn}` : slug
}

/** `name` below `dir`, if it is a file there */
async function fileIn(dir: string, name: string): Promise<string | undefined> {
  const file = path.resolve(dir, name)
  if (!file.startsWith(dir + path.sep) || !existsSync(file)) return undefined
  return (await stat(file)).isFile() ? file : undefined
}

type Next = (error?: unknown) => void

export function previewHandler(site: SiteConfig) {
  const { base } = splitBaseUrl(site.baseUrl)

  /** computes a value once for each state of the vault */
  const perVersion = <T>(compute: (req: IncomingMessage) => Promise<T>) => {
    let last: { version: number; value: Promise<T> } | undefined
    return (req: IncomingMessage) => {
      if (last?.version !== live.version) {
        const value = compute(req)
        const entry = (last = { version: live.version, value })
        value.catch(() => last === entry && (last = undefined))
      }
      return last!.value
    }
  }
  const attached = perVersion(
    async () => new Map((await attachments(site)).map(({ slug, file }) => [slug, file])),
  )
  /** the search index, made when a search first asks for it */
  const search = perVersion(async (req) => {
    const { localAddress = "127.0.0.1", localPort } = req.socket
    const host = localAddress.includes(":") ? `[${localAddress}]` : localAddress
    const index = await fetch(`http://${host}:${localPort}${base}/static/searchNotes.json`)
    if (!index.ok) throw new Error(`static/searchNotes.json: ${index.status}`)
    const notes = (await index.json()) as IndexedNote[]
    const files = await searchIndex(notes, site.locale)
    return new Map(files.map(({ path: name, content }) => [name, content]))
  })

  const contentOf = async (name: string, req: IncomingMessage) => {
    if (name.startsWith("pagefind/")) return (await search(req)).get(name.slice("pagefind/".length))
    let file = (await attached(req)).get(name)
    if (name.startsWith("static/") || name === "favicon.ico") {
      const own = name === "favicon.ico" ? "icon.png" : name.slice("static/".length)
      file = undefined
      for (const dir of [engineStatic, ...site.static]) file = (await fileIn(dir, own)) ?? file
      if (file && name === "favicon.ico") return favicon(file)
    }
    return file && readFile(file)
  }

  return async (req: IncomingMessage, res: ServerResponse, next: Next) => {
    try {
      // Astro has taken the site's base path off the URL
      const url = new URL(req.url ?? "/", "http://localhost")
      const slug = decodeURIComponent(url.pathname).slice(1)
      const content = slug && !slug.endsWith("/") ? await contentOf(slug, req) : undefined
      if (content) {
        const type = types[path.extname(slug).slice(1).toLowerCase()] ?? "application/octet-stream"
        res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" }).end(content)
        return
      }
      const page = renderedAt(slug, live.pages)
      if (page !== slug)
        req.url = `/${page.split("/").map(encodeURIComponent).join("/")}${url.search}`
      next()
    } catch (error) {
      next(error)
    }
  }
}
