/**
 * Statements and their formalizations (E9, Q-ADR-0022). A note with `formalizations: true` in its
 * frontmatter keeps them in tables, whose second column is headed by the language:
 *
 *   | statement                             | Lean       | what differs      |
 *   |---------------------------------------|------------|-------------------|
 *   | [[Trees#^thm-exact\|Trees]], exactness | `exact`    | finite variables  |
 *   | the same: a sweep gets there          | `sweep_eq` | potentials $> 0$  |
 *
 * A row is shown after the theorem it links to by id, else in a list at the end of the note it links
 * to; and at each declaration that it names. "The same" is the note of the last row that links to one. The third column
 * goes along everywhere: a formalization is often not quite the statement.
 *
 * Done in the text of the notes, as `code.ts` does the rest.
 */
import { slugifyFilePath } from "./path"
import type { Definition } from "./sources"
import type { Note } from "./vault"

interface Code {
  symbols: ReadonlyMap<string, readonly Definition[]>
  named: ReadonlyMap<string, readonly string[]>
}

export interface Formalizations {
  /** what a declaration's page says it formalizes, by the symbol, as markdown */
  of: ReadonlyMap<string, string[]>
}

interface Target {
  note: Note
  id?: string
  /** the link as it is written */
  link: string
}

/** apart from `strings.ts`, which the pages' scripts load */
const words: Record<string, { formalizes: string; heading: (language: string) => string }> = {
  en: { formalizes: "Formalizes", heading: (language) => `Formalized in ${language}` },
  de: { formalizes: "Formalisiert", heading: (language) => `In ${language} formalisiert` },
  zh: { formalizes: "形式化", heading: (language) => `${language} 形式化` },
}

