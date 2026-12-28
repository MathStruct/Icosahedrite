/**
 * The definitions in source files (E1), read from their text: a site's build needs neither Julia nor
 * Lean for it, nor Rust, whose reader is in `rust.ts`. Julia's docstrings, functions, types, macros and constants, by the modules that
 * `include` the files; Lean's declarations with their doc comments, by namespace. What a macro
 * makes is not seen.
 */
import path from "node:path"
import { rustDefinitions, type RustCode } from "./rust"

export interface Definition {
  /** `Lenticulum.GaussianFactor` */
  name: string
  kind: string
  /** as given to `scan` */
  file: string
  /** the first and last line, from 1, without the docstring */
  line: number
  end: number
  signature: string
  /** as markdown the language's tools read; empty if there is none */
  doc: string
  language: "julia" | "lean" | "rust"
  /** a method that the code adds to another package's function: `Base.show` */
  foreign?: boolean
  /** a method added in another module than the function's own */
  added?: boolean
  /** the module it is written in */
  module?: string
  /** whether its module exports it or declares it public */
  exported?: boolean
  /** Lean's `private` */
  hidden?: boolean
  /** Rust: a trait's method as a type has it, `Shape::fmt` */
  ofTrait?: boolean
  /** Rust: the enum or struct whose variant or field it is, and which shows it */
  partOf?: string
  /** Rust: in a test, an example or a benchmark */
  test?: boolean
}

const lineOf = (text: string, at: number) => {
  let line = 1
  for (let i = text.indexOf("\n"); i >= 0 && i < at; i = text.indexOf("\n", i + 1)) line++
  return line
}
const blank = (text: string) => text.replace(/[^\n]/g, " ")

interface Literal {
  start: number
  end: number
  text: string
}

/** Julia's text with blanks for strings and comments, and its strings */
export function maskJulia(source: string): { code: string; strings: Literal[] } {
  const strings: Literal[] = []
  let code = ""
  let at = 0
  /** the end of the string that starts at `from` */
  const stringEnd = (from: number, quote: string, raw: boolean): number => {
    let i = from + quote.length
    while (i < source.length) {
      if (source[i] === "\\") i += 2
      else if (source.startsWith(quote, i)) return i + quote.length
      else if (!raw && source[i] === "$" && source[i + 1] === "(") {
        let depth = 0
        for (i++; i < source.length; i++) {
          if (source[i] === "(") depth++
          else if (source[i] === ")" && --depth === 0) break
          else if (source[i] === '"') {
            i = stringEnd(i, source.startsWith('"""', i) ? '"""' : '"', false) - 1
          }
        }
        i++
      } else i++
    }
    return source.length
  }
  while (at < source.length) {
    const char = source[at]
    let end = at
    if (source.startsWith("#=", at)) {
      let depth = 0
      do {
        if (source.startsWith("#=", end)) [depth, end] = [depth + 1, end + 2]
        else if (source.startsWith("=#", end)) [depth, end] = [depth - 1, end + 2]
        else end++
      } while (depth && end < source.length)
    } else if (char === "#") {
      end = source.indexOf("\n", at)
      if (end < 0) end = source.length
    } else if (char === '"' || char === "`") {
      const quote = source.startsWith(char.repeat(3), at) ? char.repeat(3) : char
      const raw = /[\p{L}\d_]$/u.test(code)
      end = stringEnd(at, quote, raw)
      const text = source.slice(at + quote.length, end - quote.length)
      if (char === '"') strings.push({ start: at, end, text })
    } else if (char === "'" && !/[\p{L}\p{N}_)\]}'.!]$/u.test(code)) {
      const found = source.slice(at).match(/^'(\\[^\n']+|\\'|[^\\\n])'/u)
      if (found) end = at + found[0].length
    }
    if (end === at) code += source[at++]
    else {
      code += blank(source.slice(at, end))
      at = end
    }
  }
  return { code, strings }
}

