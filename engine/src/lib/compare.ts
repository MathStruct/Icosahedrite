/**
 * Two pages side by side (D7): `/compare/a/b` for the pairs that a page names in its frontmatter,
 * `compare: ["[[b]]"]`, and for pages with a `contrasts` edge between them.
 */
import type { Element, Root as Hast } from "hast"
import { SKIP, visit } from "unist-util-visit"
import { targetOf } from "./paths"
import type { Edge } from "./edges"

export type Pair = readonly [left: string, right: string]

export const compareSlug = ([a, b]: Pair) => `compare/${a}/${b}`

/** each pair once, as it is named first */
export function comparedPairs(
  notes: readonly { slug: string; frontmatter: Record<string, unknown> }[],
  edges: ReadonlyMap<string, readonly Edge[]>,
  slugOf: (name: string, from: string) => string | undefined,
  warn: (slug: string, message: string) => void,
): Pair[] {
  const pages = new Set(notes.map(({ slug }) => slug))
  const pairs = new Map<string, Pair>()
  const add = (a: string, b: string) => {
    if (a === b || !pages.has(b) || pairs.has(compareSlug([b, a]))) return
    pairs.set(compareSlug([a, b]), [a, b])
  }
  for (const { slug, frontmatter } of notes) {
    const { compare } = frontmatter
    for (const entry of compare === undefined || compare === null ? [] : [compare].flat()) {
      const name = targetOf(entry)
      const other = name && slugOf(name, slug)
      if (other) add(slug, other)
      else warn(slug, `compares with ${name ?? JSON.stringify(entry)}, which is no page`)
    }
    for (const { to, type } of edges.get(slug) ?? []) if (type === "contrasts") add(slug, to)
  }
  return [...pairs.values()]
}

/** without the ids, but for those in a drawing, which its parts refer to */
export function withoutIds(tree: Hast | Element): void {
  visit(tree, "element", ({ tagName, properties }) => {
    if (tagName === "svg") return SKIP
    delete properties.id
  })
}

/** a page's tree for one half: its ids belong to the page itself, and so do the links to them */
export function halfOf(tree: Hast, href: string): Hast {
  const half = structuredClone(tree)
  withoutIds(half)
  visit(half, "element", ({ tagName, properties }) => {
    if (tagName === "a" && String(properties.href).startsWith("#"))
      properties.href = href + properties.href
  })
  return half
}
