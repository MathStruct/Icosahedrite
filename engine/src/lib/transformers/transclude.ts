/**
 * Embeds of notes (`![[Note]]`, `![[Note#Heading]]`, `![[Note#^block]]`), expanded once every
 * note is rendered, as Quartz expands them when it writes a page
 * (`quartz/components/renderPage.tsx`): the whole note under its title, the section under a
 * heading, or the block with the id. The embedded content's links are root-relative already,
 * so it needs no rebasing.
 */
import type { Element, ElementContent, Root as Hast } from "hast"
import { visit } from "unist-util-visit"
import { idIn } from "../anchors"

/** the id of a block as its note has it: a link is written in lower case (`splitAnchor`) */
export function blockId(blocks: Record<string, Element>, wanted: string): string | undefined {
  if (Object.hasOwn(blocks, wanted)) return wanted
  return Object.keys(blocks).find((id) => id.toLowerCase() === wanted.toLowerCase())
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

/**
 * The embeds of `tree` expanded in place (`tree` is the page's own copy). As in Quartz, a note
 * embedded twice on one page, or embedding the page itself, is shown as a circular embed.
 */
export function expandTransclusions(
  tree: Hast,
  slug: string,
  lookup: (slug: string) => Transcludable | undefined,
  warn: (message: string) => void = console.warn,
): void {
  const visited = new Set<string>([slug])
  visit(tree, "element", (node) => {
    if (node.tagName !== "blockquote") return
    if (!((node.properties?.className ?? []) as string[]).includes("transclude")) return
    const inner = node.children[0] as Element
    const target = (inner.properties["data-slug"] ?? slug) as string
    if (visited.has(target)) {
      warn(`skipping a circular embed: ${slug} -> ${target}`)
      node.children = [
        {
          type: "element",
          tagName: "p",
          properties: { style: "color: var(--secondary);" },
          children: [{ type: "text", value: `Circular transclusion detected: ${target}` }],
        },
      ]
      return
    }
    visited.add(target)
    const page = lookup(target)
    if (!page) return

    let blockRef = node.properties.dataBlock as string | undefined
    if (blockRef?.startsWith("#^")) {
      const id = blockId(page.blocks, blockRef.slice(2))
      let block: Element | undefined = id === undefined ? undefined : page.blocks[id]
      if (!block) {
        warn(`${slug} embeds ${target}${blockRef}, which is not there`)
        return
      }
      if (block.tagName === "li") {
        block = { type: "element", tagName: "ul", properties: {}, children: [block] }
      }
      node.children = [
        structuredClone(block),
        linkToOriginal(String(inner.properties?.href).replace(/#.*$/, `#${id}`)),
      ]
    } else if (blockRef?.startsWith("#")) {
      const heading = idIn(page.tree, blockRef.slice(1))
      if (heading === undefined) return
      let startIdx: number | undefined
      let startDepth: number | undefined
      let endIdx: number | undefined
      for (const [i, el] of page.tree.children.entries()) {
        if (!(el.type === "element" && headerRegex.test(el.tagName))) continue
        const depth = Number(el.tagName.substring(1))
        if (startIdx === undefined || startDepth === undefined) {
          if (el.properties?.id === heading) {
            startIdx = i
            startDepth = depth
          }
        } else if (depth <= startDepth) {
          endIdx = i
          break
        }
      }
      if (startIdx === undefined) return
      node.children = [
        ...(structuredClone(page.tree.children.slice(startIdx, endIdx)) as ElementContent[]),
        linkToOriginal(inner.properties?.href),
      ]
    } else {
      node.children = [
        {
          type: "element",
          tagName: "h1",
          properties: {},
          children: [{ type: "text", value: page.title }],
        },
        // its lists of references and notation stay on its own page, where the citations lead
        ...(structuredClone(page.tree.children.filter((el) => !isOwnList(el))) as ElementContent[]),
        linkToOriginal(inner.properties?.href),
      ]
    }
  })
}
