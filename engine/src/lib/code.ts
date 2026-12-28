/**
 * The site's code beside its notes (E1, E3, E4, E6, Q-ADR-0017), with the option `code`. In a note
 *
 *   [`lens`](@ref)   [[Lenticulum.lens]]   `Lenticulum.lens`   `lib/x/src/lens.jl:42`
 *
 * lead to a symbol's page or to a line of a file. So does `lens` alone, or `lens(x)`, if the code has a
 * symbol of that name (E8, Q-ADR-0021); if it has several, to a page that lists them. And
 *
 *   ```@file lib/x/src/lens.jl#lens
 *   ```
 *
 * shows the definition as it is in the file. A symbol that a note names gets a page,
 * `code/<module>/<name>`, with its signature and docstring. It is a note like any other from there
 * on: it has backlinks and a preview, can have typed edges to it, and is in the graph.
 *
 * With `leanFiles` each Lean file has a page too (E10, `leanPages.ts`), to which its path leads.
 *
 * A table of formalizations is put where its statements are (E9, `formalizations.ts`).
 *
 * All this is done in the text of the notes, before they are parsed.
 */
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, readFile } from "node:fs/promises"
import path from "node:path"
import { globby } from "globby"
import { docMarkdown, readDocumenter } from "./documenter"
import { addFormalizations } from "./formalizations"
import { leanFiles, leanPage } from "./leanPages"
import { slugifyFilePath } from "./path"
import type { CodeOptions } from "./site"
import { languageOf, sourceSlug, type SourcePage } from "./sourcePages"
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
  /** the names in `symbols` by their last part */
  named: ReadonlyMap<string, string[]>
  /** the first parts of the names of this code's own symbols */
  modules: ReadonlySet<string>
  /** the files that something links to, if they have pages of their own (`sourcePages.ts`) */
  linked?: Set<string>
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
  const named = new Map<string, string[]>()
  const own = [...symbols].filter(([, all]) => all.some(({ foreign }) => !foreign))
  const modules = new Set(own.map(([name]) => name.split(".")).flatMap(([m, x]) => (x ? [m] : [])))
  for (const name of symbols.keys())
    named.set(lastOf(name), [...(named.get(lastOf(name)) ?? []), name])
  return { ...place, repo: place.repo.replace(/\/+$/, ""), files, symbols, named, modules }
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
const repositoryUrl = (code: CodeIndex, file: string) =>
  `${code.repo}/blob/${code.commit}/${encodePath(file)}`
/** where a file is shown: on its page (`sourcePages.ts`), or in the repository */
function sourceUrl(code: CodeIndex, file: string, line?: number, end?: number): string {
  if (code.linked && sourceSlug(file)) {
    code.linked.add(file)
    return `/source/${encodePath(file)}${line ? `#l${line}` : ""}`
  }
  const lines = line ? `#L${line}${end && end > line ? `-L${end}` : ""}` : ""
  return repositoryUrl(code, file) + lines
}

const lastOf = (name: string) => name.split(".").at(-1)!
/** a module's page is that of its folder */
export const symbolSlug = (name: string, code: CodeIndex) =>
  `code/${name.split(".").map(encodeSegment).join("/")}` +
  (code.symbols.get(name)?.[0].kind === "module" ? "/index" : "")
