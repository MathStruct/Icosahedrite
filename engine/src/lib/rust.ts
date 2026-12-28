/**
 * Rust's definitions, read from the files' text (E11): a site's build needs no Rust for it. The items
 * of each crate by module, with their doc comments. The modules are found as the compiler does, from a
 * crate's root by `mod` and `#[path]`; the crates' names and roots come from `Cargo.toml`. What a macro
 * makes is not seen, and neither are methods that are added to another crate's type.
 *
 * The names have dots here, as those of the other languages: `crate::module::Item` is
 * `crate.module.Item`; `rustPath` gives a name as Rust has it.
 */
import path from "node:path"
import type { Definition } from "./sources"

export const rustPath = (name: string) => name.replaceAll(".", "::")

const blank = (text: string) => text.replace(/[^\n]/g, " ")
const word = "(?:r#)?[\\p{L}_][\\p{L}\\p{N}_]*"

interface Doc {
  start: number
  end: number
  text: string
  /** `//!`, of what is around it */
  inner: boolean
}

/** the text with blanks for comments, strings and characters, and the comments that document */
export function maskRust(source: string): { code: string; docs: Doc[] } {
  const docs: Doc[] = []
  const code: string[] = []
  const token =
    /\/\/[^\n]*|\/\*|\b(?:b|c)?r(#*)"|"[^"\\]*(?:\\[\s\S][^"\\]*)*"|'(?:\\(?:u\{[^}]*\}|x..|.)|[^\\'\n])'/gu
  let at = 0
  for (let match = token.exec(source); match; match = token.exec(source)) {
    const { 0: found, 1: hashes, index: start } = match
    let end = start + found.length
    if (found === "/*") {
      const mark = /\/\*|\*\//g
      mark.lastIndex = end
      let depth = 1
      while (depth) {
        const next = mark.exec(source)
        end = next ? mark.lastIndex : source.length
        depth += next?.[0] === "/*" ? 1 : next ? -1 : -depth
      }
    } else if (hashes !== undefined) {
      const close = source.indexOf(`"${hashes}`, end)
      end = close < 0 ? source.length : close + 1 + hashes.length
    }
    const text = source.slice(start, end)
    const line = text.match(/^\/\/(!|\/(?!\/))/)
    const block = text.match(/^\/\*(!|\*(?![*/]))/)
    if (line) docs.push({ start, end, text: text.slice(3).trimEnd(), inner: line[1] === "!" })
    else if (block)
      docs.push({
        ...{ start, end, inner: block[1] === "!" },
        text: text.slice(3, -2).replace(/\n[ \t]*\*(?!\*) ?/g, "\n"),
      })
    code.push(source.slice(at, start), blank(text))
    token.lastIndex = at = end
  }
  code.push(source.slice(at))
  return { code: code.join(""), docs }
}

/** lines as one text, without the indentation that all have */
function docText(docs: readonly Doc[]): string {
  const lines = docs.flatMap(({ text }) => text.split("\n"))
  const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length)
  const indent = Math.min(...indents, 80)
  return lines
    .map((line) => line.slice(indent))
    .join("\n")
    .trim()
}

interface File {
  source: string
  code: string
  docs: Doc[]
  /** where the bracket that opens at a place is closed */
  closes: Map<number, number>
  lineOf: (at: number) => number
}

function parseFile(source: string): File {
  const { code, docs } = maskRust(source)
  const closes = new Map<number, number>()
  const open: number[] = []
  const starts = [0]
  for (let i = 0; i < code.length; i++) {
    const char = code[i]
    if (char === "\n") starts.push(i + 1)
    else if (char === "(" || char === "[" || char === "{") open.push(i)
    else if ((char === ")" || char === "]" || char === "}") && open.length)
      closes.set(open.pop()!, i)
  }
  const lineOf = (at: number) => {
    let [low, high] = [0, starts.length]
    while (high - low > 1) {
      const middle = (low + high) >> 1
      if (starts[middle] <= at) low = middle
      else high = middle
    }
    return low + 1
  }
  return { source, code, docs, closes, lineOf }
}

/** the place after `<…>`, whose `->` closes nothing */
function anglesEnd(text: string, at: number): number {
  let depth = 0
  for (let i = at; i < text.length; i++) {
    if (text[i] === "<") depth++
    else if (text[i] === ">" && text[i - 1] !== "-" && --depth === 0) return i + 1
  }
  return text.length
}

