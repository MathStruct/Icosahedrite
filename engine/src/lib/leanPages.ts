/**
 * A page for each Lean file (E10, Q-ADR-0024), with the option `code.leanFiles`: the file's texts
 * (`/-! … -/`) and its declarations in their order, each with its docstring and its statement, and the
 * files that it imports. The first title is the page's.
 *
 * All declarations are shown here, those too that no note names and that have no page of their own; so
 * there is one page for a file, not one for each of its theorems. The address is that of the module,
 * `code/lean/Lenticulum/SmallBounds`.
 */
import { slug as slugAnchor } from "github-slugger"
import { docMarkdown } from "./documenter"
import { leanOutline, type Definition, type LeanOutline } from "./sources"

export interface LeanFile extends LeanOutline {
  file: string
  /** as `import` names it */
  module: string
  slug: string
  /** the ids of the declarations on the page, by their line */
  ids: ReadonlyMap<number, string>
}

/** `lean/Lenticulum/SmallBounds.lean` → `Lenticulum.SmallBounds`: modules are written with a capital */
const moduleOf = (file: string) => {
  const parts = file.replace(/\.lean$/, "").split("/")
  const from = parts.findIndex((part) => /^\p{Lu}/u.test(part))
  return parts.slice(Math.max(from, 0)).join(".")
}

/** the Lean files that say something of their own, by path */
export function leanFiles(files: ReadonlyMap<string, string>): Map<string, LeanFile> {
  const found = new Map<string, LeanFile>()
  const lean = [...files].filter(([file]) => file.endsWith(".lean"))
  const folders = new Set(
    lean.flatMap(([file]) =>
      file.split("/").flatMap((_part, i, parts) => (i ? [parts.slice(0, i).join("/")] : [])),
    ),
  )
  for (const [file, source] of lean) {
    const outline = leanOutline(file, source)
    const parts = outline.parts.filter(({ definition }) => !definition?.hidden)
    if (!parts.some(({ text, definition }) => text || definition)) continue
    const module = moduleOf(file)
    const ids = new Map<number, string>()
    const taken = new Set<string>()
    for (const { definition: d } of parts) {
      if (!d) continue
      // a link's anchor is written in lower case (`splitAnchor`), and without `.` and `'`
      const name = (d.name || `instance-${d.line}`).replaceAll(".", "-").replaceAll("'", "-prime")
      let id = `lean-${slugAnchor(name)}`
      while (taken.has(id)) id += "-2"
      taken.add(id)
      ids.set(d.line, id)
    }
    const slug =
      `code/lean/${module.replaceAll(".", "/")}` +
      (folders.has(file.replace(/\.lean$/, "")) ? "/index" : "")
    found.set(file, { ...outline, parts, file, module, slug, ids })
  }
  return found
}

export interface LeanNames {
  /** the address of a declaration's own page, if it has one */
  pageOf: (d: Definition) => string | undefined
  /** the address of a file's page, by the module's name */
  moduleHref: (module: string) => string | undefined
  sourceUrl: (file: string, line?: number, end?: number) => string
  /** a text with its links, as seen from a namespace */
  linked: (text: string, from: string) => string
  strings: { definedIn: string; imports: string; line: string }
}

const fenced = (code: string) => `\`\`\`lean\n${code}\n\`\`\``
/** what a declaration's name leaves unsaid is in its body: fields, cases, and what is short */
const inFull = 8

/** the page's title and markdown */
export function leanPage(
  page: LeanFile,
  source: string,
  { pageOf, moduleHref, sourceUrl, linked, strings }: LeanNames,
): { title: string; body: string } {
  const lines = source.split("\n")
  let title: string | undefined
  let from = page.module
  const parts = page.parts.map(({ text, variables, definition: d }) => {
    if (text !== undefined) {
      const rest = text.replace(/^# +([^\n]+)\n?/, (all, written: string) => {
        if (title !== undefined) return all
        title = written.replaceAll("`", "").trim()
        return ""
      })
      return linked(docMarkdown(rest.trim(), { docstring: false }), from)
    }
    if (!d) return fenced(variables!)
    from = d.module || from
    const own = pageOf(d)
    const id = page.ids.get(d.line)!
    const shown = d.name.startsWith(`${d.module}.`) ? d.name.slice(d.module!.length + 1) : d.name
    const label = `\`${shown || "instance"}\``
    const isType = /^(?:structure|class|inductive)$/.test(d.kind)
    const isShort = /^(?:def|abbrev|instance)$/.test(d.kind) && d.end - d.line < inFull
    const statement =
      isType || isShort ? lines.slice(d.line - 1, d.end).join("\n") : d.signature.trimEnd()
    return [
      `<div class="declaration" id="${id}">`,
      `${d.kind} **[${label}](${own ?? `#${id}`})** [${strings.line} ${d.line}](${sourceUrl(d.file, d.line, d.end)})`,
      ...(d.doc ? [linked(docMarkdown(d.doc), from)] : []),
      fenced(statement),
      "</div>",
    ].join("\n\n")
  })
  const imports = page.imports.flatMap((module) => {
    const href = moduleHref(module)
    return href ? [`[\`${module}\`](${href})`] : []
  })
  const head = [
    `\`${page.module}\` · ${strings.definedIn} [\`${page.file}\`](${sourceUrl(page.file)})`,
    ...(imports.length ? [`${strings.imports} ${imports.join(", ")}`] : []),
  ]
  return { title: title ?? page.module, body: [...head, ...parts].join("\n\n") }
}
