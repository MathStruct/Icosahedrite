/**
 * Items and decks (F2, Q-SPEC-003 §3–§5): what a site publishes beside its pages for the learning
 * app and Moonkale, `static/items.json`, a file for each page with items, and `static/decks.json`.
 * Made in pass 2, by the steps that make the pages (`pages.ts`).
 */
import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Element, Root as Hast } from "hast"
import yaml from "js-yaml"
import { visit } from "unist-util-visit"
import { toHtmlString } from "./markdown"
import { fillTree, type PageContext } from "./pages"
import { pageHref, rootRelative, type SlugIndex } from "./path"
import type { SiteIndex } from "./siteIndex"
import type { Feature } from "./transformers/data"
import { digest, nodesOf, type Ask, type ItemKind } from "./transformers/items"
import { slugOfUrl } from "./transformers/links"
import { blockId } from "./transformers/transclude"
import { localeOf } from "./transformers/theorems"

const format = 1

export interface Item {
  id: string
  kind: ItemKind
  ask: Ask
  title: string
  front: string
  back: string
  hints: string[]
  gaps: number
  hidden: boolean
  hash: string
  needs: Feature[]
  files: string[]
  offline: boolean
  /** of a program card: its module's address and its parameters */
  program?: { module: string; parameters: Record<string, unknown> }
}

export interface ItemPage {
  format: number
  page: string
  title: string
  lang: string
  items: Item[]
}

export interface Deck {
  id: string
  title: string
  description?: string
  items: string[]
}

/** the pages that a page requires, by its slug; a card of the site by the page that lists it */
export type Requirements = Record<string, { page: string; title: string }[]>

/** what the pages with items require, step by step (Q-SPEC-003 §9) */
export function requirementsOf(
  pages: readonly string[],
  { edges, targets, cards }: Pick<SiteIndex, "edges" | "targets" | "cards">,
): Requirements {
  const found: Requirements = {}
  // pages are added to it as they are found
  const seen = new Set(pages)
  const placeOf = (slug: string) => cards.get(slug) ?? slug
  for (const slug of seen) {
    const needs = new Set(
      (edges.get(slug) ?? [])
        .filter(({ to, type }) => type === "requires" && to !== slug && targets.has(to))
        .map(({ to }) => to),
    )
    if (!needs.size) continue
    found[placeOf(slug)] = Array.from(needs, (to) => {
      seen.add(to)
      return { page: placeOf(to), title: targets.get(to)!.title }
    })
  }
  return Object.fromEntries(Object.entries(found).sort(([a], [b]) => (a < b ? -1 : 1)))
}

/** what the loader leaves for `src/pages/static/` */
export interface Learning {
  pages: ItemPage[]
  decks: Deck[]
  /** the pages' old slugs */
  moved: Record<string, string>
  /** what the pages require (§9) */
  requires: Requirements
  /** the decks' files for Anki, by the deck's name (`anki.ts`) */
  anki: Map<string, string>
}

const classesOf = ({ properties: { className } }: Element) =>
  (Array.isArray(className) ? className : String(className ?? "").split(" ")).map(String)

/** how an element shows that it needs a feature's styles */
const signs: [Feature, (node: Element, classes: string[]) => boolean][] = [
  ["katex", (_, c) => c.includes("katex") || c.includes("katex-error")],
  ["mathjax", ({ tagName }) => tagName === "mjx-container"],
  ["typst", (_, c) => c.includes("typst-doc") || c.includes("math-error")],
  ["tikz", (_, c) => c.includes("tikz")],
  ["mermaid", ({ tagName }, c) => tagName === "figure" && c.includes("diagram")],
  ["tabs", (_, c) => c.includes("tabs")],
  ["callouts", (_, c) => c.includes("callout")],
  ["references", (_, c) => c.includes("references")],
  ["theorems", (_, c) => c.includes("theorem") || c.includes("fold")],
  ["code", ({ tagName }) => tagName === "pre"],
  ["highlighting", ({ properties }) => properties.dataLanguage !== undefined],
]

