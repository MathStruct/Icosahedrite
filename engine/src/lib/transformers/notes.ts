/**
 * The smaller steps of the pipeline, ported from Quartz's transformers of the same purpose:
 * the title heading (`titleHeading.ts`), the table of contents (`toc.ts`), heading ids and
 * anchors (`gfm.ts`), the description (`description.ts`).
 */
import Slugger from "github-slugger"
import type { Element, Root as Hast } from "hast"
import type { Options as AutolinkOptions } from "rehype-autolink-headings"
import { toString as hastToString } from "hast-util-to-string"
import type { Root } from "mdast"
import { toString } from "mdast-util-to-string"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import type { TocEntry } from "./data"

/**
 * Notes open with `# <note name>`, which the page already shows as its title: a leading level-1
 * heading whose text is the title is dropped. Runs before the table of contents.
 */
export function remarkDropTitleHeading() {
  return (tree: Root, file: VFile) => {
    const first = tree.children[0]
    if (!first || first.type !== "heading" || first.depth !== 1) return
    const title = file.data.frontmatter?.title
    if (typeof title !== "string") return
    if (toString(first).trim().toLowerCase() === title.trim().toLowerCase()) tree.children.shift()
  }
}

/** headings up to level 3, when there are at least two; `enableToc: false` turns it off */
export function remarkTableOfContents(maxDepth = 3, minEntries = 1) {
  return (tree: Root, file: VFile) => {
    const display = file.data.frontmatter?.enableToc ?? true
    if (!display || display === "false") return
    const slugger = new Slugger()
    const toc: TocEntry[] = []
    let highestDepth = maxDepth
    visit(tree, "heading", (node) => {
      if (node.depth > maxDepth) return
      const text = toString(node)
      highestDepth = Math.min(highestDepth, node.depth)
      toc.push({ depth: node.depth, text, slug: slugger.slug(text) })
    })
    if (toc.length > 0 && toc.length > minEntries) {
      file.data.toc = toc.map((entry) => ({ ...entry, depth: entry.depth - highestDepth }))
    }
  }
}

/** the anchor link appended to each heading (rehype-autolink-headings) */
export const headingAnchor: AutolinkOptions = {
  behavior: "append",
  properties: { role: "anchor", ariaHidden: "true", tabIndex: -1, "data-no-popover": "true" },
  content: {
    type: "element",
    tagName: "svg",
    properties: {
      width: 18,
      height: 18,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    children: [
      {
        type: "element",
        tagName: "path",
        properties: { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" },
        children: [],
      },
      {
        type: "element",
        tagName: "path",
        properties: { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" },
        children: [],
      },
    ],
  } as Element,
}

const escapeHTML = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")

const urlRegex =
  /(https?:\/\/)?(?<domain>([\da-z\.-]+)\.([a-z\.]{2,6})(:\d+)?)(?<path>[\/\w\.-]*)(\?[\/\w\.=&;-]*)?/g

/**
 * The description (frontmatter `description`, or the first sentences up to 150 characters, at
 * most 300) and the text, both HTML-escaped with external links shortened to domain and path.
 * Runs before math is rendered, so formulas count as their source.
 */
export function rehypeDescription(descriptionLength = 150, maxDescriptionLength = 300) {
  return (tree: Hast, file: VFile) => {
    const fmDescription = file.data.frontmatter?.description
    const text = escapeHTML(hastToString(tree)).replace(urlRegex, "$<domain>$<path>")
    file.data.text = text
    if (typeof fmDescription === "string" && fmDescription) {
      file.data.description = fmDescription.replace(urlRegex, "$<domain>$<path>")
      return
    }
    const sentences = text.replace(/\s+/g, " ").split(/\.\s/)
    let desc = ""
    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i]
      if (!sentence) break
      const current = sentence.endsWith(".") ? sentence : sentence + "."
      const nextLength = desc.length + current.length + (desc ? 1 : 0)
      if (nextLength <= descriptionLength || i === 0) desc += (desc ? " " : "") + current
      else break
    }
    file.data.description =
      desc.length > maxDescriptionLength ? desc.slice(0, maxDescriptionLength) + "..." : desc
  }
}

/**
 * Each table in a `div.table-container`, which scrolls it sideways, and a column's alignment as
 * `style="text-align:…"` instead of the obsolete `align` (as Quartz's `htmlToJsx` writes them).
 */
export function rehypeTableContainers() {
  return (tree: Hast) => {
    visit(tree, "element", (node, index, parent) => {
      if ((node.tagName === "th" || node.tagName === "td") && node.properties.align) {
        node.properties.style = `text-align:${node.properties.align}`
        delete node.properties.align
      }
      if (node.tagName !== "table" || !parent || index === undefined) return
      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["table-container"] },
        children: [node],
      }
      return index + 1
    })
  }
}
