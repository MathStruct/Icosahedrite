/**
 * The site's code beside its notes (E1, E3, E4, E6, Q-ADR-0017), with the option `code`. In a note
 *
 *   [`lens`](@ref)   [[Lenticulum.lens]]   `Lenticulum.lens`   `lib/x/src/lens.jl:42`
 *
 * lead to a symbol's page or to a line of a file, and
 *
 *   ```@file lib/x/src/lens.jl#lens
 *   ```
 *
 * shows the definition as it is in the file. A symbol that a note names gets a page,
 * `code/<module>/<name>`, with its signature and docstring. It is a note like any other from there
 * on: it has backlinks and a preview, can have typed edges to it, and is in the graph.
 *
 * All this is done in the text of the notes, before they are parsed.
 */
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, readFile } from "node:fs/promises"
import path from "node:path"
import { globby } from "globby"
import { slugifyFilePath } from "./path"
import type { CodeOptions } from "./site"
import { definitionsIn, type Definition } from "./sources"
import { stringsFor } from "./strings"
import type { Note, Vault } from "./vault"

export interface CodeIndex {
  repo: string
  /** the commit the links lead to, so that they keep to their lines */
  commit: string
  dir: string
  files: ReadonlyMap<string, string>
  /** the definitions by name, a function's methods in one list */
  symbols: ReadonlyMap<string, Definition[]>
}

const git = (dir: string, ...args: string[]) =>
  execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: "pipe" }).trim()

