/**
 * The macros of a vault (Q-ADR-0014): `macros.tex` and `macros.typ` in its root, known in every note.
 *
 *     \newcommand{\Cat}{\mathcal{C}}       % [[Category|a category]]
 *     \newcommand{\Hom}[2]{\Cat(#1, #2)}   % [[Hom Functor|the morphisms]] from one object to another
 *     \DeclareMathOperator*{\colim}{colim}
 *
 * A comment behind a macro says what it stands for; the first link in it is its definition, where
 * the symbol leads in each formula. A note with `notation: true` ends with a list of those it uses,
 * one with `notation: all` of all.
 */
import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Element, ElementContent, Root } from "hast"
import katex from "katex"
import { visit } from "unist-util-visit"
import { visitParents } from "unist-util-visit-parents"
import type { VFile } from "vfile"
import { rootRelative } from "../path"
import { stringsFor } from "../strings"
import { chainFor, type MathEngine } from "./math"
import { slugOfUrl, type LinkContext } from "./links"

export interface Macro {
  /** with its backslash */
  name: string
  args: number
  body: string
  /** `\operatorname`, and whether its limits stand below it */
  operator?: "" | "*"
  /** the comment behind it */
  about?: { before: string; target: string; text: string; after: string } | { before: string }
}

export interface Macros {
  tex: Macro[]
  /** `#let` lines, before each formula in Typst */
  typst: string
}

export const noMacros: Macros = { tex: [], typst: "" }

/** the end of the group that opens at `at`, or -1 */
function groupEnd(text: string, at: number): number {
  let depth = 0
  for (let i = at; i < text.length; i++) {
    if (text[i] === "\\") i++
    else if (text[i] === "{") depth++
    else if (text[i] === "}" && --depth === 0) return i
  }
  return -1
}

function aboutOf(comment: string): Macro["about"] {
  const text = comment.trim()
  if (!text) return undefined
  const link = text.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/)
  if (!link) return { before: text }
  const [all, target, label] = link
  const at = link.index!
  return {
    before: text.slice(0, at),
    target: target.trim(),
    text: (label ?? target).trim(),
    after: text.slice(at + all.length),
  }
}

const command =
  /\\(?:newcommand|renewcommand|providecommand|DeclareMathOperator)(\*?)\s*(?:\{\s*(\\[a-zA-Z]+)\s*\}|(\\[a-zA-Z]+))\s*(?:\[(\d)\])?\s*(?=\{)/y

/** the macros a `macros.tex` defines, and what in it could not be read */
export function parseMacros(source: string): { macros: Macro[]; problems: string[] } {
  const macros = new Map<string, Macro>()
  const problems: string[] = []
  let at = 0
  while (at < source.length) {
    const rest = source.slice(at)
    const skip = rest.match(/^(?:\s+|%.*)/)
    if (skip) {
      at += skip[0].length
      continue
    }
    command.lastIndex = at
    const found = command.exec(source)
    const end = found ? groupEnd(source, command.lastIndex) : -1
    if (!found || end < 0) {
      const line = rest.split("\n", 1)[0]
      problems.push(line.trim())
      at += line.length + 1
      continue
    }
    const [all, star, braced, bare, args] = found
    const body = source
      .slice(command.lastIndex + 1, end)
      .replace(/(?<!\\)%.*\n\s*/g, "")
      .replace(/\s*\n\s*/g, "")
    const comment = source.slice(end + 1).match(/^[ \t]*%(.*)/)
    const name = braced ?? bare
    macros.set(name, {
      ...{ name, args: Number(args ?? 0), body },
      ...(all.startsWith("\\DeclareMathOperator") && { operator: star as "" | "*" }),
      about: aboutOf(comment?.[1] ?? ""),
    })
    at = end + 1 + (comment?.[0].length ?? 0)
  }
  return { macros: [...macros.values()], problems }
}

const readOr = (file: string) =>
  readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return ""
    throw error
  })

export async function readMacros(
  vault: string,
  warn: (message: string) => void = () => {},
): Promise<Macros> {
  const { macros, problems } = parseMacros(await readOr(path.join(vault, "macros.tex")))
  for (const line of problems) warn(`macros.tex: no macro is read from: ${line}`)
  return { tex: macros, typst: (await readOr(path.join(vault, "macros.typ"))).trim() }
}

const definitionOf = ({ about }: Macro) => (about && "target" in about ? about : undefined)

const plain = ({ operator, body }: Macro) =>
  operator === undefined ? body : `\\operatorname${operator}{${body}}`

