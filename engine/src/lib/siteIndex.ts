/**
 * What pass 1 knows once every note is rendered (Q-SPEC-002): the build's one index of how notes
 * relate. Pass 2 (`pages.ts`) and the page shell read it and never change it. It names pages by their full slug
 * (`a/index` for a folder's page).
 */
import { publishedFiles } from "./brokenLinks"
import { cardLists, placeOf } from "./cards"
import type { Edge } from "./edges"
import { buildListings } from "./listing"
import { resolve, type LinkTarget } from "./references"
import type { SiteConfig } from "./site"
import { fillContext } from "./transformers/linkContexts"
import { slugOfUrl } from "./transformers/links"

/** what the index is made from: a note as pass 1 leaves it */
export interface IndexInput extends Partial<LinkTarget> {
  slug: string
  file: string
  aliases: readonly string[]
  title: string
  tags: readonly string[]
  /** root-relative URLs, as written */
  links: readonly string[]
  /** the words around its links, as HTML, by the slug linked to */
  linkContexts?: Readonly<Record<string, string>>
  /** the keys of the works it cites */
  citations?: readonly string[]
  translation?: unknown
}

export interface Backlink {
  /** the note that links */
  from: string
  /** the words around its link, as HTML; none if they say no more than the link */
  context?: string
}

export interface SiteIndex {
  /** the page a redirect page leads to, by the redirect's slug */
  readonly redirects: ReadonlyMap<string, string>
  /** what each note links to: pages and files, published or not, each once; redirects followed */
  readonly links: ReadonlyMap<string, readonly string[]>
  /** the notes that link to a page, by title; translations are left out */
  readonly backlinks: ReadonlyMap<string, readonly Backlink[]>
  /** each note's title, blocks and theorems, for the links to them (`references.ts`) */
  readonly targets: ReadonlyMap<string, LinkTarget>
  /** the notes that cite a work, by its key and by title */
  readonly citedBy: ReadonlyMap<string, readonly { slug: string; title: string }[]>
  /** the typed edges, by the page or card that has them (`edges.ts`) */
  readonly edges: ReadonlyMap<string, readonly Edge[]>
  /** where each card is shown, `cards/<tag>#<id>`, by its slug `cards/<id>` */
  readonly cards: ReadonlyMap<string, string>
  /** the files that the build publishes (`brokenLinks.ts`) */
  readonly files: ReadonlySet<string>
}

/** the index without the published files, which need the disk */
export function linkIndex(
  notes: readonly IndexInput[],
  redirects: ReadonlyMap<string, string>,
  base: string,
  edges: SiteIndex["edges"] = new Map(),
): Omit<SiteIndex, "files"> {
  const targets = new Map(
    notes.map(({ slug, title, blocks = {}, theorems = {}, features = [] }) => [
      slug,
      { title, blocks, theorems, features },
    ]),
  )
  const labelOf = (ref: string) => resolve(ref, { targets, redirects }).theorem?.label
  const links = new Map<string, readonly string[]>()
  const sources = new Map<string, (Backlink & { title: string })[]>()
  for (const note of notes) {
    const targets = new Set<string>()
    const contexts = new Map<string, string>()
    for (const url of note.links) {
      const slug = slugOfUrl(url, base)
      const target = redirects.get(slug) ?? slug
      targets.add(target)
      const context = note.linkContexts?.[slug]
      if (context && !contexts.has(target)) contexts.set(target, fillContext(context, labelOf))
    }
    for (const { to } of edges.get(note.slug) ?? []) targets.add(to)
    links.set(note.slug, [...targets])
    if (note.translation) continue
    for (const target of targets) {
      const link = { from: note.slug, title: note.title, context: contexts.get(target) }
      const others = sources.get(target)
      if (others) others.push(link)
      else sources.set(target, [link])
    }
  }
  const { compare } = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
  const backlinks = new Map(
    Array.from(sources, ([slug, links]) => [
      slug,
      links
        .sort((a, b) => compare(a.title, b.title))
        .map(({ from, context }) => (context ? { from, context } : { from })),
    ]),
  )
  const citedBy = new Map<string, { slug: string; title: string }[]>()
  for (const { slug, title, citations = [], translation } of notes) {
    if (translation) continue
    for (const key of citations) {
      const others = citedBy.get(key)
      if (others) others.push({ slug, title })
      else citedBy.set(key, [{ slug, title }])
    }
  }
  for (const those of citedBy.values()) those.sort((a, b) => compare(a.title, b.title))
  return { redirects, links, backlinks, targets, citedBy, edges, cards: new Map() }
}

export async function buildSiteIndex(
  notes: readonly IndexInput[],
  site: Pick<SiteConfig, "vault" | "ignorePatterns" | "static" | "rss" | "addedPaths"> &
    Partial<Pick<SiteConfig, "feeds">>,
  base: string,
  out?: string,
  cards: readonly IndexInput[] = [],
  edges: SiteIndex["edges"] = new Map(),
  /** the slugs of further pages */
  more: readonly string[] = [],
): Promise<SiteIndex> {
  const listings = buildListings(
    notes.map(({ slug: id, ...data }) => ({ id, data })),
    base,
  )
  const redirects = new Map([
    ...listings.redirects.map(({ slug, href }) => [slug, slugOfUrl(href, base)] as const),
    ...cards.flatMap(({ slug, aliases }) => aliases.map((alias) => [alias, slug] as const)),
  ])
  const files = await publishedFiles(listings, site, out)
  const lists = cardLists(
    cards.map(({ slug, title, tags }) => ({
      ...{ slug, title },
      frontmatter: { title, tags: [...tags] },
    })),
  )
  for (const slug of more) files.add(`${slug}.html`)
  for (const { slug } of lists) files.add(`${slug}.html`)
  return {
    ...linkIndex([...notes, ...cards], redirects, base, edges),
    cards: new Map(cards.map(({ slug, tags }) => [slug, placeOf(slug, tags)])),
    files,
  }
}
