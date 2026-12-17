/**
 * A1: what a vault uses. Counts, per site, the markdown syntax, the frontmatter keys, the code
 * fence languages, translations and attachments of the files the engine would publish.
 *
 *   npx tsx tools/survey.ts scan DIR --name NAME [--config quartz.config.ts] [--ignore GLOB]... [--out FILE.json]
 *   npx tsx tools/survey.ts table A.json B.json ...      # a markdown table, one column per site
 *
 * Files are selected as the engine selects them: every file under DIR except .gitignored ones and
 * the ignore patterns (read from --config, a site's quartz.config.ts, or given with --ignore).
 * Counts are of files that use a feature, with the number of uses in brackets.
 */
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { globby } from "globby"
import matter from "gray-matter"

/** a feature: what it is called in the table, and how to find it in a note's text */
export interface Feature {
  name: string
  /** "text": outside code fences and inline code; "raw": the whole note */
  scope: "text" | "raw"
  re: RegExp
}

export const features: Feature[] = [
  { name: "wikilinks `[[…]]`", scope: "text", re: /(?<!!)\[\[[^\]\n]+\]\]/g },
  {
    name: "… with a heading or block `[[a#b]]`",
    scope: "text",
    re: /(?<!!)\[\[[^\]|\n]*#[^\]\n]*\]\]/g,
  },
  { name: "… with a label `[[a\\|b]]`", scope: "text", re: /(?<!!)\[\[[^\]\n]*\|[^\]\n]*\]\]/g },
  { name: "embeds `![[…]]`", scope: "text", re: /!\[\[[^\]\n]+\]\]/g },
  {
    name: "markdown links to notes `[a](b)`",
    scope: "text",
    re: /(?<!!)\[[^\]\n]*\]\((?!https?:|mailto:|#)[^)\n]+\)/g,
  },
  { name: "external links", scope: "text", re: /\]\(https?:[^)\n]+\)|<https?:[^>\n]+>/g },
  { name: "images `![](…)`", scope: "text", re: /!\[[^\]\n]*\]\([^)\n]+\)/g },
  { name: "callouts `> [!type]`", scope: "text", re: /^\s*>\s*\[![\w-]+\]/gm },
  { name: "… foldable `> [!type]-`", scope: "text", re: /^\s*>\s*\[![\w-]+\][+-]/gm },
  { name: "inline tags `#tag`", scope: "text", re: /(?:^|[\s(])#(?![\d\s#])[\p{L}\p{N}_/-]+/gu },
  { name: "display math `$$`", scope: "text", re: /\$\$[\s\S]+?\$\$/g },
  {
    name: "inline math `$…$`",
    scope: "text",
    re: /(?<![\\$\w])\$(?![\s$])[^$\n]+?(?<![\s\\])\$(?![\w$])/g,
  },
  { name: "block ids `^id`", scope: "text", re: /\s\^[\w-]+$/gm },
  { name: "highlights `==…==`", scope: "text", re: /(?<!=)==(?![=\s])[^=\n]+?(?<!\s)==(?!=)/g },
  { name: "comments `%%…%%`", scope: "text", re: /%%[\s\S]*?%%/g },
  { name: "footnotes `[^1]`", scope: "text", re: /\[\^[^\]\n]+\](?!:)/g },
  { name: "tables", scope: "text", re: /^\s*\|.*\|\s*\n\s*\|[\s:|-]+\|\s*$/gm },
  { name: "task lists `- [ ]`", scope: "text", re: /^\s*[-*+] \[[ xX]\]/gm },
  {
    name: "raw HTML tags",
    scope: "text",
    re: /<(?:div|span|details|summary|iframe|img|video|audio|table|br|sup|sub|a|p|figure|svg|script|style)\b/gi,
  },
]

export interface SiteSurvey {
  name: string
  dir: string
  notes: number
  noteBytes: number
  largestNote: { file: string; bytes: number }
  translations: Record<string, number>
  features: Record<string, { files: number; uses: number }>
  fences: Record<string, { files: number; uses: number }>
  callouts: Record<string, number>
  frontmatter: Record<string, number>
  frontmatterErrors: string[]
  attachments: Record<string, { files: number; bytes: number }>
}

