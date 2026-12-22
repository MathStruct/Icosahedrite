/**
 * A note's dates, ported from Quartz's `CreatedModifiedDate`
 * (`quartz/plugins/transformers/lastmod.ts`): from the sources a site names, in order, the first
 * that has one. Frontmatter: `created` (or `date`), `modified` (or `lastmod`, `updated`,
 * `last-modified`, else `created`), `published` (or `publishDate`, `date`). Git: the time of the
 * last commit that changed the file, read for the whole repository with one `git log`; a note reached
 * through a symbolic link (Moonkale's `markdown/sophia`) is looked up where it really is.
 * Filesystem: the file's birth and modification times.
 */
import { execFileSync } from "node:child_process"
import { realpathSync, statSync } from "node:fs"
import path from "node:path"

export type DateSource = "frontmatter" | "git" | "filesystem"

export interface Dates {
  created: Date
  modified: Date
  published: Date
}

type MaybeDate = undefined | string | number | Date

function first(fm: Record<string, unknown>, keys: string[]): MaybeDate {
  for (const k of keys) if (fm[k] !== undefined && fm[k] !== null) return fm[k] as MaybeDate
}

/** the last commit time of each file of the repository that holds `dir`, by absolute path */
export function gitDates(dir: string): Map<string, number> | undefined {
  const dates = new Map<string, number>()
  let root: string
  let log: string
  try {
    const git = (...args: string[]) =>
      execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", maxBuffer: 1 << 30 })
    root = git("rev-parse", "--show-toplevel").trim()
    // `-c`: of a merge, the files it changed itself, such as a repository merged into a folder;
    // without it a merge lists none
    log = git(
      ...["-c", "core.quotepath=off", "log", "-c"],
      ...["--format=%x00%ct", "--name-only", "--no-renames"],
    )
  } catch {
    return undefined
  }
  let time = 0
  for (const line of log.split("\n")) {
    if (line.startsWith("\0")) time = Number(line.slice(1)) * 1000
    else if (line) {
      // the log is newest first, so a file's first mention is its last change
      const file = path.join(root, line)
      if (!dates.has(file)) dates.set(file, time)
    }
  }
  return dates
}

function coerceDate(file: string, d: MaybeDate, warn: (m: string) => void): Date {
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) d = `${d}T00:00:00`
  const dt = new Date(d as string)
  const invalid = isNaN(dt.getTime()) || dt.getTime() === 0
  if (invalid && d !== undefined) warn(`${file}: the date "${String(d)}" is not a date`)
  return invalid ? new Date() : dt
}

export function datesOf(
  file: string,
  fullPath: string,
  frontmatter: Record<string, unknown>,
  sources: DateSource[],
  git: Map<string, number> | undefined,
  warn: (m: string) => void = console.warn,
): Dates {
  let created: MaybeDate
  let modified: MaybeDate
  let published: MaybeDate
  for (const source of sources) {
    if (source === "filesystem") {
      const st = statSync(fullPath)
      created ||= st.birthtimeMs
      modified ||= st.mtimeMs
    } else if (source === "frontmatter") {
      const c = first(frontmatter, ["created", "date"])
      created ||= c
      modified ||= first(frontmatter, ["modified", "lastmod", "updated", "last-modified"]) || c
      published ||= first(frontmatter, ["published", "publishDate", "date"])
    } else if (source === "git" && git) {
      modified ||= git.get(realpathSync(fullPath))
    }
  }
  return {
    created: coerceDate(file, created, warn),
    modified: coerceDate(file, modified, warn),
    published: coerceDate(file, published, warn),
  }
}