const encodeSegment = (segment: string) => segment.replace(/[?#%&\s]/g, "")

/** the name in `symbols` of a definition; Lean's may have been taken */
const symbolAt = ({ name, language }: Definition, code: CodeIndex) =>
  code.symbols.get(name)?.[0].language === language ? name : `${language}.${name}`

const allNamed = (name: string, code: CodeIndex) =>
  (code.named.get(lastOf(name)) ?? []).filter((k) => k === name || k.endsWith(`.${name}`))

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
  const all = allNamed(name, code)
  const documented = all.filter((known) => code.symbols.get(known)!.some(({ doc }) => doc))
  return all.length === 1 ? all[0] : documented.length === 1 ? documented[0] : undefined
}

/**
 * The symbols that a name in backticks may mean; `beside` are the files that the text names with it,
 * the nearest first, and one that has the symbol decides. Else what the code adds to another package's
 * function counts if it is documented here (`size` is not this code's for its `Base.size`), and a
 * plain word is no lemma: `map`, `copy` and `inner` are names in Lean's namespaces.
 */
export function meaningsOf(
  name: string,
  code: CodeIndex,
  { from, beside = [] }: { from?: string; beside?: readonly string[] } = {},
): string[] {
  const named = allNamed(name, code)
  for (const file of beside) {
    const there = named.filter((known) => code.symbols.get(known)!.some((d) => d.file === file))
    if (there.length === 1) return there
  }
  const isWord = /^\p{Ll}+$/u.test(name)
  const all = named.filter((known) =>
    code.symbols
      .get(known)!
      .some(({ foreign, doc, language }) => (!foreign || doc) && !(isWord && language === "lean")),
  )
  const near = all.length > 1 && from ? symbolOf(name, code, from) : undefined
  return near && near.startsWith(`${from!.split(".")[0]}.`) ? [near] : all
}

/** the file that a text names, by its path or by a name that no other has */
function fileOf(name: string, code: CodeIndex): string | undefined {
  if (code.files.has(name)) return name
  if (!/^[^\s*]+\.\w+$/.test(name)) return undefined
  const all = [...code.files.keys()].filter((file) => file.endsWith(`/${name}`))
  return all.length === 1 ? all[0] : undefined
}

/** for a place in a text, the files named in its paragraph, list item or row, those before it first */
function filesBeside(body: string, code: CodeIndex): (at: number) => string[] {
  const named = [...body.matchAll(/`([^`\s]+?\.\w+)(?::\d+(?:[-–]\d+)?)?`/g)].flatMap((match) => {
    const file = fileOf(match[1], code)
    return file ? [{ file, at: match.index }] : []
  })
  const ends = [...body.matchAll(/\n(?=[ \t]*(?:\n|\||[-*+] |\d+[.)] |#))/g)].map(
    ({ index }) => index,
  )
  return (at) => {
    const end = ends.find((e) => e >= at) ?? body.length
    const start = ends.findLast((e) => e < at) ?? 0
    const here = named.filter((n) => n.at >= start && n.at < end)
    const before = here.filter((n) => n.at < at).reverse()
    return [...before, ...here.filter((n) => n.at > at)].map(({ file }) => file)
  }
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
    // one that goes on in the next line of its paragraph names nothing
    /`(?<inline>[^`\n]+)`/,
    /`[^`\n]+(?:\n(?![ \t]*(?:\n|\||[-*+] |#|>))[^`\n]+)+`/,
  ]
    .map(({ source }) => source)
    .join("|"),
  "gmu",
)
const isSymbol = new RegExp(`^${symbolName}$`, "u")
/** `lens`, `lens(x; y)`, `@lens`; one letter is a variable's */
const isBare = new RegExp(`^(@?[\\p{L}_](?=[^(]).*?)(?:\\(.*\\))?$`, "u")

export interface CodeNames {
  /** the address of a symbol, as a link in markdown has it; `alone` if it was named without more */
  hrefOf: (name: string, alone?: boolean) => string | undefined
  /** the address of the page that lists what a name may mean */
  listOf?: (name: string, meanings: string[]) => string | undefined
  /** the address of the page of a file, given by its path or as a Lean module */
  pageOf?: (file: string) => string | undefined
  /** names in backticks that stay as they are */
  plain?: ReadonlySet<string>
  /** whether `[[name]]` is a note's */
  isNote: (name: string) => boolean
  warn: (message: string) => void
  /** the module that names are seen from */
  from?: string
  /** the file that the text is about: what it defines is meant first */
  file?: string
}

/** a text with links in place of the names of code, and with the code of `@file` fences */
export function linkCode(body: string, code: CodeIndex, names: CodeNames): string {
  const { hrefOf, listOf, pageOf, plain, isNote, warn, from, file: about } = names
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
    const language = languageOf(file)
    const source = `[\`${file}:${line}\`](${sourceUrl(code, file, line, end)})`
    return [`${marks}${language}`, ...text.split("\n"), marks, "", source]
      .map((l) => (indent + l).trimEnd())
      .join("\n")
  })
  const beside = filesBeside(shown, code)
  return shown.replace(places, (all, ...rest) => {
    const groups = rest.at(-1) as Record<string, string | undefined>
    const { refText, ref, wiki, label, inline } = groups
    if (refText !== undefined) {
      const name = (ref ?? refText)
        .replace(/^`+|`+$/g, "")
        .replace(/\(.*$/, "")
        .trim()
      const known = isSymbol.test(name)
      const list = () => {
        const meanings = known ? meaningsOf(name, code, { from }) : []
        const href = meanings.length > 1 && listOf?.(name, meanings)
        return href && `[${refText}](${href})`
      }
      const linked = known && (link(refText, name) || list())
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
      const file = fileOf(at[1], code)
      const page = at[2] ? undefined : pageOf?.(file ?? inline)
      if (page && (file || !code.symbols.has(inline))) return `[${all}](${page})`
      if (file)
        return `[${all}](${sourceUrl(code, file, Number(at[2]) || undefined, Number(at[3]) || undefined)})`
      if (inline.includes(".") && code.symbols.has(inline)) return link(all, inline) ?? all
      const name = inline.match(isBare)?.[1]
      if (!name || !isSymbol.test(name.replace(/^@/, "")) || plain?.has(name)) return all
      const files = [...(about ? [about] : []), ...beside(rest.at(-3))]
      const meanings = meaningsOf(name, code, { from, beside: files })
      const href = meanings.length === 1 ? hrefOf(meanings[0], true) : listOf?.(name, meanings)
      return meanings.length && href ? `[${all}](${href})` : all
    }
    return all
  })
}

/** the definition that says what a symbol is: with a docstring, in its own module, a type */
function mainOf(all: readonly Definition[]): Definition {
  const own = all.filter(({ added }) => !added)
  const documented = (some: readonly Definition[]) => some.find(({ doc }) => doc)
  return (
    documented(own) ??
    documented(all) ??
    all.find(({ kind }) => /struct|type/.test(kind)) ??
    own[0] ??
    all[0]
  )
}

/** a definition's file as notes have theirs, from the vault */
const fileFrom = (vault: string, code: CodeIndex, { file }: { file: string }) =>
  path.relative(vault, path.join(code.dir, file)).split(path.sep).join("/")

interface Addresses {
  /** a symbol's page, if it has one */
  hrefOf: (name: string) => string | undefined
  /** a file's page, by its path or module */
  pageOf: (file: string) => string | undefined
  /** where a symbol is shown that has no page: on its file's, or in the repository */
  placeOf: (name: string) => string
  /** a definition's place on its file's page */
  onPage: (definition: Definition) => string | undefined
}

/** a docstring as markdown, with its links; `refs` makes those to pages with an address of their own */
function linkedDoc(
  name: string,
  doc: string,
  code: CodeIndex,
  { hrefOf, pageOf, placeOf }: Addresses,
  refs: (text: string) => string,
): string {
  const from = name.split(".").slice(0, -1).join(".")
  return linkCode(refs(docMarkdown(doc)), code, {
    // a symbol without a page is shown where it is defined
    hrefOf: (other) => (other === name ? undefined : (hrefOf(other) ?? placeOf(other))),
    pageOf,
    isNote: () => false,
    warn: () => {},
    from: code.symbols.get(name)![0].kind === "module" ? name : from,
  })
}

function symbolNote(
  name: string,
  code: CodeIndex,
  addresses: Addresses,
  { vault, locale }: { vault: string; locale: string },
  { formalizes = [], refs }: { formalizes?: readonly string[]; refs: (text: string) => string },
): Note {
  const strings = stringsFor(locale)
  const all = code.symbols.get(name)!
  const main = mainOf(all)
  const documented = [main, ...all.filter((d) => d !== main)].filter(({ doc }) => doc)
  const { language } = main
  const place = ({ file, line, end }: Definition) =>
    `[\`${file}:${line}\`](${sourceUrl(code, file, line, end)})`
  const docs = documented.map(({ doc }) => linkedDoc(name, doc, code, addresses, refs))
  const signed = docs[0] && /^(?: {4}|\t)/.test(docs[0])
  const others = all.filter((definition) => definition !== main)
  const shown = others.slice(0, 20)
  const title = name.replace(/^lean\./, "")
  const inFile = addresses.onPage(main)
  const body = [
    `${main.kind} · ${strings.definedIn} ${place(main)}` +
      (inFile ? ` · [${strings.inItsFile}](${inFile})` : ""),
    ...(signed || main.kind === "module" ? [] : [`\`\`\`${language}\n${main.signature}\n\`\`\``]),
    ...docs,
    ...formalizes,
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
  const file = fileFrom(vault, code, main)
  const slug = symbolSlug(name, code)
  return { file, slug, title, frontmatter: { title, symbol: name, tags: [] }, aliases: [], body }
}

/** the page of a name that means several symbols */
function listNote(
  name: string,
  meanings: string[],
  code: CodeIndex,
  { vault, locale }: { vault: string; locale: string },
): Note {
  const first = code.symbols.get(meanings[0])![0]
  const body = meanings.map((meaning) => {
    const all = code.symbols.get(meaning)!
    const { kind, file, line, end } = mainOf(all)
    const place = `[\`${file}:${line}\`](${sourceUrl(code, file, line, end)})`
    return `- [\`${meaning}\`](/${symbolSlug(meaning, code)}): ${kind}, ${stringsFor(locale).definedIn} ${place}`
  })
  return {
    ...{ file: fileFrom(vault, code, first), slug: listSlug(name), title: name, aliases: [] },
    ...{ frontmatter: { title: name, symbol: name, tags: [] }, body: body.join("\n") },
  }
}
const listSlug = (name: string) => `code/${encodeSegment(name)}`

/** the module that a file beside the code is about: `lib/Mycelium.jl/energy.md` */
function moduleOf(file: string, code: CodeIndex): string | undefined {
  const folders = file.split("/").slice(0, -1).reverse()
  const names = folders.map((folder) => folder.replace(/\.jl$/, ""))
  return names.find((name) => code.modules.has(name))
}

/**
 * The vault's notes with links to the code, and a page for each symbol that they name; returns the pages
 * of the source files that are linked to, with `sourcePages`.
 */
export function addCode(
  vault: Vault,
  { ...code }: CodeIndex,
  locale: string,
  warn: (message: string) => void,
  {
    plain = [],
    leanFiles: withFiles = false,
    sourcePages = false,
  }: Pick<CodeOptions, "plain" | "leanFiles" | "sourcePages"> = {},
): SourcePage[] {
  if (sourcePages) code.linked = new Set()
  const used = new Set<string>()
  /** those that a note names with their module or as a link, which are in the graph */
  const linked = new Set<string>()
  /** the files' pages that a note names, which are in the graph too */
  const linkedFiles = new Set<string>()
  const lists = new Map<string, string[]>()
  const listOf = (name: string, meanings: string[]) => {
    if (!meanings.length) return undefined
    lists.set(name, meanings)
    for (const meaning of meanings) use(meaning, true)
    return `/${listSlug(name)}`
  }
  const stays = new Set(plain)
  const lean = withFiles ? leanFiles(code.files) : new Map<string, never>()
  const byModule = new Map([...lean.values()].map((page) => [page.module, page]))
  const hrefTo = (slug: string) => `/${slug}`.replace(/\/index$/, "/")
  const pageOf = (file: string) => {
    const page = lean.get(file) ?? byModule.get(file)
    return page && hrefTo(page.slug)
  }
  const onPage = ({ file, line }: Definition) => {
    const page = lean.get(file)
    const id = page?.ids.get(line)
    return id && `${hrefTo(page!.slug)}#${id}`
  }
  const placeOf = (name: string) => {
    const [first] = code.symbols.get(name)!
    return onPage(first) ?? sourceUrl(code, first.file, first.line, first.end)
  }
  const use = (name: string, alone = false) => {
    used.add(name)
    if (!alone) linked.add(name)
    return hrefTo(symbolSlug(name, code))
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
  const hrefOf = (name: string) => (used.has(name) ? use(name, true) : undefined)
  const addresses: Addresses = { hrefOf, pageOf, placeOf, onPage }
  const documenter = readDocumenter(vault.notes, {
    ...{ code, warn, use: (name: string) => use(name, true) },
    symbolOf: (name, from) => symbolOf(name, code, from),
    mainOf: (name) => mainOf(code.symbols.get(name)!),
  })
  // `[[factors]]` in a note is the note of that name, if a page of Documenter's has it too
  const theirs = new Set(documenter.pages.map(({ slug }) => slug))
  if (theirs.size)
    vault.index = new Map(
      Array.from(vault.index, ([name, all]) => {
        const notes = all.filter((slug) => !theirs.has(slug))
        return [name, notes.length ? notes : all]
      }),
    )
  const notes = [...vault.notes]
  const formalized = addFormalizations(vault.notes, code, (name) => use(name, true), locale, warn)
  for (const note of [...vault.notes, ...vault.cards]) {
    const from = documenter.from.get(note) ?? moduleOf(note.file, code)
    note.body = linkCode(documenter.refs(note.body), code, {
      ...{ hrefOf: use, listOf, plain: stays, isNote, from },
      pageOf: (file) => {
        const href = pageOf(file)
        if (href) linkedFiles.add(href)
        return href
      },
      warn: (message) => warn(`${note.file}: ${message}`),
    })
    if (note.frontmatter.edges) note.frontmatter.edges = inEdges(note.frontmatter.edges)
  }
  const slugs = new Set(vault.notes.map(({ slug }) => slug))
  const pages = [...used].sort()
  const made = [
    ...pages.map((name) =>
      symbolNote(
        name,
        code,
        addresses,
        { vault: vault.dir, locale },
        {
          formalizes: formalized.of.get(name),
          refs: documenter.refs,
        },
      ),
    ),
    ...[...lists]
      .sort()
      .map(([name, meanings]) => listNote(name, meanings, code, { vault: vault.dir, locale })),
  ]
  // `vault/Topic/Note.md` in a file's text is that note
  const noteAt = (written: string) =>
    notes.find(({ file }) => written === file || written.endsWith(`/${file}`))
  for (const page of lean.values()) {
    const { title, body } = leanPage(page, code.files.get(page.file)!, {
      pageOf: (d) => hrefOf(symbolAt(d, code)),
      moduleHref: pageOf,
      sourceUrl: (...place) => sourceUrl(code, ...place),
      strings: stringsFor(locale),
      linked: (text, from) =>
        linkCode(
          text.replace(/`([^`\n]+\.md)`/g, (all, written: string) => {
            const note = noteAt(written)
            return note ? `[[${note.slug}|${note.title}]]` : all
          }),
          code,
          {
            hrefOf: (name) => hrefOf(name) ?? placeOf(name),
            pageOf,
            isNote: () => false,
            warn: () => {},
            from,
            file: page.file,
          },
        ),
    })
    const file = fileFrom(vault.dir, code, page)
    const frontmatter: Note["frontmatter"] = {
      title,
      symbol: page.module,
      codeFile: true,
      tags: [],
    }
    if (linkedFiles.has(hrefTo(page.slug))) linked.add(page.module)
    made.push({ file, slug: page.slug, title, frontmatter, aliases: [], body })
  }
  for (const page of made) {
    if (!linked.has(page.frontmatter.symbol as string)) page.frontmatter.mentioned = true
    if (slugs.has(page.slug)) warn(`${page.title} has no page: there is a note ${page.slug}`)
    else vault.notes.push(page)
    slugs.add(page.slug)
  }
  return [...(code.linked ?? [])].sort().map((file) => ({
    ...{ slug: sourceSlug(file)!, file, text: code.files.get(file)! },
    href: repositoryUrl(code, file),
  }))
}