const wikilink = /\[\[([^\[\]|#]*)(?:#(\^?)([^\[\]|]*))?(?:\|[^\[\]]*)?\]\]/g
const theSame = /^(?:the same(?: note)?|dasselbe|同上)(?![\p{L}\p{N}])/iu
const cellsOf = (row: string) =>
  row
    .trim()
    .replace(/^\||(?<!\\)\|$/g, "")
    .split(/(?<!\\)\|/)
const unescaped = (cell: string) => cell.trim().replaceAll("\\|", "|")
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** which lines are within a fence */
function fenced(lines: readonly string[]): boolean[] {
  let open: string | undefined
  return lines.map((line) => {
    const mark = line.match(/^\s*(?:>\s*)*(`{3,}|~{3,})(.*)$/)
    if (open) {
      if (mark && mark[1].startsWith(open) && !mark[2].trim()) open = undefined
      return true
    }
    if (mark && !(mark[1][0] === "`" && mark[2].includes("`"))) open = mark[1]
    return open !== undefined
  })
}

/** the declarations that a cell names: those of the language; if one name has several, those in the
 * files of the others */
function declarations(cell: string, language: string, code: Code) {
  const names = [...cell.matchAll(/`([^`]+)`/g)].map(([, name]) => name)
  const isOf = (symbol: string) => code.symbols.get(symbol)!.some((d) => d.language === language)
  const all = new Map(
    names.map((name) => {
      const known = (code.named.get(name.split(".").at(-1)!) ?? []).filter(isOf)
      const exact = known.filter((k) => k === name || k === `${language}.${name}`)
      return [name, exact.length ? exact : known.filter((k) => k.endsWith(`.${name}`))]
    }),
  )
  const filesOf = (symbol: string) => code.symbols.get(symbol)!.map(({ file }) => file)
  const files = new Set([...all.values()].flatMap((k) => (k.length === 1 ? filesOf(k[0]) : [])))
  const found = new Map<string, string>()
  for (const [name, known] of all) {
    const near =
      known.length > 1 ? known.filter((k) => filesOf(k).some((f) => files.has(f))) : known
    if (near.length === 1) found.set(name, near[0])
  }
  return { found, missing: names.filter((name) => !all.get(name)!.length) }
}

/** the text with a block after the one that has the id */
function putAfter(body: string, id: string, block: string): string | undefined {
  const lines = body.split("\n")
  const inFence = fenced(lines)
  const ends = new RegExp(`(?:^|\\s)\\^${id.replace(/[^\w-]/g, "\\$&")}\\s*$`)
  let at = lines.findIndex((line, i) => !inFence[i] && ends.test(line))
  if (at < 0) return undefined
  // to the end of the quote or paragraph that it is in
  if (lines[at].trim() !== `^${id}`) while (lines[at + 1]?.trim()) at++
  const rest = lines.slice(at + 1)
  return [...lines.slice(0, at + 1), "", block, ...(rest[0]?.trim() ? [""] : []), ...rest].join(
    "\n",
  )
}

export function addFormalizations(
  notes: readonly Note[],
  code: Code,
  /** the address of a symbol's page, which is made for it */
  use: (symbol: string) => string,
  locale: string,
  warn: (message: string) => void,
): Formalizations {
  const of = new Map<string, string[]>()
  const strings = words[locale.split("-")[0]] ?? words.en
  const languages = new Set([...code.symbols.values()].map(([{ language }]) => language as string))
  const noteOf = (name: string) => {
    const wanted = slugifyFilePath(name.trim(), false)
    const all = notes.filter(({ slug }) => slug === wanted || slug.endsWith(`/${wanted}`))
    return all.length > 1 ? all.find(({ slug }) => slug === wanted) : all[0]
  }
  /** by theorem, and by note and language */
  const blocks: { note: Note; id: string; block: string; file: string }[] = []
  const lists = new Map<Note, Map<string, string[]>>()

  for (const source of notes.filter((n) => n.frontmatter.formalizations === true)) {
    const lines = source.body.split("\n")
    const inFence = fenced(lines)
    const isRow = (i: number) => !inFence[i] && /^\s*\|/.test(lines[i] ?? "")
    let rows = 0
    for (let i = 0; i < lines.length; i++) {
      if (!isRow(i) || !/^[\s|:-]+$/.test(lines[i + 1] ?? "")) continue
      const [, prover = "", differs = ""] = cellsOf(lines[i]).map(unescaped)
      const language = prover.toLowerCase()
      i += 2
      if (!languages.has(language)) {
        while (isRow(i)) i++
        continue
      }
      let before: Target[] = []
      for (; isRow(i); i++) {
        rows++
        const cells = cellsOf(lines[i])
        const [statement, names, difference = ""] = cells.map(unescaped)
        const { found, missing } = declarations(names ?? "", language, code)
        for (const name of missing)
          warn(`${source.file}: there is no ${name} in the ${prover} code`)
        const link = (text: string) =>
          text.replace(/`([^`]+)`/g, (all, name: string) => {
            const symbol = found.get(name)
            return symbol ? `[${all}](${use(symbol)})` : all
          })
        // in the table itself too, where a name alone might mean Julia's
        cells[1] = link(cells[1] ?? "")
        lines[i] = `|${cells.join("|")}|`

        const again = theSame.test(statement)
        const written = [...statement.matchAll(wikilink)].flatMap(([all, name, block, id]) => {
          const note = noteOf(name)
          return note ? [{ note, link: all, ...(block && { id }) }] : []
        })
        const targets: Target[] = written.length ? written : again ? before : []
        if (targets.length)
          before = targets.map(({ note }) => ({ note, link: `[[${note.slug}|${note.title}]]` }))

        const what = difference && `*${capital(differs)}:* ${difference}`
        const theorems = targets.filter(({ id }) => id)
        for (const { note, id } of theorems) {
          const block = [`**${prover}:** ${link(names)}.`, what].filter(Boolean).join(" ")
          blocks.push({ note, id: id!, file: source.file, block })
        }
        const whole = new Set(targets.filter(({ id }) => !id).map(({ note }) => note))
        for (const { note } of theorems) whole.delete(note)
        for (const note of whole) {
          if (note === source) continue
          // the note itself is not named in its own list
          const only = again || targets.length === 1
          const rest = only
            ? statement.replace(again ? theSame : /^\[\[[^\]]*\]\]/, "").replace(/^[\s,:;]+/, "")
            : statement
          const byLanguage = lists.get(note) ?? new Map<string, string[]>()
          lists.set(note, byLanguage)
          const item = [`- ${rest ? `${capital(rest)}: ` : ""}${link(names)}.`, what]
          byLanguage.set(prover, [
            ...(byLanguage.get(prover) ?? []),
            item.filter(Boolean).join(" "),
          ])
        }

        const named =
          again && !written.length ? before.map(({ link }) => link).join(", ") : undefined
        const full = named ? statement.replace(theSame, () => named) : capital(statement)
        const entry = [`**${strings.formalizes}:** ${full}`, what].filter(Boolean).join("\n\n")
        for (const symbol of new Set(found.values()))
          of.set(symbol, [...(of.get(symbol) ?? []), entry])
      }
    }
    if (rows) source.body = lines.join("\n")
    else warn(`${source.file}: no table has a second column headed Lean or Julia`)
  }

  // the last first, so that those of one theorem keep their order
  for (const { note, id, block, file } of blocks.reverse()) {
    const body = putAfter(note.body, id, block)
    if (body === undefined) warn(`${file}: there is no ^${id} in ${note.file}`)
    else note.body = body
  }
  for (const [note, byLanguage] of lists)
    for (const [prover, items] of byLanguage)
      note.body = `${note.body.trimEnd()}\n\n## ${strings.heading(prover)}\n\n${items.join("\n")}\n`
  return { of }
}
