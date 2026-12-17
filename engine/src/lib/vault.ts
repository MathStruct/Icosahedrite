/**
 * Reading a vault: the files a site publishes, their slugs, and the notes among them. The set
 * of files follows Quartz (`quartz/build.ts`): every `**\/*.*` not ignored by the site's
 * patterns or a `.gitignore`; drafts are left out of the pages but keep their slugs.
 */
import { readFile } from "node:fs/promises"
import path from "node:path"
import { globby } from "globby"
import matter from "gray-matter"
import { slugIndex, slugifyFilePath, type SlugIndex } from "./path"
import { ignoredEverywhere } from "./site"

export interface Note {
  /** path relative to the vault, with `/` */
  file: string
  slug: string
  title: string
  frontmatter: Record<string, unknown>
  /** the markdown after the frontmatter */
  body: string
}

export interface Vault {
  dir: string
  notes: Note[]
  /** the slug of every file of the vault, notes and attachments, drafts included */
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

export function parseNote(file: string, source: string): Note {
  let frontmatter: Record<string, unknown> = {}
  let body = source
  try {
    const parsed = matter(source)
    frontmatter = parsed.data ?? {}
    body = parsed.content
  } catch {
    // a frontmatter that does not parse is kept as text, as Quartz does with a warning
  }
  const stem = path.posix.basename(file).replace(/\.md$/, "")
  const title =
    frontmatter.title != null && String(frontmatter.title) !== "" ? String(frontmatter.title) : stem
  return { file, slug: slugifyFilePath(file), title, frontmatter, body }
}

export async function readVault(dir: string, ignorePatterns: string[]): Promise<Vault> {
  const files = await listFiles(dir, ignorePatterns)
  const slugs = files.map((f) => slugifyFilePath(f))

  const notes: Note[] = []
  const bySlug = new Map<string, string[]>()
  for (const file of files.filter((f) => f.endsWith(".md"))) {
    const note = parseNote(file, await readFile(path.join(dir, file), "utf8"))
    if (isDraft(note.frontmatter)) continue
    const seen = bySlug.get(note.slug)
    if (seen) {
      seen.push(file)
      continue
    }
    bySlug.set(note.slug, [file])
    notes.push(note)
  }
  const collisions = [...bySlug]
    .filter(([, f]) => f.length > 1)
    .map(([slug, f]) => ({ slug, files: f }))
  return { dir, notes, slugs, index: slugIndex(slugs), collisions }
}
