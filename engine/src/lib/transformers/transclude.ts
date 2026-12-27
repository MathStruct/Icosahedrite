/**
 * Embeds of notes (`![[Note]]`, `![[Note#Heading]]`, `![[Note#^block]]`), expanded once every
 * note is rendered, as Quartz expands them when it writes a page
 * (`quartz/components/renderPage.tsx`): the whole note under its title, the section under a
 * heading, or the block with the id. The embedded content's links are root-relative already,
 * so it needs no rebasing; those to a place on their own page are settled last (`settleEmbeds`).
 */
import type { Element, ElementContent, Root as Hast } from "hast"
import { EXIT, SKIP, visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { idIn } from "../anchors"

/** the id of a block as its note has it: a link is written in lower case (`splitAnchor`) */
export function blockId(blocks: Record<string, Element>, wanted: string): string | undefined {
  if (Object.hasOwn(blocks, wanted)) return wanted
  return Object.keys(blocks).find((id) => id.toLowerCase() === wanted.toLowerCase())
}

/** the ids of the headings are given after those of the blocks, so a block may have a heading's */
export function rehypeBlockIds() {
  return (tree: Hast, file: VFile) => {
    const blocks = file.data.blocks ?? {}
    const known = new Set(Object.values(blocks))
    const headings = new Set<unknown>()
    visit(tree, "element", (node) => {
      if (headerRegex.test(node.tagName) && !known.has(node)) headings.add(node.properties.id)
    })
    for (const [id, block] of Object.entries(blocks)) {
      if (!headings.has(id)) continue
      visit(block, "element", (node) => {
        // a heading in the block may be the one
        if (node.properties.id !== id || (node !== block && headerRegex.test(node.tagName))) return
        node.properties.id = `${id}-block`
        return EXIT
      })
    }
  }
}

/** the id that the block's element has on its page */
export function blockAnchor(blocks: Record<string, Element>, id: string): string {
  let anchor = id
  visit(blocks[id], "element", ({ properties }) => {
    if (properties.id !== `${id}-block`) return
    anchor = `${id}-block`
    return EXIT
  })
  return anchor
}

export interface Transcludable {
  title: string
  tree: Hast
  blocks: Record<string, Element>
}

const isOwnList = (el: Hast["children"][number]) =>
  el.type === "element" &&
  el.tagName === "section" &&
  /references|notation/.test(String(el.properties.className))

const headerRegex = /^h[1-6]$/

function linkToOriginal(href: unknown): Element {
  return {
    type: "element",
    tagName: "a",
    properties: { href: href as string, class: ["internal", "transclude-src"] },
    children: [{ type: "text", value: "Link to original" }],
  }
}

const isFootnotes = (el: Hast["children"][number]): el is Element =>
  el.type === "element" && el.tagName === "section" && "dataFootnotes" in el.properties

const placeOf = ({ tagName, properties: { href } }: Element) =>
  tagName === "a" && typeof href === "string" && href.startsWith("#") ? href.slice(1) : undefined

/** the footnotes that a part of a page refers to, under the numbers they have there */
function footnotesOf(part: ElementContent[], page: Hast): ElementContent[] {
  const section = page.children.find(isFootnotes)
  const list = section?.children.find((el) => el.type === "element" && el.tagName === "ol")
  if (list?.type !== "element") return []
  const wanted = new Set<string>()
  const here = new Set<unknown>()
  const read = (el: ElementContent) =>
    visit(el, "element", (node) => {
      here.add(node.properties.id)
      if ("dataFootnoteRef" in node.properties) wanted.add(placeOf(node) ?? "")
    })
  part.forEach(read)
  const all = list.children.filter((el) => el.type === "element")
  // a footnote may refer to another
  const taken = new Set<Element>()
  for (let before = -1; before !== taken.size;) {
    before = taken.size
    for (const note of all)
      if (wanted.has(String(note.properties.id)) && !taken.has(note)) {
        taken.add(note)
        read(note)
      }
  }
  if (!taken.size) return []
  const notes = all.flatMap((note, i) => {
    if (!taken.has(note)) return []
    const copy = structuredClone(note)
    copy.properties.value = String(i + 1)
    // the way back to a part that is not here
    visit(copy, "element", (node, index, parent) => {
      if (!("dataFootnoteBackref" in node.properties) || here.has(placeOf(node))) return
      parent!.children.splice(index!, 1)
      return [SKIP, index!]
    })
    return [copy]
  })
  return [
    {
      ...section!,
      children: section!.children.map((el) =>
        el === list ? { ...list, children: notes } : structuredClone(el),
      ),
    },
  ]
}

/** the embeds of a page, each with the note it is of */
export type Embeds = Map<Element, string>

/**
 * The embeds of `tree` expanded in place (`tree` is the page's own copy). A note may be embedded
 * several times; one that would embed itself is shown as a circular embed, as in Quartz.
 */
export function expandTransclusions(
  tree: Hast,
  slug: string,
  lookup: (slug: string) => Transcludable | undefined,
  warn: (message: string) => void = console.warn,
): Embeds {
  const embeds: Embeds = new Map()
  /** `around`: what is embedded around the place, note and part */
  const expand = (within: Hast | Element, from: string, around: string[]) =>
    visit(within, "element", (node) => {
      if (node === within || node.tagName !== "blockquote") return
      if (!((node.properties?.className ?? []) as string[]).includes("transclude")) return
      const inner = node.children[0] as Element
      const target = (inner.properties["data-slug"] ?? from) as string
      const blockRef = String(node.properties.dataBlock ?? "")
      const what = target + blockRef
      if (around.includes(what)) {
        warn(`skipping a circular embed: ${slug} -> ${target}`)
        node.children = [
          {
            type: "element",
            tagName: "p",
            properties: { style: "color: var(--secondary);" },
            children: [{ type: "text", value: `Circular transclusion detected: ${target}` }],
          },
        ]
        return SKIP
      }
      const page = lookup(target)
      const content = page && contentOf(page, target, blockRef, inner)
      if (!content) return SKIP
      node.children = content
      embeds.set(node, target)
      expand(node, target, [...around, what])
      return SKIP
    })

  const contentOf = (page: Transcludable, target: string, blockRef: string, inner: Element) => {
    const href = inner.properties?.href
    const part = (content: ElementContent[], href: unknown) => [
      ...structuredClone(content),
      ...footnotesOf(content, page.tree),
      linkToOriginal(href),
    ]
    if (blockRef.startsWith("#^")) {
      const id = blockId(page.blocks, blockRef.slice(2))
      if (id === undefined) {
        warn(`${slug} embeds ${target}${blockRef}, which is not there`)
        return
      }
      let block = page.blocks[id]
      if (block.tagName === "li")
        block = { type: "element", tagName: "ul", properties: {}, children: [block] }
      return part([block], String(href).replace(/#.*$/, `#${blockAnchor(page.blocks, id)}`))
    }
    if (blockRef.startsWith("#")) {
      const heading = idIn(page.tree, blockRef.slice(1))
      if (heading === undefined) return
      let startIdx: number | undefined
      let startDepth: number | undefined
      let endIdx: number | undefined
      for (const [i, el] of page.tree.children.entries()) {
        // the last section ends where the footnotes begin
        if (startIdx !== undefined && isFootnotes(el)) endIdx = i
        if (endIdx !== undefined) break
        if (!(el.type === "element" && headerRegex.test(el.tagName))) continue
        const depth = Number(el.tagName.substring(1))
        if (startIdx === undefined || startDepth === undefined) {
          if (el.properties?.id === heading) {
            startIdx = i
            startDepth = depth
          }
        } else if (depth <= startDepth) endIdx = i
      }
      if (startIdx === undefined) return
      return part(page.tree.children.slice(startIdx, endIdx) as ElementContent[], href)
    }
    return [
      {
        type: "element",
        tagName: "h1",
        properties: {},
        children: [{ type: "text", value: page.title }],
      } satisfies Element,
      // its lists of references and notation stay on its own page, where the citations lead
      ...(structuredClone(page.tree.children.filter((el) => !isOwnList(el))) as ElementContent[]),
      linkToOriginal(href),
    ]
  }

  expand(tree, slug, [slug])
  return embeds
}

/**
 * Each id once on the page, once all links are filled in: the page's own stay as they are, and one
 * that an embed has again gets a number, with the links to it in the embed. What an embed's link
 * `#place` means and the embed does not have is on the page of its note.
 */
export function settleEmbeds(tree: Hast, embeds: Embeds, pageOf: (slug: string) => string): void {
  if (!embeds.size) return
  const taken = new Set<string>()
  const read = (within: Hast | Element, visitor: (node: Element) => void) =>
    visit(within, "element", (node) => {
      if (node !== within) visitor(node)
      // pictures refer to their parts in ways of their own, and have the same where they are the same
      if (node !== within && (embeds.has(node) || node.tagName === "svg")) return SKIP
    })
  const take = ({ properties: { id } }: Element) => void (id && taken.add(String(id)))
  read(tree, take)
  for (const [embed, slug] of embeds) {
    const ids = new Map<string, string>()
    read(embed, ({ properties }) => {
      if (!properties.id) return
      const id = String(properties.id)
      let now = id
      for (let n = 2; taken.has(now); n++) now = `${id}-${n}`
      taken.add(now)
      if (!ids.has(id)) ids.set(id, now)
      properties.id = now
    })
    read(embed, (node) => {
      const { ariaDescribedBy } = node.properties
      if (Array.isArray(ariaDescribedBy))
        node.properties.ariaDescribedBy = ariaDescribedBy.map((id) => ids.get(String(id)) ?? id)
      const place = placeOf(node)
      if (!place) return
      node.properties.href = ids.has(decoded(place))
        ? `#${ids.get(decoded(place))}`
        : `${pageOf(slug)}#${place}`
    })
  }
}

function decoded(place: string): string {
  try {
    return decodeURIComponent(place)
  } catch {
    return place
  }
}
