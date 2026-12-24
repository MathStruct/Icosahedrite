/**
 * The words around each internal link (C6): what the linked page shows with the backlink, so
 * that a reader sees why a page links to it. Taken from the text itself while formulas are still
 * their source: they are written as MathML, which browsers draw without a stylesheet or a font, as the
 * page shown on need not have KaTeX's.
 */
import type { Element, ElementContent, Root as Hast, RootContent } from "hast"
import katex from "katex"
import type { VFile } from "vfile"
import { escapeHTML, unescapeHTML } from "../escape"
import { chainFor, looksLikeLatex, type MathEngine } from "./math"

/** a context's longest text, in characters; a formula counts as one */
const maxLength = 200
/** a formula with a longer source is left out */
const maxFormula = 80
/** fewer words than this beside the links ("Related: …") say nothing */
const minWords = 3

const blocks = new Set(
  "p li td th tr dt dd h1 h2 h3 h4 h5 h6 div section figcaption summary details ul ol dl table thead tbody blockquote pre".split(
    " ",
  ),
)
const skipped = new Set(["svg", "img", "video", "audio", "iframe", "style", "script", "sup"])

interface Piece {
  text: string
  code?: boolean
  /** a formula's source; its `text` is one letter in its place */
  math?: string
  /** the page linked to */
  link?: string
  /** the block linked to, if the link has no text of its own (`../references.ts`) */
  ref?: string
}