/** for another host: addresses in full, nothing that runs, no ids but those within a drawing */
function forElsewhere(tree: Hast, page: string, { origin }: { origin: string }) {
  const needs = new Set<Feature>()
  const files = new Set<string>()
  let offline = true
  const full = (url: string) => new URL(url, page).href

  const cleaned = <T extends Hast["children"][number]>(nodes: T[], inSvg: boolean): T[] =>
    nodes.filter((node) => node.type !== "element" || clean(node, inSvg))
  /** false if it is to go */
  const clean = (node: Element, inSvg: boolean): boolean => {
    const { properties } = node
    if (node.tagName === "script" || properties.role === "anchor") return false
    const classes = classesOf(node)
    for (const [feature, shows] of signs) if (shows(node, classes)) needs.add(feature)
    if (node.tagName === "iframe") offline = false
    const svg = inSvg || node.tagName === "svg"
    for (const name of Object.keys(properties)) if (/^on/i.test(name)) delete properties[name]
    if (!svg) delete properties.id
    for (const name of ["data-slug", "dataSlug", "data-no-popover", "dataNoPopover"])
      delete properties[name]
    // a formula as it is written has what a gap in it hides
    for (const name of ["dataTex", "dataTypst", "dataTikz"]) delete properties[name]
    if (typeof properties.href === "string" && !svg) properties.href = full(properties.href)
    for (const name of ["src", "poster"]) {
      const url = properties[name]
      if (typeof url !== "string" || url.startsWith("data:")) continue
      const address = (properties[name] = full(url))
      if (node.tagName === "iframe") continue
      files.add(address)
      if (new URL(address).origin !== origin) offline = false
    }
    node.children = cleaned(node.children, svg)
    return true
  }
  tree.children = cleaned(tree.children, false)
  return { needs, files, offline }
}

/** the gaps of a card numbered, those in formulas too; how many there are */
function numberGaps(tree: Hast): number {
  let gaps = 0
  visit(tree, "element", (node) => {
    const classes = classesOf(node)
    const { properties } = node
    // KaTeX's, MathJax's and those in the text
    const own = "data-gap" in properties || "dataGap" in properties
    if (!own && !classes.includes("gap") && !classes.includes("text-highlight")) return
    delete properties["data-gap"]
    properties.dataGap = String(++gaps)
  })
  return gaps
}

/** the items of a note, as its page shows them; `undefined` if it has none */
export function itemPage(
  slug: string,
  ctx: PageContext,
  site: { origin: string },
): ItemPage | undefined {
  const note = ctx.notes.get(slug)!
  const { items = [], left } = note.items ?? {}
  if (!items.length || !left) return undefined
  const page = site.origin + pageHref(slug, ctx.base)
  const lang = localeOf(note.frontmatter, note.translation, ctx.locale).split("-")[0]
  return {
    format,
    page: slug,
    title: note.title,
    lang,
    items: items.map(({ front, back, hints, program, ...item }) => {
      const needs = new Set<Feature>()
      const files = new Set<string>()
      let offline = true
      let gaps = 0
      const html = (parts: typeof front, inline = false) => {
        const tree: Hast = {
          type: "root",
          children: parts.flatMap((part) => nodesOf(part, left)),
        }
        fillTree(tree, slug, ctx)
        if (item.ask === "fill") gaps += numberGaps(tree)
        const found = forElsewhere(tree, page, site)
        for (const feature of found.needs) needs.add(feature)
        for (const file of found.files) files.add(file)
        offline &&= found.offline
        const text = toHtmlString(tree).trim()
        return inline ? `<p>${text}</p>` : text
      }
      // a card's title, a theorem's name or a heading is no paragraph
      const [first] = front
      const inline = "tagName" in first.of && /^(strong|h[1-6])$/.test(first.of.tagName)
      const shown = {
        // a program's has the text beside it too
        front: program ? html([first], true) + html(front.slice(1)) : html(front, inline),
        back: html(back),
        hints: hints.map((hint) => html([hint])),
      }
      const { id, kind, ask, title, hidden, hash } = item
      const module = program && new URL(program.address, page).href
      if (module) files.add(module)
      return {
        ...{ id, kind, ask, title, ...shown, gaps, hidden, hash },
        ...{ needs: [...needs].sort(), files: [...files].sort(), offline },
        ...(program && {
          program: { module: module!, parameters: JSON.parse(program.parameters) },
        }),
      }
    }),
  }
}

