/**
 * Reading paths (C8): an order through a set of notes, declared by one of them in its frontmatter.
 *
 *   path: ["[[Set]]", "[[Function]]"]          one path, named after the note
 *   path:                                       or several, by name
 *     Stage 1: ["[[Preorder]]", "[[Monotone Map]]"]
 *
 * The note that declares a path lists its parts; each part has links to the one before and after.
 */
import { rootRelative, type SlugIndex } from "./path"
import { slugOfUrl } from "./transformers/links"

export interface ReadingPath {
  /** none for the one that is named after its note */
  name?: string
  /** slugs, each once */
  parts: string[]
}

/** `[[a|b]]`, `a`, and what YAML makes of a `[[a]]` without quotes: a list in a list */
export function targetOf(entry: unknown): string | undefined {
  if (Array.isArray(entry)) return entry.length === 1 ? targetOf(entry[0]) : undefined
  if (typeof entry !== "string") return undefined
  return entry
    .trim()
    .replace(/^\[\[(.*)\]\]$/, "$1")
    .split(/[|#]/)[0]
    .trim()
}

export function readingPaths(
  { slug, frontmatter }: { slug: string; frontmatter: Record<string, unknown> },
  {
    index,
    base,
    noteOf,
    warn,
  }: {
    index: SlugIndex
    base: string
    /** the note at a slug or an alias */
    noteOf: (slug: string) => string | undefined
    warn: (message: string) => void
  },
): ReadingPath[] {
  const { path } = frontmatter
  if (!path || typeof path !== "object") return []
  const lists: [string | undefined, unknown][] = Array.isArray(path)
    ? [[undefined, path]]
    : Object.entries(path)
  return lists.flatMap(([name, list]) => {
    if (!Array.isArray(list)) {
      warn(`the reading path ${name} is not a list of notes`)
      return []
    }
    const parts = new Set<string>()
    for (const entry of list) {
      const target = targetOf(entry)
      const part = target && noteOf(slugOfUrl(rootRelative(slug, target, index, base), base))
      if (part) parts.add(part)
      else warn(`a reading path has ${target ?? JSON.stringify(entry)}, which is no note`)
    }
    return parts.size ? [{ name, parts: [...parts] }] : []
  })
}
