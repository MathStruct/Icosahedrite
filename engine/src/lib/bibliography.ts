/**
 * A site's bibliography (C4, Q-ADR-0015), read from BibTeX (`.bib`) or Hayagriva (`.yaml`) into one form.
 * `transformers/citations.ts` puts it on the pages.
 */
import { readFile } from "node:fs/promises"
import path from "node:path"
import yaml from "js-yaml"

export interface Person {
  family: string
  given?: string
}

export interface Entry {
  key: string
  authors: Person[]
  /** the authors are the editors */
  edited?: boolean
  title: string
  year?: string
  /** journal, proceedings, school, publisher … */
  venue?: string
  volume?: string
  number?: string
  pages?: string
  doi?: string
  arxiv?: string
  url?: string
  note?: string
  /** told apart from others of the same authors and year: `a`, `b` … */
  suffix?: string
}

export type Bibliography = Map<string, Entry>

const accents: Record<string, string> = {
  ...{ '"': "\u0308", "'": "\u0301", "`": "\u0300", "^": "\u0302", "~": "\u0303", "=": "\u0304" },
  ...{
    ".": "\u0307",
    u: "\u0306",
    v: "\u030c",
    H: "\u030b",
    c: "\u0327",
    k: "\u0328",
    r: "\u030a",
  },
}
const letters: Record<string, string> = {
  ...{ ss: "ß", o: "ø", O: "Ø", l: "ł", L: "Ł", i: "ı", j: "ȷ" },
  ...{ ae: "æ", AE: "Æ", oe: "œ", OE: "Œ", aa: "å", AA: "Å" },
}