/** splits a note's body into its code (fences and inline code) and the rest */
export function splitCode(body: string): { text: string; fences: string[] } {
  const fences: string[] = []
  const out: string[] = []
  let open: { marker: string; lang: string } | null = null
  for (const line of body.split("\n")) {
    const m = line.match(/^\s*(`{3,}|~{3,})\s*([^\s`]*)/)
    if (open) {
      if (m && m[1][0] === open.marker[0] && m[1].length >= open.marker.length && !m[2]) {
        open = null
      }
      out.push("")
      continue
    }
    if (m) {
      open = { marker: m[1], lang: m[2].toLowerCase() || "(none)" }
      fences.push(open.lang)
      out.push("")
      continue
    }
    out.push(line)
  }
  // inline code, including double-backtick spans
  const text = out.join("\n").replace(/(`+)[^`\n][\s\S]*?\1/g, "")
  return { text, fences }
}

function bump(rec: Record<string, { files: number; uses: number }>, key: string, uses: number) {
  if (uses === 0) return
  rec[key] ??= { files: 0, uses: 0 }
  rec[key].files += 1
  rec[key].uses += uses
}

export function surveyNote(src: string, s: SiteSurvey, file: string) {
  let body = src
  try {
    const fm = matter(src)
    body = fm.content
    for (const k of Object.keys(fm.data)) s.frontmatter[k] = (s.frontmatter[k] ?? 0) + 1
  } catch (e) {
    s.frontmatterErrors.push(file)
  }
  const { text, fences } = splitCode(body)
  for (const f of features) {
    const n = (f.scope === "text" ? text : body).match(f.re)?.length ?? 0
    bump(s.features, f.name, n)
  }
  const perLang: Record<string, number> = {}
  for (const l of fences) perLang[l] = (perLang[l] ?? 0) + 1
  for (const [l, n] of Object.entries(perLang)) bump(s.fences, l, n)
  for (const m of text.matchAll(/^\s*>\s*\[!([\w-]+)\]/gm)) {
    const t = m[1].toLowerCase()
    s.callouts[t] = (s.callouts[t] ?? 0) + 1
  }
}

/** the patterns `mathstruct/config.ts` ignores on every site */
export const ignoredEverywhere = ["private", ".obsidian", ".tikz-cache"]

/**
 * A site's ignore patterns, read from the text of its `quartz.config.ts`: the string literals
 * of `ignorePatterns: [...]`, plus those every site ignores. Importing the config would load
 * the whole engine (and its .scss imports), so it is read as text; a config that builds its
 * list from variables is refused rather than read wrongly.
 */
export function ignorePatternsOf(configSource: string): string[] {
  const m = configSource.match(/ignorePatterns\s*:\s*\[([\s\S]*?)\]/)
  if (!m) return [...ignoredEverywhere]
  // a small scanner: string literals are kept, comments outside them skipped, anything else
  // but commas and whitespace refused
  const body = m[1]
  const literals: string[] = []
  for (let i = 0; i < body.length; ) {
    const c = body[i]
    if (c === '"' || c === "'") {
      let j = i + 1
      let lit = ""
      while (j < body.length && body[j] !== c) {
        if (body[j] === "\\") j++
        lit += body[j++]
      }
      literals.push(lit)
      i = j + 1
    } else if (body.startsWith("//", i)) {
      i = body.indexOf("\n", i) === -1 ? body.length : body.indexOf("\n", i)
    } else if (body.startsWith("/*", i)) {
      i = body.indexOf("*/", i) === -1 ? body.length : body.indexOf("*/", i) + 2
    } else if (/[\s,]/.test(c)) {
      i++
    } else {
      throw new Error(
        `ignorePatterns is not a list of string literals (at "${body.slice(i, i + 20)}")`,
      )
    }
  }
  return [...ignoredEverywhere, ...literals]
}

export async function scan(dir: string, name: string, ignore: string[]): Promise<SiteSurvey> {
  const files = (await globby("**/*.*", { cwd: dir, ignore, gitignore: true })).sort()
  const s: SiteSurvey = {
    name,
    dir,
    notes: 0,
    noteBytes: 0,
    largestNote: { file: "", bytes: 0 },
    translations: {},
    features: {},
    fences: {},
    callouts: {},
    frontmatter: {},
    frontmatterErrors: [],
    attachments: {},
  }
  for (const file of files) {
    const full = path.join(dir, file)
    const bytes = fs.statSync(full).size
    const ext = path.extname(file).toLowerCase()
    if (ext !== ".md") {
      s.attachments[ext || "(none)"] ??= { files: 0, bytes: 0 }
      s.attachments[ext || "(none)"].files += 1
      s.attachments[ext || "(none)"].bytes += bytes
      continue
    }
    s.notes += 1
    s.noteBytes += bytes
    if (bytes > s.largestNote.bytes) s.largestNote = { file, bytes }
    const lang = file.match(/\.([a-z]{2}(?:-[A-Za-z]{2,4})?)\.md$/)?.[1]
    if (lang) s.translations[lang] = (s.translations[lang] ?? 0) + 1
    surveyNote(fs.readFileSync(full, "utf8"), s, file)
  }
  return s
}