/** what an `impl` is for, by its path, and whether it is a trait's */
function implOf(head: string): { type?: string; ofTrait: boolean } {
  let text = head.replace(/^\s*impl\s*/, "")
  if (text.startsWith("<")) text = text.slice(anglesEnd(text, 0))
  let depth = 0
  let ofTrait = false
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "<") depth++
    else if (text[i] === ">" && text[i - 1] !== "-") depth--
    else if (!depth && /^\sfor\s+(?!<)/.test(text.slice(i, i + 12))) {
      text = text.slice(i).replace(/^\sfor\s+/, "")
      ofTrait = true
      break
    }
  }
  text = text.trim().replace(/^dyn\s+/, "")
  const type = text.match(new RegExp(`^(?:::)?(${word}(?:\\s*::\\s*${word})*)`, "u"))
  return { type: type?.[1].replace(/\s|r#/g, ""), ofTrait }
}

/** the paths that a `use` brings in, with the names they get: `a::{b, c as d}` */
function usesOf(tree: string, into: Map<string, string>, prefix = ""): void {
  const text = tree.trim()
  const group = text.match(/^([^{]*)\{([\s\S]*)\}$/)
  if (group) {
    let depth = 0
    let from = 0
    const inner = `${group[2]},`
    for (let i = 0; i < inner.length; i++) {
      if (inner[i] === "{") depth++
      else if (inner[i] === "}") depth--
      else if (inner[i] === "," && !depth) {
        usesOf(inner.slice(from, i), into, prefix + group[1].trim())
        from = i + 1
      }
    }
    return
  }
  const [what, as] = (prefix + text).split(/\s+as\s+/)
  const parts = what.replace(/\s/g, "").replace(/^::/, "").split("::")
  if (parts.at(-1) === "self") parts.pop()
  if (parts.length && parts.at(-1) !== "*") into.set(as?.trim() ?? parts.at(-1)!, parts.join("::"))
}

interface Root {
  file: string
  /** its name, with dots */
  name: string
  test: boolean
}

/** the crates' roots, the libraries first: their files belong to them if another names them too */
function rootsOf(
  files: ReadonlyMap<string, string>,
  manifests: ReadonlyMap<string, string>,
): { roots: Root[]; packages: Map<string, string>; dirs: Map<string, string> } {
  const libraries: Root[] = []
  const others: Root[] = []
  const packages = new Map<string, string>()
  const dirs = new Map<string, string>()
  const known = new Map(manifests)
  for (const file of files.keys()) {
    const at = file.match(/^(?:(.*)\/)?src\/(?:lib|main)\.rs$/)
    const manifest = at && path.posix.join(at[1] ?? "", "Cargo.toml")
    if (manifest && !known.has(manifest))
      known.set(manifest, `[package]\nname = "${path.posix.basename(at[1] ?? "") || "crate"}"`)
  }
  for (const [manifest, text] of known) {
    const dir = path.posix.dirname(manifest)
    const targets: { kind: string; name?: string; path?: string }[] = []
    for (const section of `\n${text}`.split(/\n(?=[ \t]*\[)/)) {
      const kind = section.match(/^\s*\[+\s*([\w-]+)\s*\]+/)?.[1]
      const value = (key: string) =>
        section.match(new RegExp(`^[ \\t]*${key}[ \\t]*=[ \\t]*["']([^"']+)["']`, "m"))?.[1]
      if (kind && /^(package|lib|bin|example|test|bench)$/.test(kind))
        targets.push({ kind, name: value("name"), path: value("path") })
    }
    const pack = targets.find(({ kind }) => kind === "package")?.name
    if (!pack) continue
    const lib = targets.find(({ kind }) => kind === "lib")
    const crate = (lib?.name ?? pack).replaceAll("-", "_")
    packages.set(pack, crate)
    dirs.set(dir, crate)
    const root = path.posix.join(dir, lib?.path ?? "src/lib.rs")
    const isLibrary = files.has(root)
    if (isLibrary) libraries.push({ file: root, name: crate, test: false })
    const add = (file: string, kind: string, name: string) => {
      const placed = kind === "bin" && !isLibrary ? [crate] : [crate, kind, name]
      if (files.has(file) && !others.some((o) => o.file === file) && file !== root)
        others.push({ file, name: placed.join("."), test: kind !== "bin" })
    }
    const kinds = { bin: "src/bin", example: "examples", test: "tests", bench: "benches" }
    for (const { kind, name = pack, path: at } of targets)
      if (at && kind in kinds) add(path.posix.join(dir, at), kind, name.replaceAll("-", "_"))
    add(path.posix.join(dir, "src/main.rs"), "bin", crate)
    for (const [kind, folder] of Object.entries(kinds)) {
      const start = `${path.posix.join(dir, folder)}/`
      for (const file of files.keys()) {
        const name =
          file.startsWith(start) && file.slice(start.length).match(/^([^/]+)(\/main)?\.rs$/)
        if (name) add(file, kind, name[1].replaceAll("-", "_"))
      }
    }
  }
  return { roots: [...libraries, ...others], packages, dirs }
}

const kindOf: Record<string, string> = { fn: "function", mod: "module", macro_rules: "macro" }
const head = new RegExp(
  `(?:pub(?:\\s*\\([^)]*\\))?\\s+)?(?:(?:default|async|const|unsafe|safe|extern|auto)\\s+)*` +
    `(?:(fn|struct|enum|trait|type|const|static|union|mod|macro_rules|impl|use|macro)\\b\\s*(?:!\\s*)?(?:mut\\s+)?(${word})?` +
    `|(extern\\s*\\{))`,
  "uy",
)

export interface RustCode {
  definitions: Definition[]
  /** the packages' names as Cargo has them, with their crates' */
  packages: Map<string, string>
}

export function rustDefinitions(
  files: ReadonlyMap<string, string>,
  manifests: ReadonlyMap<string, string> = new Map(),
): RustCode {
  const found: Definition[] = []
  const seen = new Set<string>()
  const uses = new Map<string, Map<string, string>>()
  /** definitions in an `impl`, whose type is still as it is written there */
  const methods: { definition: Definition; type: string; scope: string; name: string }[] = []

  /** `inFolder`: whether the modules it names are beside it, and not in a folder of its name */
  const read = (
    name: string,
    scope: string,
    { test, inFolder, before = [] }: { test: boolean; inFolder: boolean; before?: Doc[] },
  ) => {
    if (seen.has(name) || !files.has(name)) return
    seen.add(name)
    const file = parseFile(files.get(name)!)
    const { source, code, docs, closes, lineOf } = file
    const dir = path.posix.dirname(name)
    let nextDoc = 0

    /** the `//!` from a place to the first item there */
    const innerDocs = (from: number) => {
      const before = /(?:\s|#!?\[(?:[^\[\]]|\[[^\]]*\])*\])*/y
      before.lastIndex = from
      before.exec(code)
      return docs.filter((d) => d.inner && d.start >= from && d.start <= before.lastIndex)
    }
    /** the end of a statement: its `;`, outside of brackets */
    const statement = (at: number, limit: number): number => {
      for (let i = at; i < limit; i++) {
        const close = closes.get(i)
        if (close !== undefined) i = close
        else if (code[i] === ";") return i + 1
      }
      return limit
    }
    /** where a body opens, or the item ends without one */
    const bodyOf = (at: number, limit: number): number => {
      for (let i = at; i < limit; i++) {
        if (code[i] === "{" || code[i] === ";") return i
        const close = closes.get(i)
        if (close !== undefined) i = close
      }
      return limit
    }
    const add = (
      place: { scope: string; name: string; test: boolean },
      item: { kind: string; start: number; end: number; signature: string; doc: string },
      more: Partial<Definition> = {},
    ): Definition => {
      const definition: Definition = {
        name: `${place.scope}.${place.name}`,
        ...{ kind: item.kind, file: name, signature: item.signature, doc: item.doc },
        ...{ line: lineOf(item.start), end: lineOf(item.end - 1) },
        ...{ language: "rust", module: place.scope, ...(place.test ? { test: true } : {}) },
        ...more,
      }
      found.push(definition)
      return definition
    }
    /** the variants of an enum, and a struct's fields */
    const parts = (
      from: number,
      to: number,
      of: string,
      scope: string,
      test: boolean,
      kind: string,
    ) => {
      let at = from
      while (at < to) {
        let end = at
        for (; end < to && code[end] !== ","; end++) {
          const close = closes.get(end)
          if (close !== undefined) end = close
          else if (code[end] === "<") end = Math.min(anglesEnd(code, end), to) - 1
        }
        const text = code.slice(at, end)
        const part = text.match(
          new RegExp(
            `^(?:\\s*#\\s*\\[[^\\]]*\\])*\\s*(?:pub(?:\\s*\\([^)]*\\))?\\s+)?(${word})`,
            "u",
          ),
        )
        if (part) {
          const start = at + part[0].length - part[1].length
          const signature = source.slice(start, end).trim()
          add(
            { scope, name: `${of}.${part[1]}`, test },
            { kind, start, end, signature, doc: "" },
            {
              partOf: `${scope}.${of}`,
            },
          )
        }
        at = end + 1
      }
    }

    /** the items between two places; `folder` is where the files of its modules are */
    const items = (
      from: number,
      to: number,
      within: { scope: string; folder: string; test: boolean; inline: boolean },
      owner?: { type?: string; trait?: string; ofTrait?: boolean },
    ) => {
      const { scope, folder, test, inline } = within
      let at = from
      while (at < to) {
        const space = /\s*/y
        space.lastIndex = at
        space.exec(code)
        const begin = at
        at = space.lastIndex
        if (at >= to) break
        // the attributes, with the comments around them
        const attributes: string[] = []
        for (let sign = code.slice(at, at + 3).match(/^#!?\[/); sign;) {
          const close = closes.get(at + sign[0].length - 1) ?? to
          attributes.push(source.slice(at, close + 1))
          space.lastIndex = close + 1
          space.exec(code)
          at = space.lastIndex
          sign = code.slice(at, at + 3).match(/^#!?\[/)
        }
        head.lastIndex = at
        const match = head.exec(code)
        if (!match || (code[at - 1] && /[\p{L}\p{N}_]/u.test(code[at - 1]))) {
          // a macro that is called, or what is not known here: to its end
          const next = bodyOf(at, to)
          at = Math.max((closes.get(next) ?? next) + 1, at + 1)
          continue
        }
        const start = at
        const [, keyword, written, foreign] = match
        const item = written?.replace(/^r#/, "") ?? ""
        while (nextDoc < docs.length && docs[nextDoc].end <= begin) nextDoc++
        const own: Doc[] = []
        for (let i = nextDoc; i < docs.length && docs[i].start < start; i++)
          if (!docs[i].inner && docs[i].start >= begin) own.push(docs[i])
        const doc = docText(own)
        if (foreign) {
          const open = head.lastIndex - 1
          const close = closes.get(open) ?? to
          items(open + 1, close, within, owner)
          at = close + 1
          continue
        }
        if (keyword === "use") {
          at = statement(start, to)
          const known = uses.get(scope) ?? new Map<string, string>()
          uses.set(scope, known)
          const tree = code.slice(start, at - 1).replace(/^(?:pub(?:\s*\([^)]*\))?\s+)?use\s/, "")
          usesOf(tree, known)
          continue
        }
        const isTest =
          test ||
          attributes.some((a) => /^#!?\[\s*(?:cfg\s*\((?:all\s*\()?\s*test\b|test\b)/.test(a))
        const place = { scope, name: item, test: isTest }
        const open = bodyOf(start, to)
        const close = closes.get(open) ?? open
        if (keyword === "mod") {
          if (code[open] === "{") {
            const end = close + 1
            const signature = source.slice(start, open).trim()
            add(place, {
              kind: "module",
              start,
              end,
              signature,
              doc: docText([...own, ...innerDocs(open + 1)]),
            })
            const deeper = { scope: `${scope}.${item}`, folder: `${folder}/${item}` }
            items(open + 1, close, { ...deeper, test: isTest, inline: true })
          } else {
            const given = attributes.join(" ").match(/#\[\s*path\s*=\s*"([^"]+)"/)?.[1]
            const places = given
              ? [path.posix.join(inline ? folder : dir, given)]
              : [`${folder}/${item}.rs`, `${folder}/${item}/mod.rs`].map((p) =>
                  path.posix.normalize(p),
                )
            const target = places.find((p) => files.has(p) && !seen.has(p))
            const inFolder = given !== undefined || target?.endsWith("/mod.rs") === true
            if (target) read(target, `${scope}.${item}`, { test: isTest, inFolder, before: own })
          }
          at = close + 1
          continue
        }
        if (keyword === "impl") {
          const { type, ofTrait } = implOf(code.slice(start, open).replace(/^[\s\S]*?impl/, "impl"))
          if (type && code[open] === "{")
            items(open + 1, close, { ...within, test: isTest }, { type, ofTrait })
          at = close + 1
          continue
        }
        // `fn(…) -> …;`, `const X: [u8; 3] = { … };`
        const isValue = /^(const|static|type)$/.test(keyword)
        let end = isValue ? statement(start, to) : close + 1
        // `struct A(u8) where …;` ends at its `;`, `macro_rules! m (…);` at its bracket
        if (keyword === "macro_rules") {
          const first = code.slice(start).search(/[({\[]/) + start
          end = (closes.get(first) ?? to) + 1
        }
        at = end
        if (!item || item === "_") continue
        const kind = kindOf[keyword] ?? keyword
        const whole = source.slice(start, end)
        const isType = /^(struct|enum|union)$/.test(keyword)
        const isLong = whole.split("\n").length > 80
        const signature =
          isType && !isLong
            ? whole
            : keyword === "macro_rules"
              ? `macro_rules! ${item}`
              : isValue && (whole.includes("\n") || whole.length > 120)
                ? code.slice(start, end).match(/^[^=]*/)![0]
                : isValue
                  ? whole
                  : source.slice(start, open)
        const about = { start, end, signature: undent(signature, source, start), doc }
        if (owner) {
          const definition = add(place, { ...about, kind: kind === "function" ? "method" : kind })
          if (owner.trait) definition.name = `${scope}.${owner.trait}.${item}`
          else {
            if (owner.ofTrait) definition.ofTrait = true
            methods.push({ definition, type: owner.type!, scope, name: item })
          }
          continue
        }
        if (keyword === "macro_rules") place.name += "!"
        add(place, { ...about, kind })
        if (keyword === "trait")
          items(open + 1, close, { ...within, test: isTest }, { trait: item })
        else if (isType && code[open] === "{")
          parts(open + 1, close, item, scope, isTest, keyword === "enum" ? "variant" : "field")
      }
    }
    const last = scope.split(".").at(-1)!
    found.push({
      ...{ name: scope, kind: "module", file: name, line: 1, end: lineOf(source.trimEnd().length) },
      signature: scope.includes(".") ? `mod ${last}` : `crate ${last}`,
      doc: [docText(before), docText(innerDocs(0))].filter(Boolean).join("\n\n"),
      ...{ language: "rust", module: scope.split(".").slice(0, -1).join(".") },
      ...(test ? { test: true } : {}),
    })
    const folder = inFolder ? dir : `${dir}/${path.posix.basename(name, ".rs")}`
    items(0, code.length, { scope, folder, test, inline: false })
  }

  const { roots, packages, dirs } = rootsOf(files, manifests)
  for (const { file, name, test } of roots) read(file, name, { test, inFolder: true })
  // files that no root leads to, by their place
  for (const file of files.keys()) {
    if (seen.has(file)) continue
    const folders = file.replace(/\.rs$/, "").split("/")
    let rest: string[] = []
    let crate: string | undefined
    for (let i = folders.length - 1; i >= 0 && !crate; i--) {
      crate = dirs.get(folders.slice(0, i).join("/") || ".")
      rest = folders.slice(i)
    }
    if (rest[0] === "src") rest = rest.slice(1)
    if (/^(mod|lib|main)$/.test(rest.at(-1) ?? "")) rest = rest.slice(0, -1)
    const names = [...(crate ? [crate] : []), ...rest].map((n) =>
      n.replace(/[^\p{L}\p{N}_]/gu, "_"),
    )
    const test = /(^|\/)(tests|benches|examples)\//.test(file)
    read(file, names.join(".") || "crate", { test, inFolder: file.endsWith("/mod.rs") })
  }

  // the types that the `impl` blocks are for
  const types = new Map<string, string[]>()
  for (const { name, kind } of found)
    if (/^(struct|enum|union|type|trait)$/.test(kind)) {
      const last = name.split(".").at(-1)!
      types.set(last, [...(types.get(last) ?? []), name])
    }
  const typeOf = (written: string, scope: string): string | undefined => {
    const parts = written.split("::")
    const all = types.get(parts.at(-1)!) ?? []
    for (const around = scope.split("."); parts.length === 1 && around.length; around.pop())
      if (all.includes(`${around.join(".")}.${written}`)) {
        // a module does not see the names of the one around it, but `use super::*` does
        if (around.length === scope.split(".").length || !uses.get(scope)?.has(written))
          return `${around.join(".")}.${written}`
        break
      }
    const used = uses.get(scope)?.get(parts[0])
    const path = (used ? [used, ...parts.slice(1)].join("::") : written).split("::")
    const module = scope.split(".")
    const isRelative = /^(crate|self|super)$/.test(path[0])
    if (path[0] === "crate") module.length = 1
    while (/^(crate|self|super)$/.test(path[0])) if (path.shift() === "super") module.pop()
    if (isRelative) path.unshift(...module)
    const exact = path.join(".")
    if (all.includes(exact)) return exact
    // a name that the crate gives on from another of its modules
    const crate = used ? path[0] : scope.split(".")[0]
    const there = all.filter((name) => name.startsWith(`${crate}.`))
    return there.length === 1 ? there[0] : undefined
  }
  const dropped = new Set<Definition>()
  for (const { definition, type, scope, name } of methods) {
    const owner = typeOf(type, scope)
    if (owner) definition.name = `${owner}.${name}`
    else dropped.add(definition)
  }
  return { definitions: found.filter((d) => !dropped.has(d)), packages }
}

/** a signature whose lines are not indented as in the file */
function undent(text: string, source: string, start: number): string {
  const indent = start - (source.lastIndexOf("\n", start - 1) + 1)
  return text
    .split("\n")
    .map((line, i) => (i && !line.slice(0, indent).trim() ? line.slice(indent) : line))
    .join("\n")
    .trim()
}

/**
 * A doc comment as the markdown of notes: its links to items are written as `[`Item`](@ref path)`, the
 * lines hidden in its examples are left out, and `<T>` in the text is no HTML.
 */
export function rustMarkdown(doc: string): string {
  const targets = new Map<string, string>()
  /** the names of its links to other places */
  const others = new Set<string>()
  const isItem = /^(?:[a-z]+@)?((?:[\p{L}_][\p{L}\p{N}_]*::)*[\p{L}_][\p{L}\p{N}_]*)(?:!|\(\))?$/u
  const itemOf = (text: string) => text.replace(/^`|`$/g, "").match(isItem)?.[1]
  const lines = doc.split("\n")
  const out: string[] = []
  let fence: string | undefined
  let isRust = false
  for (const line of lines) {
    const mark = line.match(/^(\s*)(`{3,}|~{3,})\s*(.*)$/)
    if (fence) {
      if (mark && mark[2].startsWith(fence) && !mark[3]) fence = undefined
      else if (isRust && /^\s*#(\s|$)/.test(line)) continue
      out.push(isRust ? line.replace(/^(\s*)##/, "$1#") : line)
      continue
    }
    if (mark) {
      fence = mark[2]
      const words = mark[3].split(/[\s,]+/).filter(Boolean)
      isRust = words.every((w) =>
        /^(rust|ignore.*|no_run|should_panic|compile_fail|edition\d+|E\d+)$/.test(w),
      )
      out.push(mark[1] + mark[2] + (isRust ? "rust" : mark[3]))
      continue
    }
    const target = line.match(/^\[([^\]]+)\]:\s*(\S+)\s*$/)
    const item = target && itemOf(target[2])
    if (target && item) targets.set(target[1], item)
    else {
      if (target) others.add(target[1])
      out.push(line)
    }
  }
  fence = undefined
  return out
    .map((line) => {
      const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1]
      if (fence) {
        if (mark?.startsWith(fence)) fence = undefined
        return line
      }
      if (mark) {
        fence = mark
        return line
      }
      return line
        .replace(/^(#{1,4}) /, "##$1 ")
        .replace(
          /(?<![\]!\\])\[(`[^`\]]+`|[^\]\[`]+)\](?:\(([^()\s]+(?:\(\))?)\)|\[([^\]]*)\])?/gu,
          (all, text: string, href?: string, ref?: string) => {
            const given = href ?? (ref ? (targets.get(ref) ?? ref) : targets.get(text))
            if (!href && others.has(ref || text)) return all
            const item = itemOf(given ?? text)
            const isMeant = given !== undefined || text.startsWith("`") || /::/.test(text)
            return item && isMeant ? `[${text}](@ref ${item})` : all
          },
        )
        .replace(/(`+)(?:(?!\1)[^])*?\1(?!`)|<(?=[\p{L}/])(?!https?:)/gu, (all) =>
          all === "<" ? "&lt;" : all,
        )
    })
    .join("\n")
}
