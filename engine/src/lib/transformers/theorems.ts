/**
 * Theorems (C1, Q-ADR-0009): a callout of one of the kinds below, counted through its note.
 *
 *   > [!theorem] Yoneda
 *   > For every functor …
 *
 *   ^thm-yoneda
 *
 * becomes a `div.theorem` that begins "Theorem 3 (Yoneda)."; a link to it without a text of its
 * own (`[[Note#^thm-yoneda]]`) is named after it in pass 2 (`../references.ts`).
 */
import type { Element, ElementContent, Root as Hast } from "hast"
import type { Root } from "mdast"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { useFeature } from "./data"
import { inlineHtml } from "./linkContexts"
import { chainFor, type MathEngine } from "./math"
import { translationLocales } from "./translations"

/** the kinds, and whether they are counted; the others go by their name */
const kinds = {
  theorem: true,
  lemma: true,
  proposition: true,
  corollary: true,
  conjecture: true,
  definition: false,
  example: false,
  remark: false,
}
export type TheoremKind = keyof typeof kinds

/** what the kinds are called, and what stands between a theorem and the note it is in; apart from
 * `../strings.ts`, which the pages' scripts load */
const words: Record<string, Record<TheoremKind | "in", string>> = {
  en: {
    theorem: "Theorem",
    lemma: "Lemma",
    proposition: "Proposition",
    corollary: "Corollary",
    conjecture: "Conjecture",
    definition: "Definition",
    example: "Example",
    remark: "Remark",
    in: " in ",
  },
  de: {
    theorem: "Satz",
    lemma: "Lemma",
    proposition: "Proposition",
    corollary: "Korollar",
    conjecture: "Vermutung",
    definition: "Definition",
    example: "Beispiel",
    remark: "Bemerkung",
    in: " in ",
  },
  zh: {
    theorem: "定理",
    lemma: "引理",
    proposition: "命题",
    corollary: "推论",
    conjecture: "猜想",
    definition: "定义",
    example: "例",
    remark: "注",
    in: "，见 ",
  },
}
export const theoremWords = (locale: string) => words[locale.split("-")[0]] ?? words.en

export interface Theorem {
  kind: TheoremKind
  /** counted, or the source's as written; none where the note has only one */
  number?: string
  /** what is in brackets after the number */
  name: ElementContent[]
  /** "Theorem 3 (Yoneda)" as HTML that needs no stylesheet, in the note's language */
  label: string
}

const directive = /^\[!(\w+)\][+-]?[ \t]*/
const writtenNumber = /^(\d+(?:\.\d+)*[a-z]?)(?:\s+|$)/
const idAtEnd = /(?:^|\s+)\^([-\w]+)\s*$/

/** `> [!theorem] 6.58 (Name) ^id`: marked, its title kept apart from the text */
export function remarkTheorems() {
  return (tree: Root, file: VFile) => {
    visit(tree, "blockquote", (node) => {
      const title = node.children[0]
      if (title?.type !== "paragraph") return
      const first = title.children[0]
      if (first?.type !== "text") return
      const kind = first.value.match(directive)?.[1].toLowerCase()
      if (!kind || !Object.hasOwn(kinds, kind)) return
      useFeature(file.data, "theorems")

      first.value = first.value.replace(directive, "")
      const number = first.value.match(writtenNumber)?.[1]
      if (number) first.value = first.value.replace(writtenNumber, "")
      const last = title.children.at(-1)!
      let id: string | undefined
      if (last.type === "text") {
        id = last.value.match(idAtEnd)?.[1]
        last.value = last.value.replace(idAtEnd, "").trimEnd()
      }
      title.data = { hProperties: { dataTheoremName: true } }
      node.data = {
        hName: "div",
        hProperties: { className: ["theorem"], dataKind: kind, dataNumber: number, id },
      }
    })
  }
}

export const isTheorem = (node: Element) =>
  node.tagName === "div" &&
  Array.isArray(node.properties.className) &&
  node.properties.className[0] === "theorem"

/** the brackets around a whole name, which may have formulas in it, taken off */
function withoutBrackets(name: ElementContent[]): ElementContent[] {
  const text = name.map((n) => (n.type === "text" ? n.value : "x")).join("")
  let depth = 0
  for (const [i, c] of [...text].entries()) {
    if (c === "(") depth++
    if (c === ")") depth--
    if (depth === 0) {
      if (i === 0 || i < [...text].length - 1) return name
      break
    }
  }
  if (depth !== 0 || !text) return name
  const [first, last] = [name[0], name.at(-1)!]
  if (first.type === "text") first.value = first.value.slice(1)
  if (last.type === "text") last.value = last.value.slice(0, -1)
  return name.filter((n) => n.type !== "text" || n.value)
}