/** the code of `ref`, fetched to `cache` */
async function fetched({ repo, ref = "HEAD" }: CodeOptions, cache: string): Promise<string> {
  if (!/^https:\/\//.test(repo) || !/^[\w.\/-]+$/.test(ref) || ref.startsWith("-"))
    throw new Error(`the site's code ${repo} at ${ref} cannot be fetched`)
  const dir = path.join(cache, createHash("sha1").update(repo).digest("hex").slice(0, 12))
  await mkdir(dir, { recursive: true })
  if (!existsSync(path.join(dir, ".git"))) git(dir, "init", "-q")
  git(dir, "fetch", "-q", "--depth", "1", repo, ref)
  git(dir, "checkout", "-q", "-f", "--detach", "FETCH_HEAD")
  return dir
}

export function codeIndex(
  files: ReadonlyMap<string, string>,
  place: Pick<CodeIndex, "repo" | "commit" | "dir">,
): CodeIndex {
  const symbols = new Map<string, Definition[]>()
  for (const definition of definitionsIn(files)) {
    // Lean's namespace may have the name of a Julia module
    const taken = symbols.get(definition.name)?.[0].language
    const name =
      taken && taken !== definition.language ? `lean.${definition.name}` : definition.name
    symbols.set(name, [...(symbols.get(name) ?? []), definition])
  }
  return { ...place, repo: place.repo.replace(/\/+$/, ""), files, symbols }
}

export async function readCode(options: CodeOptions, cache: string): Promise<CodeIndex> {
  const dir = options.dir ?? (await fetched(options, cache))
  const names = await globby(options.sources, { cwd: dir, gitignore: true })
  const read = async (name: string) => [name, await readFile(path.join(dir, name), "utf8")] as const
  const files = new Map(await Promise.all(names.sort().map(read)))
  let commit = options.ref ?? "HEAD"
  try {
    commit = git(dir, "rev-parse", "HEAD")
  } catch {
    // no repository: the links lead to the newest version
  }
  return codeIndex(files, { repo: options.repo, commit, dir })
}

const encodePath = (file: string) => file.split("/").map(encodeURIComponent).join("/")
const sourceUrl = (code: CodeIndex, file: string, line?: number, end?: number) =>
  `${code.repo}/blob/${code.commit}/${encodePath(file)}` +
  (line ? `#L${line}${end && end > line ? `-L${end}` : ""}` : "")

const lastOf = (name: string) => name.split(".").at(-1)!
/** a module's page is that of its folder */
export const symbolSlug = (name: string, code: CodeIndex) =>
  `code/${name.split(".").map(encodeSegment).join("/")}` +
  (code.symbols.get(name)?.[0].kind === "module" ? "/index" : "")
const encodeSegment = (segment: string) => segment.replace(/[?#%&\s]/g, "")

/** the symbol that a name means, seen from a module: `lens`, `Lenticulum.lens` */
export function symbolOf(name: string, code: CodeIndex, from?: string): string | undefined {
  if (code.symbols.has(name)) return name
  if (from) {
    const parts = from.split(".")
    for (; parts.length; parts.pop()) {
      const near = `${parts.join(".")}.${name}`
      if (code.symbols.has(near)) return near
    }
  }
  const all = [...code.symbols.keys()].filter((known) => known.endsWith(`.${name}`))
  const documented = all.filter((known) => code.symbols.get(known)!.some(({ doc }) => doc))
  return all.length === 1 ? all[0] : documented.length === 1 ? documented[0] : undefined
}

const extensions: Record<string, string> = {
  jl: "julia",
  lean: "lean",
  hs: "haskell",
  py: "python",
}
const digest = (text: string) => createHash("sha1").update(text).digest("hex").slice(0, 8)

/** a part of a file: a symbol, a region, lines, or all of it */
export function excerpt(
  code: CodeIndex,
  target: string,
): { text: string; file: string; line: number; end: number; problem?: string } | string {
  const [file, part] = target.split(/#(.*)/, 2)
  const source = code.files.get(file)
  if (source === undefined) return `there is no ${file} in the site's code`
  const lines = source.split("\n")
  const cut = (line: number, end: number, problem?: string) => ({
    ...{ text: lines.slice(line - 1, end).join("\n"), file, line, end, problem },
  })
  if (!part) return cut(1, source.endsWith("\n") ? lines.length - 1 : lines.length)
  const range = part.match(/^L(\d+)(?:-L?(\d+))?(?:@([0-9a-f]+))?$/)
  if (range) {
    const [line, end] = [Number(range[1]), Number(range[2] ?? range[1])]
    if (line < 1 || end < line || end > lines.length) return `${file} has no lines ${part}`
    const found = cut(line, end)
    const now = digest(found.text)
    if (range[3] === now) return found
    const problem = range[3]
      ? `${target}: the lines are not those they were; check them, then write @${now}`
      : `${target}: lines move; name a symbol or region, or write @${now} to be told`
    return { ...found, problem }
  }
  const named = [...code.symbols]
    .filter(([name]) => name === part || lastOf(name) === part || name.endsWith(`.${part}`))
    .flatMap(([, definitions]) => definitions)
    .filter((definition) => definition.file === file)
  const symbol = named.find(({ doc }) => doc) ?? named[0]
  if (symbol) return cut(symbol.line, symbol.end)
  const start = lines.findIndex(
    (l) => l.match(/^\s*(?:#|--|\/\/)\s*region:\s*(.+?)\s*$/)?.[1] === part,
  )
  if (start < 0) return `${file} has no symbol or region ${part}`
  const length = lines.slice(start + 1).findIndex((l) => /^\s*(?:#|--|\/\/)\s*endregion\b/.test(l))
  if (length < 0) return `${file}: the region ${part} has no end`
  return cut(start + 2, start + 1 + length)
}

const symbolName =
  "[\\p{L}_][\\p{L}\\p{N}\\p{M}_!′₀-₉]*(?:\\.@?[\\p{L}_][\\p{L}\\p{N}\\p{M}_!′₀-₉]*)*"
/** what is left alone, and what may name code */
const places = new RegExp(
  [
    // fences, headings, formulas
    /^(?<fence>[ \t]*(?:>[ \t]*)*(?<ticks>`{3,}|~{3,}))[^\n]*\n[\s\S]*?(?:^[ \t]*(?:>[ \t]*)*\k<ticks>[ \t]*$|$(?![\s\S]))/,
    /^#{1,6} [^\n]*$/,
    /\$\$[\s\S]*?\$\$/,
    /\[(?<refText>[^\[\]\n]*)\]\(@ref(?:\s+(?<ref>[^)\n]+))?\)/,
    /!?\[\[(?<wiki>[^\[\]|#\n\\]+)(?:\\?\|(?<label>[^\[\]\n]*))?[^\[\]\n]*\]\]/,
    /!?\[[^\[\]\n]*\]\([^()\n]*\)/,
    /(?<double>``)[^\n]*?``/,
    /`(?<inline>[^`\n]+)`/,
  ]
    .map(({ source }) => source)
    .join("|"),
  "gmu",
)
const isSymbol = new RegExp(`^${symbolName}$`, "u")

export interface CodeNames {
  /** the address of a symbol, as a link in markdown has it */
  hrefOf: (name: string) => string | undefined
  /** whether `[[name]]` is a note's */
  isNote: (name: string) => boolean
  warn: (message: string) => void
  /** the module that names are seen from */
  from?: string
}

/** a text with links in place of the names of code, and with the code of `@file` fences */
export function linkCode(body: string, code: CodeIndex, names: CodeNames): string {
  const { hrefOf, isNote, warn, from } = names
  const link = (text: string, name: string) => {
    const symbol = symbolOf(name, code, from)
    const href = symbol && hrefOf(symbol)
    return href && `[${text}](${href})`
  }
  const fence = /^([ \t]*(?:>[ \t]*)*)```@file[ \t]+(\S+)[ \t]*\n(?:\1[^\n]*\n)*?\1```[ \t]*$/gm
  const shown = body.replace(fence, (_all, indent: string, target: string) => {
    const found = excerpt(code, target)
    if (typeof found === "string") {
      warn(found)
      return `${indent}\`${target}\``
    }
    if (found.problem) warn(found.problem)
    const { text, file, line, end } = found
    const marks = /^\s*```/m.test(text) ? "~~~" : "```"
    const language = extensions[path.posix.extname(file).slice(1)] ?? ""
    const source = `[\`${file}:${line}\`](${sourceUrl(code, file, line, end)})`
    return [`${marks}${language}`, ...text.split("\n"), marks, "", source]
      .map((l) => (indent + l).trimEnd())
      .join("\n")
  })
  return shown.replace(places, (all, ...rest) => {
    const groups = rest.at(-1) as Record<string, string | undefined>
    const { refText, ref, wiki, label, inline } = groups
    if (refText !== undefined) {
      const name = (ref ?? refText)
        .replace(/^`+|`+$/g, "")
        .replace(/\(.*$/, "")
        .trim()
      const linked = isSymbol.test(name) && link(refText, name)
      if (!linked) warn(`@ref: there is no ${name} in the site's code`)
      return linked || refText
    }
    if (wiki !== undefined) {
      const name = wiki.replace(/^src\//, "")
      if ((name === wiki && !name.includes(".")) || all.startsWith("!") || isNote(wiki)) return all
      return link(label || `\`${name}\``, name) ?? all
    }
    if (inline !== undefined) {
      const at = inline.match(/^(.+?)(?::(\d+)(?:[-–](\d+))?)?$/)!
      if (code.files.has(at[1]))
        return `[${all}](${sourceUrl(code, at[1], Number(at[2]) || undefined, Number(at[3]) || undefined)})`
      // the whole name only: `lens` alone may mean anything
      if (inline.includes(".") && code.symbols.has(inline)) return link(all, inline) ?? all
    }
    return all
  })
}

/** Documenter's markdown as the engine's */
export function docMarkdown(doc: string): string {
  const fences = doc.split(/^(```[\s\S]*?^```[ \t]*$)/m)
  return fences
    .map((part, i) => {
      if (i % 2)
        return part
          .replace(/^```math\s*\n([\s\S]*?)^```/m, (_all, tex: string) => `$$\n${tex}$$`)
          .replace(/^```(?:jldoctest|@example|@repl)[^\n]*/, "```julia")
      return (
        part
          .replace(/(?<!`)``(?!`)([^`]+?)``(?!`)/g, (_all, tex: string) => `$${tex.trim()}$`)
          // a title in a docstring is within the symbol's page
          .replace(/^(#{1,4}) /gm, "##$1 ")
          .replace(
            /^!!! *(\w+)(?: +"([^"]*)")?[^\n]*\n((?:(?: {4}|\t)[^\n]*(?:\n|$)|[ \t]*\n(?= {4}|\t))*)/gm,
            (_all, kind: string, title = "", text: string) =>
              `> [!${kind}] ${title}\n` +
              text.replace(/\n$/, "").replace(/^(?: {4}|\t)?/gm, "> ") +
              "\n",
          )
      )
    })
    .join("")
}

function symbolNote(
  name: string,
  code: CodeIndex,
  hrefOf: (name: string) => string | undefined,
  { vault, locale }: { vault: string; locale: string },
): Note {
  const strings = stringsFor(locale)
  const all = code.symbols.get(name)!
  const documented = all.filter(({ doc }) => doc)
  const main = documented[0] ?? all.find(({ kind }) => /struct|type/.test(kind)) ?? all[0]
  const { language } = main
  const from = name.split(".").slice(0, -1).join(".")
  const place = ({ file, line, end }: Definition) =>
    `[\`${file}:${line}\`](${sourceUrl(code, file, line, end)})`
  const docs = documented.map(({ doc }) =>
    linkCode(docMarkdown(doc), code, {
      // a symbol without a page is shown where it is defined
      hrefOf: (other) => {
        const [first] = code.symbols.get(other)!
        return hrefOf(other) ?? sourceUrl(code, first.file, first.line, first.end)
      },
      isNote: () => false,
      warn: () => {},
      from: main.kind === "module" ? name : from,
    }),
  )
  const signed = docs[0] && /^(?: {4}|\t)/.test(docs[0])
  const others = all.filter((definition) => definition !== main)
  const shown = others.slice(0, 20)
  const title = name.replace(/^lean\./, "")
  const body = [
    `${main.kind} · ${strings.definedIn} ${place(main)}`,
    ...(signed || main.kind === "module" ? [] : [`\`\`\`${language}\n${main.signature}\n\`\`\``]),
    ...docs,
    ...(others.length
      ? [
          `### ${strings.otherDefinitions}`,
          shown
            .map((d) => {
              const [head, ...more] = d.signature.split("\n")
              const ticks = head.includes("`") ? "``" : "`"
              return `- ${ticks}${head}${more.length ? " …" : ""}${ticks} ${place(d)}`
            })
            .join("\n") + (others.length > shown.length ? `\n- … ${others.length}` : ""),
        ]
      : []),
  ].join("\n\n")
  const file = path.relative(vault, path.join(code.dir, main.file)).split(path.sep).join("/")
  const slug = symbolSlug(name, code)
  return { file, slug, title, frontmatter: { title, symbol: name, tags: [] }, aliases: [], body }
}

/** the vault's notes with links to the code, and a page for each symbol that they name */
export function addCode(
  vault: Vault,
  code: CodeIndex,
  locale: string,
  warn: (message: string) => void,
): void {
  const used = new Set<string>()
  const use = (name: string) => {
    used.add(name)
    return `/${symbolSlug(name, code)}`.replace(/\/index$/, "/")
  }
  const isNote = (name: string) => vault.index.has(slugifyFilePath(name, false).split("/").at(-1)!)
  const inEdges = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(inEdges)
    if (typeof value === "object" && value !== null)
      return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, inEdges(v)]))
    const written = typeof value === "string" && value.match(/^\[\[([^\[\]|#]+)\]\]$/)?.[1]
    if (!written || isNote(written)) return value
    const symbol = symbolOf(written.replace(/^src\//, ""), code)
    return symbol && (written.startsWith("src/") || written.includes("."))
      ? `[[${use(symbol).slice(1)}]]`
      : value
  }
  for (const note of [...vault.notes, ...vault.cards]) {
    note.body = linkCode(note.body, code, {
      ...{ hrefOf: use, isNote },
      warn: (message) => warn(`${note.file}: ${message}`),
    })
    if (note.frontmatter.edges) note.frontmatter.edges = inEdges(note.frontmatter.edges)
  }
  const slugs = new Set(vault.notes.map(({ slug }) => slug))
  const pages = [...used].sort()
  const hrefOf = (name: string) => (used.has(name) ? use(name) : undefined)
  for (const name of pages) {
    const page = symbolNote(name, code, hrefOf, { vault: vault.dir, locale })
    if (slugs.has(page.slug)) warn(`${name} has no page: there is a note ${page.slug}`)
    else vault.notes.push(page)
    slugs.add(page.slug)
  }
}