const word = "[\\p{L}_][\\p{L}\\p{N}\\p{M}_!′₀-₉ᵢₙ]*"
const opens = new Set(
  "function struct macro module baremodule begin let for while if do try quote abstract primitive".split(
    " ",
  ),
)

interface JuliaBlock {
  word: string
  start: number
  end: number
  /** the blocks around it */
  within: JuliaBlock[]
}

/** the blocks of masked Julia; whether each `end` has its beginning */
export function juliaBlocks(code: string): { blocks: JuliaBlock[]; balanced: boolean } {
  const blocks: JuliaBlock[] = []
  const stack: (JuliaBlock | string)[] = []
  let balanced = true
  const tokens = new RegExp(`${word}|[()\\[\\]{}]`, "gu")
  for (const { 0: token, index } of code.matchAll(tokens)) {
    const top = stack.at(-1)
    if (/^[([{]$/.test(token)) stack.push(token)
    else if (/^[)\]}]$/.test(token)) {
      if (typeof top === "string") stack.pop()
      else balanced = false
    } else if (token === "end" || opens.has(token)) {
      // `:end`, `x.end`; a keyword argument `if = …` is none
      if (/(^|[^:]):$|\.$|@$/.test(code.slice(Math.max(0, index - 2), index))) continue
      if (token === "end") {
        // the last index
        if (typeof top === "string") continue
        if (!top) balanced = false
        else {
          top.end = index + 3
          stack.pop()
        }
        continue
      }
      // in a comprehension, and `a[begin]`
      if (typeof top === "string" && (/^(for|if)$/.test(token) || top === "[")) continue
      const within = stack.filter((entry) => typeof entry !== "string")
      const block = { word: token, start: index, end: code.length, within }
      blocks.push(block)
      stack.push(block)
    }
  }
  return { blocks, balanced: balanced && stack.length === 0 }
}

/** what the names in a module stand for: `LC` for `LenticulumCore`, `solve!` for `CommonSolve.solve!` */
export interface JuliaImports {
  aliases: Map<string, string>
  /** functions that a definition in the module adds a method to */
  extended: Map<string, string>
}

/** reads `import A.B as C`, `import A: f, g as h`, `using A: A as B` and `const B = A` */
export function juliaImports(code: string, into: JuliaImports): void {
  const name = `\\.*(?:${word}\\.)*@?${word}`
  const item = `${name}(?:\\s+as\\s+@?${word})?`
  const list = `${item}(?:\\s*,\\s*${item})*`
  const statement = new RegExp(
    `^[ \\t]*(import|using)\\s+(?:(${name})\\s*:(?!:)\\s*)?(${list})`,
    "gmu",
  )
  for (const [, how, from, items] of code.matchAll(statement))
    for (const written of items.split(",")) {
      const [what, as] = written.trim().split(/\s+as\s+/)
      // `using A: A as B` names the module itself
      const path = !from ? what : lastPart(from) === what ? from : `${from}.${what}`
      if (as) into.aliases.set(as, path)
      if (how === "import" && (from || what.includes(".")))
        into.extended.set(as ?? lastPart(what), path)
    }
  const constant = new RegExp(`^[ \\t]*const\\s+(${word})\\s*=\\s*(${name})[ \\t]*$`, "gmu")
  for (const [, as, what] of code.matchAll(constant)) into.aliases.set(as, what)
}
const lastPart = (name: string) => name.split(".").at(-1)!

interface JuliaFile {
  source: string
  code: string
  strings: Literal[]
  blocks: JuliaBlock[]
}

