/**
 * The places on a page that links lead to (`Note#A heading`). A link finds its heading also where
 * the two differ in hyphens only: "A -- B" is a dash in the heading's id and none in the link's,
 * and the editors leave out a colon. What is still not found is listed by the build (C24); links
 * to blocks, `Note#^id`, are in `references.ts`.
 */
import type { Element, Root as Hast } from "hast"
import { visit } from "unist-util-visit"
import type { PageContext } from "./pages"
import { slugOfUrl } from "./transformers/links"

interface Places {
  ids: ReadonlySet<string>
  /** the id by `alike`; none where several ids are alike */
  loose: ReadonlyMap<string, string | undefined>
  /** the notes embedded */
  embeds: readonly string[]
}

/** what stands around the note on its page */
const shellIds = new Set(["backlinks", "see-also", "related", "recent-notes"])

/** without hyphens, but `1-12` is not `11-2` */
const alike = (id: string) =>
  id
    .toLowerCase()
    .replace(/-+/g, "-")
    .replace(/(?<!\d)-|-(?!\d)/g, "")

/** pass 1 leaves its trees as they are, so each is read once */
const known = new WeakMap<Hast, Places>()

export function placesOf(tree: Hast): Places {
  const before = known.get(tree)
  if (before) return before
  const ids = new Set<string>()
  const embeds: string[] = []
  visit(tree, "element", ({ tagName, properties, children }) => {
    if (properties.id) ids.add(String(properties.id))
    if (tagName === "a" && properties.name) ids.add(String(properties.name))
    if (tagName !== "blockquote" || !String(properties.className ?? "").includes("transclude"))
      return
    const slug = (children[0] as Element | undefined)?.properties?.["data-slug"]
    if (slug) embeds.push(String(slug))
  })
  const loose = new Map<string, string | undefined>()
  for (const id of ids) loose.set(alike(id), loose.has(alike(id)) ? undefined : id)
  const places = { ids, loose, embeds }
  known.set(tree, places)
  return places
}

/** the id in `tree` that `anchor` means, if there is one */
export function idIn(tree: Hast, anchor: string): string | undefined {
  const { ids, loose } = placesOf(tree)
  return ids.has(anchor) ? anchor : loose.get(alike(anchor))
}

type Site = Pick<PageContext, "index" | "notes" | "base">

/** the same for a page, with what it embeds */
function idOn(slug: string, anchor: string, { index, notes }: Site): string | undefined {
  if (shellIds.has(anchor)) return anchor
  const seen = new Set<string>()
  const look = (slug: string): string | undefined => {
    const note = notes.get(index.redirects.get(slug) ?? slug)
    if (!note || seen.has(slug)) return
    seen.add(slug)
    const own = idIn(note.tree, anchor)
    if (own !== undefined) return own
    for (const embedded of placesOf(note.tree).embeds) {
      const id = look(embedded)
      if (id !== undefined) return id
    }
  }
  return look(slug)
}

/** where a link leads, if that is a place on a note's page */
function targetOf({ tagName, properties }: Element, from: string, { index, notes, base }: Site) {
  const { href } = properties
  if (tagName !== "a" || typeof href !== "string") return
  const at = href.indexOf("#")
  // `#:~:text=…` is for the browser
  if (at < 0 || at === href.length - 1 || href.startsWith(":~:", at + 1)) return
  if (at > 0 && !href.startsWith(base + "/")) return
  const to = at === 0 ? from : slugOfUrl(href, base)
  const slug = index.redirects.get(to) ?? to
  if (!notes.has(slug) || index.cards.has(slug)) return
  let anchor = href.slice(at + 1)
  try {
    anchor = decodeURIComponent(anchor)
  } catch {
    // as written
  }
  return { slug, anchor, path: href.slice(0, at) }
}

/** the links of the note `from` to a place that has another id by its hyphens, in place */
export function mendAnchors(tree: Hast, from: string, site: Site): void {
  visit(tree, "element", (node) => {
    const target = targetOf(node, from, site)
    if (!target) return
    const id = idOn(target.slug, target.anchor, site)
    if (id !== undefined && id !== target.anchor) node.properties.href = `${target.path}#${id}`
  })
}

/** the note's links to a place that its page does not have, each once */
export function missingAnchors(tree: Hast, from: string, site: Site): string[] {
  const missing = new Set<string>()
  visit(tree, "element", (node) => {
    if (typeof node.properties.dataRef === "string") return
    const target = targetOf(node, from, site)
    if (target && idOn(target.slug, target.anchor, site) === undefined)
      missing.add(`${target.slug === from ? "" : target.slug}#${target.anchor}`)
  })
  return [...missing]
}
