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
 *
 * Exercises are written the same way. Proofs, hints and solutions (C2, Q-ADR-0010) are a
 * `details.fold`, linked to and named alike; they may stand in the quote of what they belong to.
 *
 * A flashcard (F1, Q-ADR-0013) with a title is a fold that shows the title, its front; one without
 * is a text with gaps, `==…==` or `\cloze{…}` in a formula, shown in full.
 */
import type { Element, ElementContent, Root as Hast } from "hast"
import { toString } from "hast-util-to-string"
import type { Root } from "mdast"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { useFeature } from "./data"
import { hasGap, type Statement } from "./items"
import { inlineHtml } from "./linkContexts"
import { chainFor, type MathEngine } from "./math"
import { translationLocales } from "./translations"

/** the kinds, and the count each is part of; those without one go by their name, and a fold's
 * title stands after its word as written: "Proof of (1)" */
const kinds = {
  theorem: "theorem",
  lemma: "theorem",
  proposition: "theorem",
  corollary: "theorem",
  conjecture: "theorem",
  exercise: "exercise",
  definition: undefined,
  example: undefined,
  remark: undefined,
  proof: "fold",
  hint: "fold",
  solution: "fold",
  flashcard: "fold",
} as const
export type TheoremKind = keyof typeof kinds
const folds = (kind: TheoremKind) => kinds[kind] === "fold"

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
    exercise: "Exercise",
    proof: "Proof",
    hint: "Hint",
    solution: "Solution",
    flashcard: "Flashcard",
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
    exercise: "Aufgabe",
    proof: "Beweis",
    hint: "Hinweis",
    solution: "Lösung",
    flashcard: "Karteikarte",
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
    exercise: "习题",
    proof: "证明",
    hint: "提示",
    solution: "解答",
    flashcard: "抽认卡",
    in: "，见 ",
  },
}
export const theoremWords = (locale: string) => words[locale.split("-")[0]] ?? words.en

export interface Theorem {
  kind: TheoremKind
  /** counted, or the source's as written; none where the note has only one */
  number?: string
  /** what is in brackets after the number, or after a fold's word */
  name: ElementContent[]
  /** "Theorem 3 (Yoneda)" as HTML that needs no stylesheet, in the note's language */
  label: string
}

const directive = /^\[!(\w+)\]([+-]?)[ \t]*/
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
      const [, word, sign] = first.value.match(directive) ?? []
      const kind = word?.toLowerCase() as TheoremKind
      if (!word || !Object.hasOwn(kinds, kind)) return
      useFeature(file.data, "theorems")

      first.value = first.value.replace(directive, "")
      const number = folds(kind) ? undefined : first.value.match(writtenNumber)?.[1]
      if (number) first.value = first.value.replace(writtenNumber, "")
      const last = title.children.at(-1)!
      let id: string | undefined
      if (last.type === "text") {
        id = last.value.match(idAtEnd)?.[1]
        last.value = last.value.replace(idAtEnd, "").trimEnd()
      }
      title.data = { hProperties: { dataTheoremName: true } }
      const titled = title.children.some((c) => c.type !== "text" || c.value.trim())
      const fold = folds(kind) && (kind !== "flashcard" || titled)
      node.data = {
        hName: fold ? "details" : "div",
        hProperties: {
          className: [fold ? "fold" : "theorem"],
          dataKind: kind,
          dataNumber: number,
          id,
          // a proof is there to be read, the others are asked for
          open: (fold && (sign === "+" || (kind === "proof" && sign !== "-"))) || undefined,
        },
      }
    })
  }
}

export const isTheorem = (node: Element) =>
  node.tagName === "div" &&
  Array.isArray(node.properties.className) &&
  node.properties.className[0] === "theorem"

const isFold = (node: Element) =>
  node.tagName === "details" &&
  Array.isArray(node.properties.className) &&
  node.properties.className[0] === "fold"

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

