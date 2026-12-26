/**
 * Reading a vault: the files a site publishes, their slugs, and the notes among them. The set
 * of files follows Quartz (`quartz/build.ts`): every `**\/*.*` not ignored by the site's
 * patterns or a `.gitignore`; drafts are left out of the pages but keep their slugs.
 */
import { readFile } from "node:fs/promises"
import path from "node:path"
import { globby } from "globby"
import matter from "gray-matter"
import yaml from "js-yaml"
import { cardSlug, isId } from "./cards"
import { slugIndex, slugifyFilePath, slugTag, type SlugIndex } from "./path"
import { ignoredEverywhere } from "./site"

export interface Note {
  /** path relative to the vault, with `/` */
  file: string
  slug: string
  title: string
  /** as written, with `title`, `tags` (slugs), `aliases` and `cssclasses` normalised */
  frontmatter: Record<string, unknown> & { title: string; tags?: string[] }
  /** the slugs of the note's `aliases` (redirect pages, A5) */
  aliases: string[]
  /** a `.card` that is no page (`cards.ts`) */
  card?: true
  /** the markdown after the frontmatter */
  body: string
}

export interface Vault {
  dir: string
  notes: Note[]
  /** `.card` files without `page: true`; their aliases are the names they can be linked by */
  cards: Note[]
  /** what is wrong with a card, by file */
  problems: { file: string; problem: string }[]
  /** the slug of every file of the vault, notes and attachments, drafts included, and of every
   * alias of a note */
  slugs: string[]
  index: SlugIndex
  /** files left out because another file has the same slug */
  collisions: { slug: string; files: string[] }[]
}

export async function listFiles(dir: string, ignorePatterns: string[]): Promise<string[]> {
  const files = await globby("**/*.*", {
    cwd: dir,
    ignore: [...ignoredEverywhere, ...ignorePatterns],
    gitignore: true,
  })
  return files.map((f) => f.split(path.sep).join("/")).sort()
}

function isDraft(frontmatter: Record<string, unknown>): boolean {
  return frontmatter.draft === true || frontmatter.draft === "true"
}

function first(data: Record<string, unknown>, keys: string[]): unknown {
  for (const k of keys) if (data[k] !== undefined && data[k] !== null) return data[k]
}

/** a list, or a comma-separated string, to a list of strings */
function toList(input: unknown): string[] | undefined {
  if (input === undefined || input === null) return undefined
  const list = Array.isArray(input)
    ? input
    : String(input)
        .split(",")
        .map((t) => t.trim())
  return list
    .filter((t: unknown) => typeof t === "string" || typeof t === "number")
    .map((t: string | number) => t.toString())
}

/**
 * A note's frontmatter and body. YAML is read with the JSON schema, as Quartz reads it, so a
 * date stays the string it was written as. Keys are normalised as Quartz's `FrontMatter`
 * (`quartz/plugins/transformers/frontmatter.ts`) does: `title` (default the file's name),
 * `tags` (or `tag`, as tag slugs), `aliases` (or `alias`), `cssclasses` (or `cssclass`).
 */
export function parseNote(file: string, source: string): Note {
  let data: Record<string, unknown> = {}
  let body = source
  try {
    const parsed = matter(source, {
      engines: {
        yaml: (s) => (yaml.load(s, { schema: yaml.JSON_SCHEMA }) ?? {}) as object,
        // gray-matter would run what stands between `---js` and `---`
        javascript: () => {
          throw new Error("a note runs no code")
        },
      },
    })
    data = parsed.data ?? {}
    body = parsed.content
  } catch {
    // a frontmatter that does not parse is kept as text, as Quartz does with a warning
  }
  const stem = path.posix.basename(file).replace(/\.(md|card)$/, "")
  const title = data.title != null && String(data.title) !== "" ? String(data.title) : stem
  const frontmatter: Note["frontmatter"] = { ...data, title }
  const tags = toList(first(data, ["tags", "tag"]))
  if (tags) frontmatter.tags = [...new Set(tags.map(slugTag))]
  const aliasNames = toList(first(data, ["aliases", "alias"]))
  if (aliasNames) frontmatter.aliases = aliasNames
  const cssclasses = toList(first(data, ["cssclasses", "cssclass"]))
  if (cssclasses) frontmatter.cssclasses = cssclasses
  // Quartz appends `.md` to every alias, one ending in `.md` included (its check compares
  // with "md", not ".md"); kept, so that an alias keeps its URL
  const aliases = (aliasNames ?? []).map((a) => slugifyFilePath(a + ".md"))
  return { file, slug: slugifyFilePath(file), title, frontmatter, aliases, body }
}

export async function readVault(dir: string, ignorePatterns: string[]): Promise<Vault> {
  const files = await listFiles(dir, ignorePatterns)
  // a card is linked to by its name, a card that is a page as a note is
  const slugs = files.filter((f) => !f.endsWith(".card")).map((f) => slugifyFilePath(f))
  const cards: Note[] = []
  const problems: Vault["problems"] = []
  const ids = new Map<string, string>()
  const sources: Note[] = []
  for (const file of files.filter((f) => f.endsWith(".card"))) {
    const asNote = `${file.slice(0, -".card".length)}.md`
    const card = { ...parseNote(asNote, await readFile(path.join(dir, file), "utf8")), file }
    if (isDraft(card.frontmatter)) continue
    const { id, page } = card.frontmatter
    const other = isId(id) && ids.get(id.toLowerCase())
    if (page === true && !isId(id)) {
      sources.push(card)
      slugs.push(card.slug)
    } else if (!isId(id))
      problems.push({ file, problem: "is left out: it has no id (mathstruct/format-cards.sh)" })
    else if (other) problems.push({ file, problem: `is left out: ${other} has the same id` })
    else {
      ids.set(id.toLowerCase(), file)
      if (page === true) {
        // the id is one more name of the page
        sources.push({ ...card, aliases: [...card.aliases, cardSlug(id)] })
        slugs.push(card.slug)
        continue
      }
      const named = path.posix.join(
        path.posix.dirname(asNote),
        `${card.title.replaceAll("/", " ")}.md`,
      )
      const aliases = [...new Set([card.slug, slugifyFilePath(named), ...card.aliases])]
      cards.push({ ...card, slug: cardSlug(id), aliases, card: true })
    }
  }

  const notes: Note[] = []
  const bySlug = new Map<string, string[]>()
  for (const file of files.filter((f) => f.endsWith(".md")))
    sources.push(parseNote(file, await readFile(path.join(dir, file), "utf8")))
  for (const note of sources) {
    if (isDraft(note.frontmatter)) continue
    const seen = bySlug.get(note.slug)
    if (seen) {
      seen.push(note.file)
      continue
    }
    bySlug.set(note.slug, [note.file])
    notes.push(note)
  }
  const collisions = [...bySlug]
    .filter(([, f]) => f.length > 1)
    .map(([slug, f]) => ({ slug, files: f }))
  // as in Quartz, an alias is a slug that links resolve to (its redirect page is A5's)
  const all = [...slugs, ...notes.flatMap((n) => n.aliases)]
  // a page keeps its name if a card has the same
  const taken = new Set(all)
  for (const card of cards) {
    card.aliases = card.aliases.filter((alias) => !taken.has(alias))
    for (const slug of [card.slug, ...card.aliases]) {
      taken.add(slug)
      all.push(slug)
    }
  }
  return { dir, notes, cards, problems, slugs: all, index: slugIndex(all), collisions }
}