/** the file of a page's items, as it is published */
export const itemFile = (page: ItemPage): string => JSON.stringify(page)

/** `static/items.json` */
export function itemList(
  { pages, moved, requires }: Pick<Learning, "pages" | "moved" | "requires">,
  site: { siteUrl: string; pageTitle: string },
  styles: Readonly<Record<string, readonly string[]>>,
) {
  const used = new Set(pages.flatMap(({ items }) => items.flatMap(({ needs }) => needs)))
  return {
    format,
    site: site.siteUrl,
    title: site.pageTitle,
    styles: Object.fromEntries(
      [...used].sort().flatMap((name) => (styles[name] ? [[name, styles[name]]] : [])),
    ),
    moved,
    ...(Object.keys(requires).length > 0 && { requires }),
    pages: pages.map((page) => {
      const file = itemFile(page)
      return {
        page: page.page,
        title: page.title,
        hash: digest(file),
        bytes: Buffer.byteLength(file),
        items: page.items.map(({ id, kind, title }) => ({ id, kind, title })),
      }
    }),
  }
}

/** `static/decks.json` */
export const deckList = ({ decks }: Pick<Learning, "decks">) => ({ format, decks })

export const isDeckFile = (file: string) => /^decks\/[^/]+\.ya?ml$/.test(file)

/** the deck files among a vault's `files`, by name */
export async function readDecks(dir: string, files: readonly string[]) {
  const sources = new Map<string, string>()
  for (const file of files.filter(isDeckFile))
    sources.set(file, await readFile(path.join(dir, file), "utf8"))
  return sources
}

/** the decks, with the site's entries written out as ids of its items */
export function resolveDecks(
  sources: ReadonlyMap<string, string>,
  pages: readonly ItemPage[],
  {
    siteUrl,
    index,
    redirects,
  }: {
    siteUrl: string
    index: SlugIndex
    redirects: ReadonlyMap<string, string>
  },
  warn: (message: string) => void,
): Deck[] {
  const bySlug = new Map(pages.map((page) => [page.page, page]))
  const decks: Deck[] = []
  for (const [file, source] of sources) {
    const name = file.match(/^decks\/([a-z0-9-]+)\.yaml$/)?.[1]
    if (!name) {
      warn(`${file} is no deck: its name is to be of a–z, 0–9 and -, and to end in .yaml`)
      continue
    }
    let data: Record<string, unknown>
    try {
      data = (yaml.load(source, { schema: yaml.JSON_SCHEMA }) ?? {}) as typeof data
    } catch (error) {
      warn(`${file} is no deck: ${(error as Error).message.split("\n")[0]}`)
      continue
    }
    const { title, description, items } = data
    if (typeof title !== "string" || !Array.isArray(items)) {
      warn(`${file} is no deck: it needs a \`title\` and a list \`items\``)
      continue
    }
    const missing: string[] = []
    const ids = items.flatMap((entry: unknown): string[] => {
      const written = String(entry).trim()
      const address = written.replace(/^https?:\/\//, "")
      const own = address.startsWith(siteUrl + "/") || address === siteUrl
      if (address !== written && !own) return [address.replace(/\/+$/, "")]
      const [target, id] = (own ? address.slice(siteUrl.length) : written).split(/#\^?/, 2)
      const found = slugOfUrl(rootRelative("index", target || "/", index, ""), "")
      const page = bySlug.get(redirects.get(found) ?? found)
      const known = Object.fromEntries((page?.items ?? []).map((item) => [item.id, {} as Element]))
      const wanted = id === undefined ? Object.keys(known) : [blockId(known, id)]
      if (!wanted.length || wanted[0] === undefined) {
        missing.push(written)
        return []
      }
      return wanted.map((item) => `${siteUrl}/${page!.page}#${item}`)
    })
    if (missing.length) warn(`${file}: no items at ${missing.join(", ")}`)
    decks.push({
      id: `${siteUrl}/decks/${name}`,
      title,
      ...(typeof description === "string" && { description }),
      items: [...new Set(ids)],
    })
  }
  return decks
}