/** the name without its links, for use within another link */
function unlinked(nodes: readonly ElementContent[]): ElementContent[] {
  return nodes.flatMap((node): ElementContent[] => {
    if (node.type !== "element") return [node]
    const children = unlinked(node.children)
    return node.tagName === "a" ? children : [{ ...node, children }]
  })
}

/** "Theorem 3 (Yoneda)" */
export function theoremLabel(
  { kind, number, name }: Pick<Theorem, "kind" | "number" | "name">,
  locale: string,
): ElementContent[] {
  const word = theoremWords(locale)[kind] + (number ? ` ${number}` : "")
  if (!name.length) return [{ type: "text", value: word }]
  return [{ type: "text", value: `${word} (` }, ...name, { type: "text", value: ")" }]
}

/** the language of a note's own words */
export const localeOf = (
  frontmatter: Record<string, unknown> | undefined,
  translation: { lang: string } | undefined,
  site: string,
): string =>
  (translation && translationLocales[translation.lang]) ??
  (typeof frontmatter?.lang === "string" ? frontmatter.lang : site)

/**
 * The count, and the label before the text. After the block ids and the links, before math: the
 * formulas in a name are rendered with the rest, in the tree and in `file.data.theorems` alike.
 */
export function rehypeTheorems({ engines, locale }: { engines: MathEngine[]; locale: string }) {
  return () => (tree: Hast, file: VFile) => {
    const found: Element[] = []
    visit(tree, "element", (node) => {
      if (isTheorem(node)) found.push(node)
    })
    if (!found.length) return
    const { frontmatter, translation, blocks = {} } = file.data
    const own = localeOf(frontmatter, translation, locale)
    const typst = chainFor(frontmatter, engines).includes("typst")
    const isCounted = ({ properties: p }: Element) =>
      !p.dataNumber && kinds[p.dataKind as TheoremKind]
    const single = found.filter(isCounted).length === 1
    const theorems: Record<string, Theorem> = (file.data.theorems = {})
    let count = 0

    for (const node of found) {
      const elements = node.children.filter((c): c is Element => c.type === "element")
      const title = elements.find((c) => c.properties.dataTheoremName !== undefined)
      const body = elements.filter((c) => c !== title)
      const kind = node.properties.dataKind as TheoremKind
      const written = node.properties.dataNumber
      const number = written
        ? String(written)
        : isCounted(node) && !single
          ? String(++count)
          : undefined
      const name = withoutBrackets(trimmed(title?.children ?? []))

      const label: Element = {
        type: "element",
        tagName: "strong",
        properties: {},
        children: [...theoremLabel({ kind, number, name }, own), { type: "text", value: "." }],
      }
      const lead: ElementContent[] = [label, { type: "text", value: " " }]
      node.children = node.children.filter((c) => c !== title)
      if (body[0]?.tagName === "p") body[0].children.unshift(...lead)
      else
        node.children.unshift({ type: "element", tagName: "p", properties: {}, children: [label] })
      node.properties = { className: ["theorem"], id: node.properties.id }

      // an id in the last line is the theorem's, as one after it is
      const last = body.at(-1)
      const id = node.properties.id ?? (last?.tagName === "p" ? last.properties.id : undefined)
      if (typeof id !== "string") continue
      if (last?.properties.id === id) delete last.properties.id
      if (blocks[id] && blocks[id] !== node && blocks[id] !== last)
        file.message(`the id ^${id} is used twice`)
      node.properties.id = id
      blocks[id] = node
      const html = inlineHtml(theoremLabel({ kind, number, name }, own), typst)
      theorems[id] = { kind, number, name: label.children, label: html }
    }
    file.data.blocks = blocks
  }
}

function trimmed(nodes: ElementContent[]): ElementContent[] {
  const [first, last] = [nodes[0], nodes.at(-1)]
  if (first?.type === "text") first.value = first.value.trimStart()
  if (last?.type === "text") last.value = last.value.trimEnd()
  return nodes.filter((n) => n.type !== "text" || n.value)
}

/** once math is rendered: `name`, until now the label in the tree, is cut to the name itself */
export function rehypeTheoremNames() {
  return (_tree: Hast, file: VFile) => {
    for (const theorem of Object.values(file.data.theorems ?? {}))
      theorem.name = unlinked(structuredClone(theorem.name.slice(1, -2)))
  }
}
