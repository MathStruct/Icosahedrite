/**
 * What the markdown pipeline learns about a note besides its HTML, kept on the vfile while it
 * runs (as Quartz keeps it in `vfile.data`) and returned with the page.
 */
import type { Element, Root as Hast } from "hast"
import type { NoteItems, Statement } from "./items"
import type { Theorem } from "./theorems"

export interface TocEntry {
  /** relative to the highest heading in the table of contents, from 0 */
  depth: number
  text: string
  /** the heading's id, without `#` */
  slug: string
}

/** what a page uses that needs a stylesheet or a script (A7, A8 load them only there) */
export type Feature =
  | "katex"
  | "mathjax"
  | "typst"
  | "tikz"
  | "mermaid"
  | "tabs"
  | "callouts"
  | "theorems"
  | "references"
  | "programs"
  | "cards"
  | "code"
  | "highlighting"
  | "transclusion"

declare module "vfile" {
  interface DataMap {
    /** the note's slug */
    slug: string
    /** the note's path in the vault, with `/` */
    relativePath: string
    frontmatter: Record<string, unknown> & { title: string; tags?: string[] }
    /** block ids (`^id`) to their elements, for block transclusion */
    blocks: Record<string, Element>
    /** the theorems with an id, by it */
    theorems: Record<string, Theorem>
    /** those and all others, in the order of the text (`theorems.ts`) */
    statements: Statement[]
    /** what a learner can be asked (`items.ts`) */
    items: NoteItems
    /** the keys of the works it cites */
    citations: string[]
    /** the note's tree, kept for heading and page transclusion */
    htmlAst: Hast
    toc: TocEntry[]
    description: string
    /** the note's text, for search (A6) */
    text: string
    /** root-relative targets of the note's internal links and resources, without anchors */
    links: string[]
    /** the words around the first telling link to each page, as HTML, by the page's slug */
    linkContexts: Record<string, string>
    features: Set<Feature>
    /** set on a translation */
    translation: { lang: string; original?: string }
    /** the slugs of the translations by language, on the original and on each of them */
    translations: Record<string, string>
  }
}

export function useFeature(data: { features?: Set<Feature> }, feature: Feature) {
  ;(data.features ??= new Set()).add(feature)
}