const words = new Intl.Segmenter("en", { granularity: "word" })
const sentences = new Intl.Segmenter("en", { granularity: "sentence" })
const abbreviation =
  /(?:^|[\s(])(?:e\.g|i\.e|cf|resp|vs|Def|Thm|Prop|Lem|Cor|Eq|Fig|Sec|Ch|No|Dr|Prof|al|pp?|z\.B|d\.h|bzw|vgl|Nr|[A-Z])\.\s*$/

const classesOf = (node: Element) => (node.properties.className ?? []) as string[]

/** the text of a block without the blocks in it, spaces collapsed */
function piecesOf(block: Element): Piece[] {
  const pieces: Piece[] = []
  let space = true
  const add = (piece: Piece) => {
    let text = piece.text.replace(/\s+/g, " ")
    if (space) text = text.replace(/^ /, "")
    if (!text) return
    space = text.endsWith(" ")
    pieces.push({ ...piece, text })
  }
  const walk = (nodes: readonly (ElementContent | RootContent)[], within: Omit<Piece, "text">) => {
    for (const node of nodes) {
      if (node.type === "text") add({ ...within, text: node.value })
      if (node.type !== "element" || blocks.has(node.tagName) || skipped.has(node.tagName)) continue
      if (node.tagName === "br") add({ text: " " })
      else if (node.tagName === "code" && classesOf(node).includes("language-math"))
        add({ ...within, text: "X", math: textOf(node) })
      else if (node.tagName === "code") walk(node.children, { ...within, code: true })
      else {
        const link = node.properties["data-slug"]
        const ref = node.properties.dataRefText && String(node.properties.dataRef)
        walk(node.children, {
          ...within,
          ...(typeof link === "string" && { link }),
          ...(ref && { ref }),
        })
      }
    }
  }
  walk(block.children, {})
  return pieces
}

export function textOf(node: Element): string {
  return node.children
    .map((c) => (c.type === "text" ? c.value : c.type === "element" ? textOf(c) : ""))
    .join("")
}

/** whether there is enough beside the links to say something */
function saysSomething(pieces: readonly Piece[]): boolean {
  const text = pieces.map((p) => (p.link ? " " : p.text)).join("")
  let count = 0
  for (const { isWordLike } of words.segment(text))
    if (isWordLike && ++count >= minWords) return true
  return false
}

/** the pieces between two offsets of their text */
function cut(pieces: readonly Piece[], from: number, to: number): Piece[] {
  const result: Piece[] = []
  let at = 0
  for (const piece of pieces) {
    const text = piece.text.slice(Math.max(0, from - at), Math.max(0, to - at))
    if (text) result.push({ ...piece, text })
    at += piece.text.length
  }
  return result
}

/** the sentence with the link at `start`–`end`, shortened to the words nearest to it */
function around(pieces: readonly Piece[], start: number, end: number): Piece[] {
  const text = pieces.map((p) => p.text).join("")
  let from = 0
  let to = text.length
  let begin = 0
  for (const { segment, index } of sentences.segment(text)) {
    const stop = index + segment.length
    if (abbreviation.test(text.slice(begin, stop)) && stop < text.length) continue
    if (begin <= start) from = begin
    if (stop >= end) {
      to = stop
      break
    }
    begin = stop
  }
  while (text[to - 1] === " ") to--
  if (to - from <= maxLength) return cut(pieces, from, to)

  const spare = Math.max(0, maxLength - (end - start))
  let left = Math.max(from, (start - Math.max(spare / 2, spare - (to - end))) | 0)
  let right = Math.min(to, left + Math.max(maxLength, end - start))
  if (left > from) {
    const space = text.indexOf(" ", left)
    left = space >= 0 && space < start ? space + 1 : start
  }
  if (right < to) {
    const space = text.lastIndexOf(" ", right)
    right = space > end ? space : end
  }
  return [
    ...(left > from ? [{ text: "… " }] : []),
    ...cut(pieces, left, right),
    ...(right < to ? [{ text: " …" }] : []),
  ]
}

/**
 * KaTeX names a letter's alphabet by `mathvariant`, which browsers follow for `normal` alone: the
 * letters of the alphabet itself instead. Bold and sans-serif are left to `Backlinks.astro`'s style.
 */
const alphabets: Record<string, { from: number; digits?: number; own: Record<string, string> }> = {
  script: {
    from: 0x1d49c,
    own: { B: "ℬ", E: "ℰ", F: "ℱ", H: "ℋ", I: "ℐ", L: "ℒ", M: "ℳ", R: "ℛ", e: "ℯ", g: "ℊ", o: "ℴ" },
  },
  fraktur: { from: 0x1d504, own: { C: "ℭ", H: "ℌ", I: "ℑ", R: "ℜ", Z: "ℨ" } },
  "double-struck": {
    from: 0x1d538,
    digits: 0x1d7d8,
    own: { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" },
  },
}

function lettersThemselves(mathml: string): string {
  return mathml.replace(
    /<(m[a-z]+) mathvariant="([a-z-]+)">([^<]*)</g,
    (all, tag: string, variant: string, text: string) => {
      const alphabet = alphabets[variant]
      // an entity is no letter
      if (!alphabet || text.includes("&")) return all
      const { from, digits, own } = alphabet
      const letter = (c: string) => {
        if (own[c]) return own[c]
        if (/[A-Z]/.test(c)) return String.fromCodePoint(from + c.charCodeAt(0) - 65)
        if (/[a-z]/.test(c)) return String.fromCodePoint(from + 26 + c.charCodeAt(0) - 97)
        if (digits && /\d/.test(c)) return String.fromCodePoint(digits + Number(c))
        return c
      }
      return `<${tag}>${[...text].map(letter).join("")}<`
    },
  )
}

/** how a note's formulas are to be read */
export interface MathReading {
  /** may be Typst */
  typst?: boolean
  /** the vault's, for KaTeX */
  macros?: Record<string, string>
}

/** as MathML, a long one too */
export const wholeFormula = (source: string, how: MathReading) => formula(source, how, Infinity)

/** as MathML; as its source where it is Typst's, or KaTeX cannot read it */
function formula(source: string, how: MathReading, most = maxFormula): string {
  if (source.length > most) return "…"
  // what is no LaTeX and has a name or a group may be Typst; `x + 1` is the same in both
  const other = how.typst && !looksLikeLatex(source) && /[a-zA-Z]{2}|[_^]\(|"/.test(source)
  if (!other) {
    try {
      const html = katex.renderToString(source, {
        output: "mathml",
        strict: false,
        macros: { ...how.macros, "\\cloze": "#1" },
      })
      const math = html.match(/<semantics>(.*)<annotation/s)
      if (math) return `<math>${lettersThemselves(math[1])}</math>`
    } catch {
      // a macro the note itself defines, or an error that the note reports itself
    }
  }
  return `<code>${escapeHTML(source.trim())}</code>`
}

function toHtml(pieces: readonly Piece[], target: string, how: MathReading): string {
  return pieces
    .map(({ text, math, code, link, ref }) => {
      let html = math === undefined ? escapeHTML(text) : formula(math, how)
      if (code) html = `<code>${html}</code>`
      if (ref) html = `<i data-ref="${escapeHTML(ref)}">${html}</i>`
      return link === target ? `<b>${html}</b>` : html
    })
    .join("")
    .replaceAll("</b><b>", "")
}

/** the name of a theorem or the like, as a context has it */
export const inlineHtml = (nodes: ElementContent[], how: MathReading): string =>
  toHtml(piecesOf({ type: "element", tagName: "p", properties: {}, children: nodes }), "", how)

/** a context with the names of the theorems it links to, known once all notes are rendered */
export const fillContext = (
  context: string,
  labelOf: (ref: string) => string | undefined,
): string =>
  context.replace(
    /<i data-ref="([^"]*)">(.*?)<\/i>/g,
    (_all, ref: string, text: string) => labelOf(unescapeHTML(ref)) ?? text,
  )

/** for each page linked to, the first context that says something, as HTML */
export function linkContexts(tree: Hast, how: MathReading = {}): Record<string, string> {
  const contexts: Record<string, string> = {}

  const read = (pieces: readonly Piece[]) => {
    let at = 0
    for (const [i, { link, text }] of pieces.entries()) {
      const start = at
      at += text.length
      if (link === undefined || Object.hasOwn(contexts, link) || pieces[i - 1]?.link === link)
        continue
      let end = at
      for (let j = i + 1; pieces[j]?.link === link; j++) end += pieces[j].text.length
      const context = around(pieces, start, end)
      if (saysSomething(context)) contexts[link] = toHtml(context, link, how)
    }
  }
  const walk = (nodes: readonly (ElementContent | RootContent)[]) => {
    for (const node of nodes) {
      if (node.type !== "element" || classesOf(node).includes("transclude")) continue
      if (blocks.has(node.tagName) && node.tagName !== "pre") {
        const pieces = piecesOf(node)
        if (pieces.some((p) => p.link !== undefined)) read(pieces)
      }
      walk(node.children)
      // a cell with little more than a link is read with its row, where its own text gave nothing
      if (node.tagName === "tr") {
        const cells = node.children.flatMap((c) => (c.type === "element" ? [piecesOf(c)] : []))
        const filled = cells.filter((cell) => cell.length)
        read(filled.flatMap((cell, i) => (i ? [{ text: " · " }, ...cell] : cell)))
      }
    }
  }
  walk([
    {
      type: "element",
      tagName: "div",
      properties: {},
      children: tree.children as ElementContent[],
    },
  ])
  return contexts
}

/** after the links are resolved and before math is rendered */
export function rehypeLinkContexts(engines: MathEngine[], macros?: Record<string, string>) {
  return () => (tree: Hast, file: VFile) => {
    const typst = chainFor(file.data.frontmatter, engines).includes("typst")
    file.data.linkContexts = linkContexts(tree, { typst, macros })
  }
}