/** "Theorem 3 (Yoneda)", "Proof of (1)"; what stands before the name is one text */
export function theoremLabel(
  { kind, number, name }: Pick<Theorem, "kind" | "number" | "name">,
  locale: string,
): ElementContent[] {
  const word = theoremWords(locale)[kind] + (number ? ` ${number}` : "")
  if (!name.length) return [{ type: "text", value: word }]
  // a flashcard's front speaks for itself
  if (folds(kind)) return [{ type: "text", value: kind === "flashcard" ? "" : `${word} ` }, ...name]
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
export function rehypeTheorems({
  engines,
  locale,
  macros,
}: {
  engines: MathEngine[]
  locale: string
  macros?: Record<string, string>
}) {
  return () => (tree: Hast, file: VFile) => {
    const found: Element[] = []
    visit(tree, "element", (node) => {
      if (isTheorem(node) || isFold(node)) found.push(node)
    })
    if (!found.length) return
    const { frontmatter, translation, blocks = {} } = file.data
    const own = localeOf(frontmatter, translation, locale)
    const typst = chainFor(frontmatter, engines).includes("typst")
    /** the count a theorem is part of, if it is counted */
    const countOf = ({ properties: p }: Element) => {
      const count = kinds[p.dataKind as TheoremKind]
      return p.dataNumber || count === "fold" ? undefined : count
    }
    const total = { theorem: 0, exercise: 0 }
    for (const node of found) {
      const count = countOf(node)
      if (count) total[count]++
    }
    const theorems: Record<string, Theorem> = (file.data.theorems = {})
    const counted = { theorem: 0, exercise: 0 }
    const statements: Statement[] = (file.data.statements = [])

    for (const node of found) {
      const elements = node.children.filter((c): c is Element => c.type === "element")
      const title = elements.find((c) => c.properties.dataTheoremName !== undefined)
      const body = elements.filter((c) => c !== title)
      const kind = node.properties.dataKind as TheoremKind
      const written = node.properties.dataNumber
      const count = countOf(node)
      const number = written
        ? String(written)
        : count && total[count] > 1
          ? String(++counted[count])
          : undefined
      const fold = isFold(node)
      const gaps = kind === "flashcard" && !fold
      const titled = trimmed(title?.children ?? [])
      const name = fold ? titled : withoutBrackets(titled)

      const label: Element = {
        type: "element",
        tagName: "strong",
        properties: {},
        children: theoremLabel({ kind, number, name }, own),
      }
      if (!folds(kind)) label.children.push({ type: "text", value: "." })
      const statement: Statement = {
        ...{ kind, node, label, content: node, named: name.length > 0 },
        title: toString({ type: "root", children: theoremLabel({ kind, number, name }, own) }),
      }
      statements.push(statement)
      const lead: ElementContent[] = [label, { type: "text", value: " " }]
      node.children = node.children.filter((c) => c !== title)
      if (kind === "flashcard" && !(fold ? body.length : hasGap(node)))
        file.message(`a flashcard has ${fold ? "no back" : "neither a title nor a gap"}`)
      // what holds the text, and the id: a browser opens a fold for a link into it, not to it
      let content = node
      if (fold) {
        content = { type: "element", tagName: "div", properties: {}, children: node.children }
        node.children = [
          { type: "element", tagName: "summary", properties: {}, children: [label] },
          content,
        ]
      } else if (gaps) {
        // no label: it reads as part of the note
      } else if (body[0]?.tagName === "p") body[0].children.unshift(...lead)
      else
        node.children.unshift({ type: "element", tagName: "p", properties: {}, children: [label] })
      const { id: ownId, open } = node.properties
      node.properties = fold ? { className: ["fold"], open } : { className: ["theorem"] }

      // an id in the last line is the theorem's, as one after it is
      let last = body.at(-1)
      // on a line of its own it was given to the block above, and left an empty paragraph
      const alone =
        body.length > 1 &&
        last?.tagName === "p" &&
        last.children.every((c) => c.type === "text" && !c.value.trim())
      if (alone) {
        content.children = content.children.filter((c) => c !== last)
        last = body.at(-2)
      }
      // a hint is of use before the back is seen
      const hints = body.filter((c) => c.properties.dataKind === "hint")
      if (kind === "flashcard" && fold && hints.length) {
        content.children = content.children.filter((c) => !hints.includes(c as Element))
        const card: Element = { ...node }
        node.tagName = "div"
        node.properties = { className: ["flashcard"] }
        node.children = [card, ...hints]
      }
      const id = ownId ?? (alone || last?.tagName === "p" ? last?.properties.id : undefined)
      statement.content = content
      if (typeof id !== "string") continue
      statement.id = id
      if (last?.properties.id === id) delete last.properties.id
      if (blocks[id] && blocks[id] !== node && blocks[id] !== last)
        file.message(`the id ^${id} is used twice`)
      content.properties.id = id
      blocks[id] = node
      const html = inlineHtml(theoremLabel({ kind, number, name }, own), { typst, macros })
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
    for (const theorem of Object.values(file.data.theorems ?? {})) {
      const name = theorem.name.slice(1, folds(theorem.kind) ? undefined : -2)
      theorem.name = unlinked(structuredClone(name))
    }
  }
}
