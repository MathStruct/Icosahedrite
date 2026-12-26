/**
 * Documenter.jl's pages as notes (E2, Q-ADR-0023): the blocks and links that they are written with, in
 * a note that has one of them. Needs the option `code`.
 *
 *   # [Beliefs](@id beliefs)       an address of its own for `[…](@ref beliefs)`
 *   ```@meta                       `CurrentModule`: where names are seen from
 *   ```@autodocs                   `Modules`, `Pages`, `Public`, `Private`: a list of what is documented,
 *                                  each with its first sentence, leading to the symbols' pages
 *   ```@docs                       the docstrings of the symbols named
 *   ```@index                      their names alone
 *   ```@example, @repl             an example (E7); `@setup` too, unseen
 *   ```@bibliography, [k](@cite)   the site's works (C5)
 *
 * and ``math`` and `!!! note` as in a docstring. `@contents` goes, since a page has one beside it;
 * `@eval` and `@raw` are reported.
 */
import path from "node:path"
import type { CodeIndex } from "./code"
import { slugifyFilePath } from "./path"
import type { Definition } from "./sources"
import type { Note } from "./vault"

/** Documenter's markdown as the engine's; in a docstring a title is within the symbol's page */
export function docMarkdown(doc: string, { docstring = true } = {}): string {
  return outsideCode(
    doc,
    (part) => {
      return cited(
        (docstring ? part.replace(/^(#{1,4}) /gm, "##$1 ") : part)
          .replace(/(?<!`)``(?!`)([^`]+?)``(?!`)/g, (_all, tex: string) => `$${tex.trim()}$`)
          .replace(
            /^!!! *(\w+)(?: +"([^"]*)")?[^\n]*\n((?:(?: {4}|\t)[^\n]*(?:\n|$)|[ \t]*\n(?= {4}|\t))*)/gm,
            (_all, kind: string, title = "", text: string) =>
              `> [!${kind}] ${title}\n` +
              text.replace(/\n$/, "").replace(/^(?: {4}|\t)?/gm, "> ") +
              "\n",
          ),
      )
    },
    (fence) =>
      fence
        .replace(/^```math\s*\n([\s\S]*?)^```/m, (_all, tex: string) => `$$\n${tex}$$`)
        .replace(/^```(?:jldoctest|@example|@repl)[^\n]*/, "```julia"),
  )
}

/** a text with what stands between its fences changed, and the fences; Literate's have four ticks */
function outsideCode(
  text: string,
  change: (part: string) => string,
  changeFence = (fence: string) => fence,
): string {
  const fence = /^(`{3,})[\s\S]*?^\1`*[ \t]*$/gm
  let at = 0
  let out = ""
  for (const { 0: all, index } of text.matchAll(fence)) {
    out += change(text.slice(at, index)) + changeFence(all)
    at = index + all.length
  }
  return out + change(text.slice(at))
}

/** `[a, b](@cite)`, `[a](@citet)`, `[a; Theorem 3](@cite)` as `[@a; @b]`, `@a`, `[@a, Theorem 3]` */
const cited = (text: string) =>
  text.replace(
    /\[([^\[\]]+)\]\(@(cite[tp]?|Cite[tp]?|citealt|citealp|nocite)\*?\)/g,
    (_all, written: string, how: string) => {
      const [names, place] = written.split(/;\s*/, 2)
      const keys = names.split(",").map((key) => `@${key.trim()}`)
      if (how === "nocite") return ""
      if (how.toLowerCase() === "citet" && !place) return keys.join(", ")
      return `[${keys.join("; ")}${place ? `, ${place.trim()}` : ""}]`
    },
  )

const block = /^```@(\w+)([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm
const isDocumenter =
  /^```@(?:meta|docs|autodocs|index|contents|bibliography|eval|raw|setup)\b|^#{1,6} \[[^\n]*\]\(@id [^)\n]+\)/m
const titled = /^(#{1,6}) \[([^\n]*)\]\(@id ([^)\n]+)\)[ \t]*$/gm

/** `[text](../page.md#title)`, `![](assets/a.png "title")`, without those in code */
const relative =
  /(!?\[(?:[^\[\]\n]|\[[^\[\]\n]*\])*\])\((?![a-z][a-z\d+.-]*:|[/#@<])([^()\s#]+)([#\s][^()\n]*)?\)(?![^\n`]*`(?:[^\n`]*`[^\n`]*`)*[^\n`]*$)/gim

/** `Pages = ["a.jl", "b.jl"]` of a block */
function settings(text: string): Map<string, string[]> {
  const found = new Map<string, string[]>()
  for (const [, key, list, one] of text.matchAll(/^\s*(\w+)\s*=\s*(?:\[([^\]]*)\]|([^\n]+))/gm))
    found.set(
      key,
      (list ?? one)
        .split(",")
        .map((item) => item.trim().replace(/^"|"$/g, ""))
        .filter(Boolean),
    )
  return found
}

/** a docstring's text without the signature it may begin with */
const textOf = (doc: string) => doc.replace(/^(?:(?: {4}|\t)[^\n]*\n|\s*\n)+/, "").trim()

/** the first sentence of a text; one within a formula, code or brackets does not end */
export function firstSentence(text: string): string {
  const paragraph = text.split(/\n[ \t]*\n|\n(?=[ \t]*(?:[-*+] |\d+[.)] |```|#|>|\|))/)[0]
  if (/^(?:#|```|\||>|\$\$)/.test(paragraph)) return ""
  const flat = paragraph.replace(/\s+/g, " ").trim()
  const masked = flat.replace(/`[^`]*`|\$[^$]*\$|\([^()]*\)|\[[^\]]*\]/g, (m) =>
    "x".repeat(m.length),
  )
  const end = masked.search(
    /(?<!\b(?:e\.g|i\.e|cf|resp|vs|al|eq|Eq|Fig|Sec|Thm|no|p|[A-Z]))[.!?](?= |$)/,
  )
  return (end < 0 ? flat : flat.slice(0, end)).replace(/[.:]$/, "")
}

export interface DocumenterNames {
  code: CodeIndex
  /** the address of a symbol's page, which is made for it */
  use: (symbol: string) => string
  symbolOf: (name: string, from?: string) => string | undefined
  /** the definition that says what a symbol is */
  mainOf: (symbol: string) => Definition
  warn: (message: string) => void
}

export interface Documented {
  /** the module that each page's names are seen from */
  from: ReadonlyMap<Note, string>
  /** the pages, whose names lead to no note: they are linked to by their id */
  pages: readonly Note[]
  /** links to the pages' own addresses, `[text](@ref id)`, as wikilinks */
  refs: (text: string) => string
}

const order = ["module", "type", "function", "macro", "constant"]
const groupOf = ({ kind }: Definition) =>
  /struct|type|class|inductive|abbrev/.test(kind)
    ? "type"
    : kind === "module" || kind === "macro"
      ? kind
      : /const|enum/.test(kind)
        ? "constant"
        : "function"

export function readDocumenter(
  notes: readonly Note[],
  { code, use, symbolOf, mainOf, warn }: DocumenterNames,
): Documented {
  const from = new Map<Note, string>()
  const pages = notes.filter(({ body }) => isDocumenter.test(body))
  const addresses = new Map<string, string>()
  for (const note of pages)
    note.body = note.body.replace(titled, (_all, marks: string, title: string, id: string) => {
      // links have no formulas or code in their anchor's name
      const place = marks === "#" ? note.slug : `${note.slug}#${title.replace(/[`[\]|]/g, "")}`
      if (addresses.has(id.trim())) warn(`${note.file}: the id ${id} is used twice`)
      addresses.set(id.trim(), place)
      return `${marks} ${title}`
    })
  const refs = (text: string) =>
    text.replace(/\[([^\[\]\n]*)\]\(@ref\s+([^)\n]+)\)/g, (all, label: string, id: string) => {
      const place = addresses.get(id.trim().replace(/^"|"$/g, ""))
      return place === undefined ? all : `[[${place}|${label}]]`
    })

  const shown = new Set<string>()
  /** the documented symbols that a block asks for, as their files have them */
  const asked = (wanted: Map<string, string[]>, current: string | undefined): string[] => {
    const modules = wanted.get("Modules") ?? (current ? [current] : [])
    const files = wanted.get("Pages")
    const is = (key: string) => wanted.get(key)?.[0] !== "false"
    const kinds = wanted.get("Order")?.map((kind) => kind.replace(/^:/, ""))
    const all = [...code.symbols].flatMap(([name, definitions]) => {
      const documented = definitions.filter(
        ({ doc, file, language }) =>
          doc &&
          // Lean's namespace may have a module's name
          (language === "julia" || files?.some((f) => f.endsWith(".lean"))) &&
          (!files || files.some((f) => file === f || file.endsWith(`/${f}`))),
      )
      if (!documented.length) return []
      const [main] = documented
      const here = (d: Definition) =>
        !modules.length ||
        modules.some((m) => name.startsWith(`${m}.`) || name === m || d.module === m)
      if (!documented.some(here) || (kinds && !kinds.includes(groupOf(main)))) return []
      if (main.exported ? !is("Public") : !is("Private")) return []
      const place = files
        ? files.findIndex((f) => main.file === f || main.file.endsWith(`/${f}`))
        : 0
      return [{ name, main, place }]
    })
    const rank = (d: Definition) => (kinds ?? order).indexOf(groupOf(d))
    return all
      .sort(
        (a, b) =>
          rank(a.main) - rank(b.main) ||
          a.place - b.place ||
          (a.main.file < b.main.file
            ? -1
            : a.main.file > b.main.file
              ? 1
              : a.main.line - b.main.line),
      )
      .map(({ name }) => name)
  }
  const plainName = (name: string, current: string | undefined) =>
    (current && name.startsWith(`${current}.`) ? name.slice(current.length + 1) : name).replace(
      /^lean\./,
      "",
    )

  for (const note of pages) {
    let current: string | undefined
    let all = false
    const say = (message: string) => warn(`${note.file}: ${message}`)
    const text = note.body.replace(block, (written, kind: string, rest: string, inner: string) => {
      const wanted = settings(inner)
      if (kind === "meta") {
        current = wanted.get("CurrentModule")?.[0] ?? current
        return ""
      }
      if (kind === "contents") return ""
      if (kind === "bibliography") {
        // with `Pages` it is of the works that these cite, as every page has it
        if (!wanted.has("Pages")) all = true
        return ""
      }
      if (kind === "example" || kind === "repl" || kind === "setup") {
        const name = rest.match(/^\s+([\w-]+)/)?.[1] ?? ""
        const lines = kind === "setup" ? inner.replace(/\S[ \t]*$/gm, "$& # hide") : inner
        return `\`\`\`julia @example ${name}\n${lines}\`\`\``
      }
      if (kind === "docs") {
        const names = inner.split("\n").map((l) => l.trim())
        return names
          .filter(Boolean)
          .map((name) => {
            const symbol = symbolOf(name.replace(/\(.*$/, ""), current)
            if (!symbol) say(`@docs: there is no ${name} in the site's code`)
            if (!symbol) return ""
            shown.add(symbol)
            const { signature, language, doc: written } = mainOf(symbol)
            const doc = docMarkdown(written)
            const signed = /^(?: {4}|\t)/.test(doc)
            const head = signed ? "" : `\`\`\`${language}\n${signature}\n\`\`\`\n\n`
            return `**[\`${plainName(symbol, current)}\`](${use(symbol)})**\n\n${head}${doc}`
          })
          .join("\n\n")
      }
      if (kind === "autodocs" || kind === "index") {
        const symbols = asked(wanted, current)
        if (!symbols.length)
          say(`@${kind} finds nothing: ${inner.trim().replace(/\s*\n\s*/g, ", ")}`)
        const within = wanted.get("Modules")?.length === 1 ? wanted.get("Modules")![0] : current
        const link = (name: string) => `[\`${plainName(name, within)}\`](${use(name)})`
        if (kind === "index") {
          const last = (name: string) =>
            name
              .split(".")
              .at(-1)!
              .replace(/^[@_]+/, "")
          const sorted = [...symbols].sort((a, b) => last(a).localeCompare(last(b), "en"))
          return `> [!abstract]- Index (${sorted.length})\n> ${sorted.map(link).join(" · ")}`
        }
        return symbols
          .map((name) => {
            shown.add(name)
            const sentence = firstSentence(textOf(docMarkdown(mainOf(name).doc)))
            return `- ${link(name)}${sentence && `: ${sentence}`}`
          })
          .join("\n")
      }
      if (kind === "eval" || kind === "raw") {
        say(`@${kind} is Documenter's alone and left out`)
        return ""
      }
      return written
    })
    // the blocks of formulas and the like; an example has been made one of the engine's
    note.body = docMarkdown(text, { docstring: false })
    // its links and pictures are given from the page's own folder
    note.body = outsideCode(note.body, (part) =>
      part.replace(relative, (_all, before: string, target: string, rest = "") => {
        const place = path.posix.join(path.posix.dirname(note.file), decodeURI(target))
        return `${before}(/${slugifyFilePath(place)}${rest})`
      }),
    )
    // Documenter names a page after its first title
    const title = note.body.match(/^\s*# (.+?)[ \t]*$/m)
    if (title && !note.body.slice(0, title.index).trim()) {
      note.body = note.body.slice(title.index! + title[0].length)
      note.title = note.frontmatter.title = title[1].replace(/[`*]/g, "")
    }
    if (all) note.frontmatter.bibliography = "all"
    if (current) from.set(note, current)
  }
  if (shown.size) {
    const own = [...code.symbols].filter(([, all]) => all.some(({ exported }) => exported))
    const list = (names: string[]) =>
      names.slice(0, 20).join(", ") + (names.length > 20 ? `, … (${names.length})` : "")
    const bare = own.filter(([, all]) => !all.some(({ doc }) => doc)).map(([name]) => name)
    if (bare.length) warn(`exported without a docstring: ${list(bare)}`)
    const missing = own
      .filter(([name, all]) => all.some(({ doc }) => doc) && !shown.has(name))
      .map(([name]) => name)
    if (missing.length) warn(`exported and in no @docs or @autodocs: ${list(missing)}`)
  }
  return { from, pages, refs }
}