/** the macro's body marked as number `n`, where that changes nothing of how it is set */
function marked(macro: Macro, n: number, all: Record<string, string>): string {
  const { operator, body } = macro
  const mark = (inner: string) => `\\htmlData{define=${n}}{${inner}}`
  if (operator !== undefined) return `\\operatorname${operator}{${mark(body)}}`
  type Node = { type: string; family?: string }
  let nodes: Node[]
  try {
    const parse = (katex as unknown as { __parse(s: string, o: object): Node[] }).__parse
    nodes = parse(body.replace(/#\d/g, "x"), { strict: false, macros: { ...all } })
  } catch {
    // a part of a formula
    return body
  }
  const [{ type, family } = { type: "" }] = nodes
  if (nodes.length === 1 && family === "rel") return `\\mathrel{${mark(body)}}`
  if (nodes.length === 1 && family === "bin") return `\\mathbin{${mark(body)}}`
  const own = type === "operatorname" && nodes.length === 1
  const inner = own && body.match(/^\s*(\\operatorname\*?)\s*\{(.*)\}\s*$/s)
  if (inner) return `${inner[1]}{${mark(inner[2])}}`
  // a sum has limits, and a line may break at a relation
  if (nodes.some((node) => node.type === "op" || /^(rel|bin)$/.test(node.family ?? ""))) return body
  return mark(body)
}

/** for KaTeX; `mark` for the links to the definitions (`linkDefinitions`) */
export function katexMacros(macros: readonly Macro[], mark = false): Record<string, string> {
  const all = Object.fromEntries(macros.map((macro) => [macro.name, plain(macro)]))
  if (!mark) return all
  return Object.fromEntries(
    macros.map((macro, n) => [
      macro.name,
      definitionOf(macro) ? marked(macro, n, all) : plain(macro),
    ]),
  )
}

export const mathjaxMacros = (macros: readonly Macro[]) =>
  Object.fromEntries(
    macros.map((macro) => [
      macro.name.slice(1),
      macro.args ? [plain(macro), macro.args] : plain(macro),
    ]),
  )

/** a formula without the vault's macros, for use elsewhere */
export function expandMacros(source: string, macros: readonly Macro[]): string {
  if (!macros.length) return source
  const byName = new Map(macros.map((macro) => [macro.name, macro]))
  // a macro that contains itself ends somewhere
  for (let round = 0; round < 10; round++) {
    let out = ""
    let at = 0
    for (const found of source.matchAll(/\\(?:[a-zA-Z]+|[^])/g)) {
      const macro = byName.get(found[0])
      if (!macro || found.index < at) continue
      let end = found.index + found[0].length
      const args: string[] = []
      while (args.length < macro.args) {
        const start = end + source.slice(end).match(/^\s*/)![0].length
        const close = source[start] === "{" ? groupEnd(source, start) : -1
        const token = source.slice(start).match(/^(\\(?:[a-zA-Z]+|[^])|[^])/)?.[0] ?? ""
        args.push(close < 0 ? token : source.slice(start + 1, close))
        end = close < 0 ? start + token.length : close + 1
        if (!token) break
      }
      const body = plain(macro).replace(/#(\d)/g, (_all, n) => args[Number(n) - 1] ?? "")
      // a base with an index, or an index, stays one; a relation keeps its spaces
      const beside =
        /[\^_]\s*$/.test(source.slice(0, found.index)) || /^\s*[\^_]/.test(source.slice(end))
      const grouped = beside && !/^\\operatorname/.test(body)
      const joined = /[a-zA-Z]/.test(source[end] ?? "") ? " " : ""
      out += source.slice(at, found.index) + (grouped ? `{${body}}` : body + joined)
      at = end
    }
    if (at === 0) break
    source = out + source.slice(at)
  }
  return source
}

/** the marked symbols in KaTeX's output as links to their definitions */
export function linkDefinitions(
  tree: Root,
  slug: string,
  macros: readonly Macro[],
  { index, base }: LinkContext,
) {
  visitParents(tree, "element", (node: Element, parents) => {
    const { dataDefine, ...properties } = node.properties
    if (dataDefine === undefined) return
    node.properties = properties
    // within another link, or another symbol
    if (parents.some((p) => p.type === "element" && p.tagName === "a")) return
    const about = definitionOf(macros[Number(dataDefine)])
    if (!about) return
    const href = rootRelative(slug, about.target, index, base)
    if (slugOfUrl(href, base) === slug) return
    node.tagName = "a"
    // KaTeX hides its HTML from screen readers, so no key may lead into it; the list of the
    // notation is there for both
    Object.assign(node.properties, { href, tabIndex: -1, title: about.text })
    node.properties.className = [...((properties.className as string[]) ?? []), "internal"]
  })
}

const text = (value: string): ElementContent => ({ type: "text", value })

const element = (
  tagName: string,
  properties: Element["properties"],
  children: ElementContent[],
): Element => ({ type: "element", tagName, properties, children })

/** the list a note asks for by `notation`; before math is rendered */
export function rehypeNotation({
  macros,
  engines,
  locale,
  index,
  base,
}: LinkContext & { macros: Macros; engines: MathEngine[]; locale: string }) {
  return () => (tree: Root, file: VFile) => {
    const { frontmatter, slug = "" } = file.data
    const wanted = frontmatter?.notation
    if (wanted !== true && wanted !== "all") return
    if (!chainFor(frontmatter, engines).includes("katex")) return
    const used = new Set<string>()
    if (wanted === true)
      visit(tree, "element", (node: Element) => {
        const classes = node.properties.className
        if (!Array.isArray(classes) || !classes.includes("language-math")) return
        for (const child of node.children)
          if (child.type === "text")
            for (const [name] of child.value.matchAll(/\\[a-zA-Z]+/g)) used.add(name)
      })
    const listed = macros.tex.filter(
      ({ name, about }) => about && (wanted === "all" || used.has(name)),
    )
    if (!listed.length) return
    const rows = listed.map(({ name, args, about }) => {
      const target = about && "target" in about ? about : undefined
      return element("li", {}, [
        element("code", { className: ["language-math", "math-inline"] }, [
          text(`{${name}${"{\\cdot}".repeat(args)}}`),
        ]),
        text(": " + about!.before),
        ...(target
          ? [
              element(
                "a",
                {
                  href: rootRelative(slug, target.target, index, base),
                  className: ["internal", "alias"],
                },
                [text(target.text)],
              ),
              text(target.after),
            ]
          : []),
      ])
    })
    tree.children.push(
      element("section", { className: ["notation"] }, [
        ...(wanted === "all"
          ? []
          : [element("h2", { id: "notation" }, [text(stringsFor(locale).notation)])]),
        element("ul", {}, rows),
      ]),
    )
  }
}
