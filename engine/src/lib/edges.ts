/**
 * Typed edges (D1, Q-ADR-0016): what a card or a page says in its frontmatter about how it relates
 * to others.
 *
 *   edges:
 *     - to: 8c1d4e5f-1a2b-4c3d-9e8f-7a6b5c4d3e2f # Monad
 *       type: generalizes
 *       note: "preserves even more structure"
 *     - { to: "[[Functor]]", type: contrasts }
 */
import { pageHref } from "./path"
import type { SiteIndex } from "./siteIndex"

export interface Edge {
  /** the slug of a page or card */
  to: string
  type: string
  note?: string
}

/** how a type reads from its source, and from its target; one way if it is the same */
type Words = readonly [there: string, back?: string]

/** the types with a name in each language; any other type is shown as it is written */
const words: Record<string, Record<string, Words>> = {
  en: {
    generalizes: ["Generalizes", "Generalized by"],
    specializes: ["Specializes", "Specialized by"],
    contrasts: ["Contrasts with"],
    equivalent: ["Equivalent to"],
    example: ["Example of", "Examples"],
    requires: ["Requires", "Required by"],
    proves: ["Proves", "Proved by"],
    implements: ["Implements", "Implemented by"],
    formalizes: ["Formalizes", "Formalized by"],
    "defined-by": ["Defined by", "Defines"],
    related: ["Related to"],
  },
  de: {
    generalizes: ["Verallgemeinert", "Verallgemeinert durch"],
    specializes: ["Spezialisiert", "Spezialisiert durch"],
    contrasts: ["Im Gegensatz zu"],
    equivalent: ["Äquivalent zu"],
    example: ["Beispiel für", "Beispiele"],
    requires: ["Setzt voraus", "Vorausgesetzt von"],
    proves: ["Beweist", "Bewiesen durch"],
    implements: ["Implementiert", "Implementiert durch"],
    formalizes: ["Formalisiert", "Formalisiert durch"],
    "defined-by": ["Definiert durch", "Definiert"],
    related: ["Verwandt mit"],
  },
  zh: {
    generalizes: ["推广", "被推广为"],
    specializes: ["特化", "被特化为"],
    contrasts: ["对比"],
    equivalent: ["等价于"],
    example: ["例证", "例子"],
    requires: ["需要", "后续"],
    proves: ["证明", "证明见"],
    implements: ["实现", "实现见"],
    formalizes: ["形式化", "形式化见"],
    "defined-by": ["定义见", "定义"],
    related: ["相关"],
  },
}

export function edgeWords(type: string, locale: string): Words {
  const known = (words[locale.split("-")[0]] ?? words.en)[type]
  if (known) return known
  const text = type.replaceAll("-", " ")
  return [text[0].toUpperCase() + text.slice(1), `← ${text}`]
}

/** the edges of one frontmatter; `slugOf` finds a page or card by its id or name */
export function readEdges(
  frontmatter: Record<string, unknown>,
  slugOf: (name: string) => string | undefined,
  warn: (message: string) => void,
): Edge[] {
  const { edges } = frontmatter
  if (edges === undefined || edges === null) return []
  if (!Array.isArray(edges)) {
    warn("edges is not a list")
    return []
  }
  return edges.flatMap((edge): Edge[] => {
    // `[[a]]` without quotes is a list in a list to YAML
    const written = [edge?.to].flat(3)[0]
    if (typeof written !== "string") {
      warn(`an edge without "to": ${JSON.stringify(edge)}`)
      return []
    }
    const name = written.trim().replace(/^\[\[([^|\]#]*).*\]\]$/, "$1")
    const to = slugOf(name.trim())
    if (to === undefined) {
      warn(`an edge leads to ${written}, which is neither a card nor a page`)
      return []
    }
    const type = typeof edge.type === "string" && edge.type.trim() ? edge.type.trim() : "related"
    return [{ to, type, ...(typeof edge.note === "string" ? { note: edge.note } : {}) }]
  })
}

/** what a page or card is related to in one way */
export interface Relation {
  type: string
  label: string
  items: {
    slug: string
    title: string
    href: string
    note?: string
    /** the two side by side */
    compare?: string
  }[]
}

/** the address of a page, or of a card in its list */
export const hrefOf = (slug: string, { cards }: Pick<SiteIndex, "cards">, base: string) =>
  pageHref(cards.get(slug) ?? slug, base)

/** the edges from `slug` and to it, by type: its own first, in the order they are written */
export function relationsOf(
  slug: string,
  index: Pick<SiteIndex, "edges" | "targets" | "cards">,
  base: string,
  locale: string,
): Relation[] {
  const groups = new Map<string, Relation>()
  const add = (type: string, label: string, other: string, note?: string) => {
    const group = groups.get(label) ?? { type, label, items: [] }
    groups.set(label, group)
    const title = index.targets.get(other)?.title
    if (title === undefined || other === slug || group.items.some((i) => i.slug === other)) return
    group.items.push({ slug: other, title, href: hrefOf(other, index, base), note })
  }
  for (const { to, type, note } of index.edges.get(slug) ?? [])
    add(type, edgeWords(type, locale)[0], to, note)
  for (const [from, edges] of index.edges)
    for (const { to, type, note } of edges) {
      const [there, back = there] = edgeWords(type, locale)
      if (to === slug) add(type, back, from, note)
    }
  return [...groups.values()].filter(({ items }) => items.length)
}