/** the end of a statement that starts at `at`: a line's end outside of brackets and after no operator */
function statementEnd(code: string, at: number, blocks: readonly JuliaBlock[]): number {
  let depth = 0
  for (let i = at; i < code.length; i++) {
    const block = blocks.find(({ start }) => start === i)
    if (block) i = block.end - 1
    else if (/[([{]/.test(code[i])) depth++
    else if (/[)\]}]/.test(code[i])) depth--
    else if (code[i] === "\n" && depth <= 0) {
      const line = code.slice(at, i).trimEnd()
      if (!/([=,+\-*/|&<>?:~∘⊗]|\bwhere|\bin)$/u.test(line)) return at + line.length
    }
  }
  return code.length
}

/** the place after the bracket that closes the one at `at` */
function bracketEnd(code: string, at: number): number {
  let depth = 0
  for (let i = at; i < code.length; i++) {
    if (/[([{]/.test(code[i])) depth++
    else if (/[)\]}]/.test(code[i]) && --depth === 0) return i + 1
  }
  return code.length
}

/** a docstring as it reads: `\\alpha` is written for `\alpha`, and lines are indented alike */
function docText({ text }: Literal, raw: boolean): string {
  const lines = (raw ? text : text.replace(/\\([\\$"])/g, "$1")).replace(/^\n/, "").split("\n")
  const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length)
  // the first line is not indented when it follows the quotes
  const indent = Math.min(...(text.startsWith("\n") ? indents : indents.slice(1)), 80)
  return lines
    .map((line) => (line.startsWith(" ".repeat(indent)) ? line.slice(indent) : line))
    .join("\n")
    .trimEnd()
}

function juliaDefinitions(files: ReadonlyMap<string, string>): Definition[] {
  const parsed = new Map<string, JuliaFile>()
  for (const [file, source] of files) {
    const { code, strings } = maskJulia(source)
    parsed.set(file, { source, code, strings, blocks: juliaBlocks(code).blocks })
  }
  const found: Definition[] = []
  const seen = new Set<string>()
  const allModules = new Set<string>()
  const imports = new Map<string, JuliaImports>()
  const exports = new Map<string, Set<string>>()
  /** definitions with the name still as it is written in a module */
  const written: { definition: Definition; scope: string; name: string; own: boolean }[] = []

  const read = (file: string, prefix: string[]) => {
    const { source, code, strings, blocks } = parsed.get(file)!
    seen.add(file)
    const modules = blocks.filter(({ word }) => /module$/.test(word))
    const moduleName = (block: JuliaBlock) =>
      code.slice(block.start).match(new RegExp(`^\\w+\\s+(${word})`, "u"))?.[1] ?? ""
    /** the modules around a place, or nothing if it is within another block */
    const scopeAt = (at: number): string[] | undefined => {
      const around = blocks.filter(({ start, end }) => start < at && at < end)
      if (around.some((block) => !modules.includes(block))) return undefined
      return [...prefix, ...around.map(moduleName)]
    }

    for (const block of modules) {
      const scope = scopeAt(block.start)
      if (scope) allModules.add([...scope, moduleName(block)].join("."))
    }
    // the statements of each module, without those within its blocks
    const texts = new Map<string, string>()
    let at = 0
    for (const line of code.split("\n")) {
      const scope = scopeAt(at + 1)?.join(".")
      if (scope) texts.set(scope, `${texts.get(scope) ?? ""}${line}\n`)
      at += line.length + 1
    }
    for (const [scope, text] of texts) {
      const names = exports.get(scope) ?? new Set()
      exports.set(scope, names)
      for (const [, list] of text.matchAll(
        /^[ \t]*(?:export|public)[ \t]+((?:[^=(\n]*,[ \t]*\n)*[^=(\n]+)/gm,
      ))
        for (const name of list.split(",")) names.add(name.trim())
      const known = imports.get(scope) ?? { aliases: new Map(), extended: new Map() }
      juliaImports(text, known)
      imports.set(scope, known)
    }

    for (const literal of strings) {
      const before = code.slice(0, literal.start).match(/\binclude\(\s*$/)
      const scope = before && scopeAt(literal.start)
      const included = path.posix.join(path.posix.dirname(file), literal.text)
      if (scope?.length && parsed.has(included) && !seen.has(included)) read(included, scope)
    }

    for (const block of modules) {
      const scope = scopeAt(block.start)
      const literal = strings.findLast((s) => s.end <= block.start)
      if (!scope || !literal || code.slice(literal.end, block.start).trim()) continue
      const raw = /raw$/.test(code.slice(0, literal.start))
      found.push({
        ...{ name: [...scope, moduleName(block)].join("."), kind: "module", file },
        ...{ line: lineOf(source, block.start), end: lineOf(source, block.end - 1) },
        ...{
          signature: `module ${moduleName(block)}`,
          doc: docText(literal, raw),
          language: "julia",
        },
      })
    }

    const starts = new RegExp(
      `^[ \\t]*(?:(?:Base\\.)?@(?:inline|noinline|generated|kwdef|propagate_inbounds|concrete)\\s+)*` +
        `(?:(function|macro|mutable\\s+struct|struct|abstract\\s+type|primitive\\s+type|const|@enum)\\s+)?` +
        `((?:${word}\\.)*${word})(?=\\s*(.))`,
      "gmu",
    )
    for (const match of code.matchAll(starts)) {
      const [whole, keyword, called, next] = match
      const nameAt = match.index + whole.length - called.length
      const start = match.index + whole.match(/^\s*/)![0].length
      const scope = scopeAt(start)
      if (!scope?.length) continue
      const kind = keyword?.replace(/\s+/g, " ")
      let end: number
      let signature: string
      if (kind === "function" || kind === "macro" || /struct$|type$/.test(kind ?? "")) {
        const block = blocks.find(
          (b) =>
            b.start >= start && b.start < nameAt && opens.has(b.word) && !/module/.test(b.word),
        )
        if (!block) continue
        end = block.end
        const open = code[nameAt + called.length] === "(" ? nameAt + called.length : -1
        const headEnd =
          open >= 0
            ? statementEnd(code, bracketEnd(code, open), blocks)
            : statementEnd(code, nameAt, [])
        signature = source.slice(start, Math.min(headEnd, end))
      } else if (kind === "const" || kind === "@enum") {
        end = statementEnd(code, start, blocks)
        signature = source.slice(start, end).split("\n")[0]
      } else {
        // `f(x) = …`
        if (next !== "(" && next !== "{") continue
        if (opens.has(called) || /^(end|else|elseif|return|using|import|export)$/.test(called))
          continue
        const open = code.indexOf(next, nameAt + called.length)
        let close = bracketEnd(code, open)
        if (next === "{" && code[close] === "(") close = bracketEnd(code, close)
        const rest = code.slice(close).match(/^(?:\s*::[^=\n]+)?(?:\s*where\s[^=\n]+)?\s*=(?!=)/)
        if (!rest) continue
        end = statementEnd(code, start, blocks)
        signature = source.slice(start, close + rest[0].length - 1).trim()
      }
      const literal = strings.findLast((s) => s.end <= start)
      const documents =
        literal &&
        // a comment may stand between, an empty line may not
        !/\n[ \t]*\n/.test(source.slice(literal.end, start)) &&
        !code.slice(literal.end, start).trim() &&
        /(^|\n)[ \t]*(?:raw|@doc\s+(?:raw)?)?$/.test(code.slice(0, literal.start))
      const raw = literal !== undefined && /raw$/.test(code.slice(0, literal.start))
      const definition: Definition = {
        name: "",
        kind: kind ?? "function",
        file,
        line: lineOf(source, start),
        end: lineOf(source, end - 1),
        signature: signature.trim(),
        doc: documents ? docText(literal, raw) : "",
        language: "julia",
      }
      found.push(definition)
      const name = kind === "macro" ? called.replace(/([^.]+)$/, "@$1") : called
      const method = !kind || kind === "function"
      written.push({ definition, scope: scope.join("."), name, own: !method })
    }
  }
  // files that no other includes, first those with a module
  for (const [file, { code }] of parsed)
    if (/^\s*(bare)?module\s/m.test(code) && !seen.has(file)) read(file, [])

  /** a name's whole path, seen from a module: `LC.f`, `..Core.f`, `Query.f` */
  const pathOf = (name: string, scope: string): string => {
    const dots = name.match(/^\.*/)![0].length
    if (dots)
      return [...scope.split(".").slice(0, scope.split(".").length - dots + 1), name.slice(dots)]
        .filter(Boolean)
        .join(".")
    const { aliases } = imports.get(scope) ?? {}
    let path = name
    for (let i = 0; i < 5; i++) {
      const [first, ...rest] = path.split(".")
      const meant = aliases?.get(first)
      if (!meant || meant.split(".")[0] === first) break
      path = [meant, ...rest].join(".")
      if (path.startsWith(".")) return pathOf(path, scope)
    }
    const [first] = path.split(".")
    for (const around = scope.split("."); around.length; around.pop())
      if (allModules.has([...around, first].join("."))) return [...around, path].join(".")
    return path
  }
  for (const { definition, scope, name, own } of written) {
    // a method of another module's function is that module's
    const extended = own ? undefined : imports.get(scope)?.extended.get(name)
    definition.name =
      extended || name.includes(".") ? pathOf(extended ?? name, scope) : `${scope}.${name}`
    if (!definition.name.startsWith(`${scope}.`)) definition.added = true
    definition.module = scope
    if (exports.get(scope)?.has(name)) definition.exported = true
    if (!allModules.has(definition.name.split(".").slice(0, -1).join(".")))
      definition.foreign = true
  }
  // `const f = Core.f` is no other f, and `const C = Core` a name for this module only
  const names = new Set(found.map(({ name }) => name))
  return found.filter(({ kind, name, signature }) => {
    const meant = kind === "const" && signature.match(/=\s*([^\s=(]+)\s*$/u)?.[1]
    if (!meant) return true
    const path = pathOf(meant, name.split(".").slice(0, -1).join("."))
    if (allModules.has(path)) return false
    if (lastPart(path) !== lastPart(name) || path === name) return true
    // one of this code's that was not found is kept here
    return allModules.has(path.split(".")[0]) && !names.has(path)
  })
}

/** Lean's text with blanks for comments, and the comments that document: `/-- … -/` and `/-! … -/` */
function maskLean(source: string): { code: string; docs: Literal[]; texts: Literal[] } {
  const docs: Literal[] = []
  const texts: Literal[] = []
  // strings are rare enough in Lean's declarations
  const code = source
    .replace(/\/-([-!]?)[\s\S]*?-\//g, (all, kind: string, start: number) => {
      const literal = { start, end: start + all.length, text: all.slice(3, -2) }
      if (kind === "-") docs.push({ ...literal, text: literal.text.replace(/\n {2}/g, "\n") })
      else if (kind) texts.push(literal)
      return blank(all)
    })
    .replace(/--[^\n]*/g, blank)
  return { code, docs, texts }
}

/** the end of what begins at `start`, whose further lines are indented or go on with a word of Lean's */
function leanEnd(code: string, start: number, limit: number): number {
  let end = code.indexOf("\n", start)
  const goesOn =
    /\n(?:[ \t]+\S|[ \t]*(?=\n)|[|:)}\]⟩]|(?:where|with|deriving|termination_by|decreasing_by)\b)/y
  while (end >= 0 && end < limit) {
    goesOn.lastIndex = end
    if (!goesOn.test(code)) break
    end = code.indexOf("\n", goesOn.lastIndex)
  }
  return start + code.slice(start, end < 0 || end > limit ? limit : end).trimEnd().length
}

/** a file's declarations; an instance without a name has an empty one */
function leanDefinitions(
  file: string,
  source: string,
  { code, docs }: ReturnType<typeof maskLean> = maskLean(source),
): Definition[] {
  const found: Definition[] = []
  const scopes: { name: string; isNamespace: boolean }[] = []
  const lines =
    /^(?:(?:noncomputable[ \t]+)?(namespace|section|end)\b[ \t]*([^\s]*)|((?:@\[[^\]]*\]\s*)?(?:(?:private|protected|noncomputable|partial|unsafe|nonrec|scoped|local)\s+)*)(theorem|lemma|def|abbrev|structure|class|inductive|instance|axiom|opaque)\b\s*(?:inductive\s+)?(?:\(priority[^)]*\)\s*)?([^\s:({\[]*))/gm
  const matches = [...code.matchAll(lines)]
  matches.forEach((match, i) => {
    const [, scope, scopeName, before, kind, name] = match
    if (scope === "end") scopes.pop()
    else if (scope) scopes.push({ name: scopeName, isNamespace: scope === "namespace" })
    if (scope || (!name && kind !== "instance")) return
    const start = match.index
    const doc = docs.findLast((d) => d.end <= start && !code.slice(d.end, start).trim())
    const end = leanEnd(code, start + match[0].length, matches[i + 1]?.index ?? code.length)
    const body = source.slice(start, end)
    const spaces = scopes.filter(({ isNamespace }) => isNamespace).map(({ name }) => name)
    found.push({
      name: name && [...spaces, name].join("."),
      kind,
      file,
      line: lineOf(source, start),
      end: lineOf(source, end),
      signature: body.split(/\s:=|\swhere\b|\n\s*\|/)[0].trim(),
      doc: doc?.text.trim() ?? "",
      language: "lean",
      module: spaces.join("."),
      ...(/\bprivate\b/.test(before) ? { hidden: true } : {}),
    })
  })
  return found
}

export interface LeanOutline {
  imports: string[]
  /** the texts `/-! … -/`, the `variable` lines and the declarations, as they follow one another */
  parts: { line: number; text?: string; variables?: string; definition?: Definition }[]
}

/** what a Lean file says, for its page (`leanPages.ts`) */
export function leanOutline(file: string, source: string): LeanOutline {
  const masked = maskLean(source)
  const { code, texts } = masked
  const imports = [
    ...code.matchAll(/^(?:public[ \t]+)?(?:meta[ \t]+)?import[ \t]+(?:all[ \t]+)?(\S+)/gm),
  ]
  const variables = [...code.matchAll(/^variable\b(?![^\n]*\bin[ \t]*$)/gm)].map(({ index }) => ({
    line: lineOf(source, index),
    variables: source.slice(index, leanEnd(code, index, code.length)),
  }))
  return {
    imports: imports.map(([, name]) => name),
    parts: [
      ...texts.map(({ start, text }) => ({ line: lineOf(source, start), text: text.trim() })),
      ...variables,
      ...leanDefinitions(file, source, masked).map((d) => ({ line: d.line, definition: d })),
    ].sort((a, b) => a.line - b.line),
  }
}

/** all definitions in the files given by path; a function's methods are one each */
export const definitionsIn = (files: ReadonlyMap<string, string>): Definition[] =>
  codeIn(files).definitions

/** the definitions, and the packages that the `Cargo.toml` in `manifests` name */
export function codeIn(
  files: ReadonlyMap<string, string>,
  manifests?: ReadonlyMap<string, string>,
): RustCode {
  const ending = (end: string) => new Map([...files].filter(([file]) => file.endsWith(end)))
  const rust = rustDefinitions(ending(".rs"), manifests)
  return {
    definitions: [
      ...juliaDefinitions(ending(".jl")),
      ...[...ending(".lean")].flatMap(([f, source]) =>
        leanDefinitions(f, source).filter(({ name }) => name),
      ),
      ...rust.definitions,
    ],
    packages: rust.packages,
  }
}
