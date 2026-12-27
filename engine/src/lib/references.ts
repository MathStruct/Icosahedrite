/**
 * Links to blocks (`[[Note#^id]]`), filled in by pass 2 (Q-SPEC-002 §4): one to a theorem without a
 * text of its own is named after it, "Theorem 3 (Yoneda) in *Note*". `rehypeReferences` marks
 * them in pass 1 with the page and the id, since an embedded note is on another page.
 */
import type { Element, Root as Hast } from "hast"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import type { RenderedNote } from "./markdown"
import type { SiteIndex } from "./siteIndex"
import { textOf } from "./transformers/linkContexts"
import type { Feature } from "./transformers/data"
import { blockAnchor, blockId } from "./transformers/transclude"
import { theoremLabel, theoremWords, type Theorem } from "./transformers/theorems"

const mathFeatures = new Set<Feature>(["katex", "mathjax", "typst"])

/** what a link to a block needs of the note it is in */
export type LinkTarget = Pick<RenderedNote, "title" | "blocks" | "theorems" | "features">
type Index = Pick<SiteIndex, "redirects" | "targets">

/** `data-ref`, until now only the id (`ofm.ts`), gets the page: `a/Note#id` */
export function rehypeReferences() {
  return (tree: Hast, file: VFile) => {
    visit(tree, "element", (node) => {
      const { dataRef } = node.properties
      if (node.tagName !== "a" || typeof dataRef !== "string") return
      const slug = node.properties["data-slug"] ?? file.data.slug
      node.properties.dataRef = `${slug}#${dataRef}`
      if (textOf(node).toLowerCase() !== `^${dataRef}`.toLowerCase()) return
      node.properties.dataRefText = slug === file.data.slug ? "here" : "there"
    })
  }
}

export interface Reference {
  /** the note, or nothing where the page is none */
  note?: LinkTarget
  /** the block's id as the page has it; a link is written in lower case */
  id?: string
  theorem?: Theorem
}

export function resolve(ref: string, { targets, redirects }: Index): Reference {
  const at = ref.lastIndexOf("#")
  const slug = ref.slice(0, at)
  const note = targets.get(redirects.get(slug) ?? slug)
  if (!note) return {}
  const id = blockId(note.blocks, ref.slice(at + 1))
  return { note, id, theorem: id === undefined ? undefined : note.theorems[id] }
}

/** the marked links of a page, in place; returns what the names' formulas need */
export function fillReferences(tree: Hast, index: Index, locale: string): Feature[] {
  const features = new Set<Feature>()
  visit(tree, "element", (node: Element) => {
    const { dataRef, dataRefText, href } = node.properties
    if (typeof dataRef !== "string") return
    delete node.properties.dataRef
    delete node.properties.dataRefText
    const { note, id, theorem } = resolve(dataRef, index)
    if (!note || id === undefined) return
    node.properties.href = String(href).replace(/#.*$/, `#${blockAnchor(note.blocks, id)}`)
    if (!theorem || !dataRefText) return
    node.children = structuredClone(theoremLabel(theorem, locale))
    if (dataRefText === "there")
      node.children.push(
        { type: "text", value: theoremWords(locale).in },
        {
          type: "element",
          tagName: "em",
          properties: {},
          children: [{ type: "text", value: note.title }],
        },
      )
    if (theorem.name.some((n) => n.type !== "text"))
      for (const f of note.features) if (mathFeatures.has(f)) features.add(f)
  })
  return [...features]
}

/** the note's links to ids that their page does not have, as written */
export function missingBlocks(tree: Hast, index: Index): string[] {
  const missing = new Set<string>()
  visit(tree, "element", ({ properties: { dataRef } }) => {
    if (typeof dataRef !== "string") return
    const { note, id } = resolve(dataRef, index)
    if (note && id === undefined) missing.add(dataRef.replace(/#([^#]*)$/, "#^$1"))
  })
  return [...missing]
}

/** a note's text for search and descriptions with the names in place of the ids */
export function fillText(text: string, tree: Hast, index: Index): string {
  visit(tree, "element", ({ properties: { dataRef, dataRefText } }) => {
    if (typeof dataRef !== "string" || !dataRefText) return
    const { theorem } = resolve(dataRef, index)
    if (!theorem) return
    const written = new RegExp(`\\^${dataRef.slice(dataRef.lastIndexOf("#") + 1)}(?![-\\w])`, "i")
    text = text.replace(written, () => theorem.label.replace(/<[^>]*>/g, ""))
  })
  return text
}