const kb = (b: number) => (b < 1024 ? `${b} B` : `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB`)
const cell = (c?: { files: number; uses: number }) => (c ? `${c.files} (${c.uses})` : "")

/** one markdown table per part, one column per site */
export function table(sites: SiteSurvey[]): string {
  const head = (first: string) =>
    `| ${first} | ${sites.map((s) => s.name).join(" | ")} |\n|---|${sites.map(() => "---|").join("")}\n`
  const row = (label: string, cells: string[]) => `| ${label} | ${cells.join(" | ")} |\n`
  const keys = (pick: (s: SiteSurvey) => Record<string, unknown>) =>
    [...new Set(sites.flatMap((s) => Object.keys(pick(s))))].sort()

  let out = head("")
  out += row(
    "notes",
    sites.map((s) => String(s.notes)),
  )
  out += row(
    "markdown",
    sites.map((s) => kb(s.noteBytes)),
  )
  out += row(
    "largest note",
    sites.map((s) => `${kb(s.largestNote.bytes)}: ${s.largestNote.file}`),
  )
  out += row(
    "translations",
    sites.map((s) =>
      Object.entries(s.translations)
        .map(([l, n]) => `${n} ${l}`)
        .join(", "),
    ),
  )
  out += row(
    "attachments",
    sites.map((s) => {
      const a = Object.values(s.attachments)
      return `${a.reduce((x, y) => x + y.files, 0)} files, ${kb(a.reduce((x, y) => x + y.bytes, 0))}`
    }),
  )

  out += "\n" + head("syntax: files (uses)")
  for (const f of features)
    out += row(
      f.name,
      sites.map((s) => cell(s.features[f.name])),
    )

  out += "\n" + head("code fences: files (uses)")
  const langs = keys((s) => s.fences).sort(
    (a, b) =>
      sites.reduce((t, s) => t + (s.fences[b]?.uses ?? 0), 0) -
      sites.reduce((t, s) => t + (s.fences[a]?.uses ?? 0), 0),
  )
  for (const l of langs)
    out += row(
      `\`${l}\``,
      sites.map((s) => cell(s.fences[l])),
    )

  out += "\n" + head("callout types")
  for (const t of keys((s) => s.callouts))
    out += row(
      t,
      sites.map((s) => String(s.callouts[t] ?? "")),
    )

  out += "\n" + head("frontmatter keys: files")
  for (const k of keys((s) => s.frontmatter))
    out += row(
      `\`${k}\``,
      sites.map((s) => String(s.frontmatter[k] ?? "")),
    )

  out += "\n" + head("attachments by type")
  for (const e of keys((s) => s.attachments))
    out += row(
      `\`${e}\``,
      sites.map((s) =>
        s.attachments[e] ? `${s.attachments[e].files}, ${kb(s.attachments[e].bytes)}` : "",
      ),
    )
  return out
}

async function main(argv: string[]) {
  const [cmd, ...rest] = argv
  if (cmd === "table") {
    const sites = rest.map((f) => JSON.parse(fs.readFileSync(f, "utf8")) as SiteSurvey)
    process.stdout.write(table(sites))
    return
  }
  if (cmd !== "scan")
    throw new Error("usage: survey.ts scan DIR --name NAME ... | table A.json ...")
  let dir = "",
    name = "",
    out = "",
    config = ""
  const ignore: string[] = []
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i]
    if (a === "--name") name = rest[++i]
    else if (a === "--out") out = rest[++i]
    else if (a === "--config") config = rest[++i]
    else if (a === "--ignore") ignore.push(rest[++i])
    else dir = a
  }
  if (!dir) throw new Error("no directory given")
  if (config) ignore.push(...ignorePatternsOf(fs.readFileSync(config, "utf8")))
  const s = await scan(path.resolve(dir), name || path.basename(path.resolve(dir)), ignore)
  const json = JSON.stringify(s, null, 2)
  if (out) fs.writeFileSync(out, json)
  else process.stdout.write(json + "\n")
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  })
}