/** LaTeX's ways to write text as the text; formulas stay */
export function plainText(source: string): string {
  return source
    .split(/(\$[^$]*\$)/)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(
              /\\(["'`^~=.]|[uvHckr](?![A-Za-z]))\s*(?:\{\s*\\?([A-Za-z])\s*\}|\\?([A-Za-z]))/g,
              (_all, accent: string, a?: string, b?: string) =>
                ((a ?? b) + accents[accent]).normalize("NFC"),
            )
            .replace(/\\(ss|ae|AE|oe|OE|aa|AA|[oOlLij])(?![A-Za-z])\s?/g, (_all, l) => letters[l])
            .replace(/\\(?:emph|textit|textbf|textsc|texttt|text|url|mbox)\b/g, "")
            .replace(/\\([&%_#{}$])/g, (_all, c) => (/[{}]/.test(c) ? "" : c))
            .replace(/---/g, "—")
            .replace(/--/g, "–")
            .replace(/[{}]/g, "")
            .replace(/~/g, " "),
    )
    .join("")
    .replace(/\s+/g, " ")
    .trim()
}

/** splits at `separator` outside of braces */
function splitOutside(text: string, separator: RegExp): string[] {
  const parts: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{") depth++
    else if (text[i] === "}") depth--
    else if (depth === 0) {
      const found = text.slice(i).match(separator)
      if (found?.index !== 0) continue
      parts.push(text.slice(from, i))
      from = i + found[0].length
      i = from - 1
    }
  }
  return [...parts, text.slice(from)]
}

function person(name: string): Person {
  const [family, ...rest] = splitOutside(name.trim(), /,\s*/)
  // `{The Collaboration}`, one name
  if (!rest.length && !/^\{.*\}$/.test(family)) {
    const words = splitOutside(family, /\s+/)
    // `Ludwig van Beethoven`: the family's name begins with its lower-case words
    const at = words.findIndex((word, i) => i > 0 && /^[a-z]/.test(word))
    const start = at > 0 && at < words.length - 1 ? at : words.length - 1
    return words.length > 1
      ? {
          family: plainText(words.slice(start).join(" ")),
          given: plainText(words.slice(0, start).join(" ")),
        }
      : { family: plainText(family) }
  }
  const given = plainText(rest.join(", "))
  return { family: plainText(family), ...(given && { given }) }
}

const people = (names: string) => splitOutside(names, /\s+and\s+/).map(person)

const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ")

/** `@type{key, name = {value}, …}`, as many as there are */
export function parseBibtex(source: string): { entries: Entry[]; problems: string[] } {
  const entries: Entry[] = []
  const problems: string[] = []
  const strings = new Map(months.map((month) => [month, month]))
  const start = /@(\w+)\s*([{(])/g
  for (let found = start.exec(source); found; found = start.exec(source)) {
    const type = found[1].toLowerCase()
    if (type === "comment") continue
    const close = found[2] === "{" ? "}" : ")"
    let depth = 0
    let end = -1
    for (let i = start.lastIndex; i < source.length && end < 0; i++) {
      if (source[i] === "\\") i++
      else if (source[i] === close && depth === 0) end = i
      else if (source[i] === "{") depth++
      else if (source[i] === "}") depth--
    }
    if (end < 0) {
      problems.push(`${source.slice(found.index).split("\n", 1)[0].trim()} is not closed`)
      break
    }
    const body = source.slice(start.lastIndex, end)
    start.lastIndex = end + 1
    if (type === "preamble") continue
    const parts = splitFields(body)
    const key = type === "string" ? "" : parts.shift()!.trim()
    const fields: Record<string, string> = {}
    for (const part of parts) {
      const at = part.indexOf("=")
      if (at < 0) {
        if (part.trim()) problems.push(`${key}: ${part.trim().slice(0, 40)} is no field`)
        continue
      }
      const name = part.slice(0, at).trim().toLowerCase()
      const value = splitOutside(part.slice(at + 1), /\s*#\s*/)
        .map((v) => v.trim())
        .map((v) => (/^(\{[^]*\}|"[^]*")$/.test(v) ? v.slice(1, -1) : (strings.get(v) ?? v)))
        .join("")
      if (type === "string") strings.set(name, value)
      else fields[name] = value
    }
    if (type === "string") continue
    if (!key || !fields.title) {
      problems.push(`${key || "an entry"} has no ${key ? "title" : "key"}`)
      continue
    }
    entries.push(fromBibtex(key, fields))
  }
  return { entries, problems }
}

/** at the commas outside of braces and quotes */
function splitFields(body: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quoted = false
  let from = 0
  for (let i = 0; i < body.length; i++) {
    const c = body[i]
    if (c === "\\") i++
    else if (c === "{") depth++
    else if (c === "}") depth--
    else if (c === '"' && depth === 0) quoted = !quoted
    else if (c === "," && depth === 0 && !quoted) {
      parts.push(body.slice(from, i))
      from = i + 1
    }
  }
  return [...parts, body.slice(from)]
}

/** without the fields that are undefined or empty */
const filled = <T extends object>(entry: T): T =>
  Object.fromEntries(
    Object.entries(entry).filter(([, value]) => value !== undefined && value !== ""),
  ) as T

function fromBibtex(key: string, f: Record<string, string>): Entry {
  const text = (...names: string[]) => {
    const name = names.find((n) => f[n])
    return name && plainText(f[name])
  }
  const isArxiv = !f.archiveprefix || f.archiveprefix.toLowerCase() === "arxiv"
  return filled<Entry>({
    key,
    authors: people(f.author ?? f.editor ?? "").filter(({ family }) => family),
    edited: (!f.author && Boolean(f.editor)) || undefined,
    title: plainText(f.title),
    year: text("year") ?? text("date")?.match(/\d{4}/)?.[0],
    venue: text(
      ...["journal", "journaltitle", "booktitle", "school", "institution", "howpublished"],
      ...["publisher"],
    ),
    volume: text("volume"),
    number: text("number"),
    pages: text("pages"),
    doi: f.doi?.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//, ""),
    arxiv: isArxiv && f.eprint ? f.eprint.trim().replace(/^arxiv:/i, "") : undefined,
    url: f.url && plainText(f.url),
    note: text("note"),
  })
}

type Hayagriva = Record<string, unknown>

/** Hayagriva's YAML: the work, and in `parent` what it is in */
export function parseHayagriva(source: string): { entries: Entry[]; problems: string[] } {
  const data = yaml.load(source, { schema: yaml.JSON_SCHEMA }) ?? {}
  const entries: Entry[] = []
  const problems: string[] = []
  const said = (value: unknown): string | undefined => {
    if (value === undefined || value === null) return undefined
    if (typeof value === "object") return said((value as Hayagriva).value)
    return String(value)
  }
  const persons = (value: unknown): Person[] =>
    (Array.isArray(value) ? value : value === undefined ? [] : [value]).map((one) => {
      if (typeof one === "object" && one) {
        const { name, "given-name": given, prefix } = one as Record<string, string>
        return filled({ family: [prefix, name].filter(Boolean).join(" "), given })
      }
      const [family, ...rest] = String(one).split(/,\s*/)
      return filled({ family, given: rest.join(", ") || undefined })
    })
  for (const [key, value] of Object.entries(data as Record<string, Hayagriva>)) {
    const title = said(value?.title)
    if (!title) {
      problems.push(`${key} has no title`)
      continue
    }
    const parents = [value.parent ?? []].flat() as Hayagriva[]
    const from = (name: string) =>
      said(value[name]) ?? parents.map((p) => said(p[name])).find(Boolean)
    const serial = [value, ...parents].map((v) => v["serial-number"]).find(Boolean) as
      | Record<string, unknown>
      | string
      | undefined
    const ids = typeof serial === "object" ? serial : {}
    const url = said(value.url)
    entries.push(
      filled<Entry>({
        key,
        authors: persons(value.author ?? value.editor),
        edited: (!value.author && Boolean(value.editor)) || undefined,
        title,
        year: from("date")?.match(/\d{4}/)?.[0],
        venue:
          parents.map((p) => said(p.title)).find(Boolean) ??
          from("publisher") ??
          from("organization"),
        volume: from("volume"),
        number: from("issue"),
        pages: said(value["page-range"])?.replace(/-+/g, "–"),
        doi: said(ids.doi),
        arxiv: said(ids.arxiv)?.replace(/^arxiv:/i, ""),
        url,
        note: said(value.note),
      }),
    )
  }
  return { entries, problems }
}

const { compare } = new Intl.Collator("en", { numeric: true, sensitivity: "base" })

const sortKey = ({ authors, title }: Entry) =>
  authors.map(({ family, given }) => `${family} ${given ?? ""}`).join(", ") || title

/** `Baez & Courser`, `Bai et al.` */
export function shortNames({ authors, title }: Entry): string {
  const names = authors.map(({ family }) => family)
  if (!names.length) return title.split(/\s+/).slice(0, 4).join(" ")
  return names.length > 2 ? `${names[0]} et al.` : names.join(" & ")
}

/** by author and year; those that would be cited alike get letters */
export function makeBibliography(entries: readonly Entry[]): Bibliography {
  const sorted = [...entries].sort(
    (a, b) => compare(sortKey(a), sortKey(b)) || compare(a.year ?? "", b.year ?? ""),
  )
  const alike = new Map<string, Entry[]>()
  for (const entry of sorted) {
    const cited = `${shortNames(entry)} ${entry.year}`
    alike.set(cited, [...(alike.get(cited) ?? []), entry])
  }
  for (const same of alike.values())
    if (same.length > 1 && same[0].year)
      same.forEach((entry, i) => (entry.suffix = String.fromCharCode(97 + (i % 26))))
  return new Map(sorted.map((entry) => [entry.key, entry]))
}

/** the bibliography of the `files` that exist */
export async function readBibliography(
  files: readonly string[],
  warn: (message: string) => void = () => {},
): Promise<Bibliography> {
  const all = new Map<string, Entry>()
  for (const file of files) {
    const source = await readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return undefined
      throw error
    })
    if (source === undefined) continue
    const name = path.basename(file)
    try {
      const { entries, problems } = /\.ya?ml$/.test(file)
        ? parseHayagriva(source)
        : parseBibtex(source)
      for (const problem of problems) warn(`${name}: ${problem}`)
      for (const entry of entries) {
        if (all.has(entry.key)) warn(`${name}: ${entry.key} is there twice`)
        else all.set(entry.key, entry)
      }
    } catch (error) {
      warn(`${name} is not read: ${(error as Error).message.split("\n")[0]}`)
    }
  }
  return makeBibliography([...all.values()])
}
