/**
 * What the page shell shows around a page (breadcrumbs, explorer, backlinks, recent notes),
 * computed once for the site from its notes, apart from the components that render it.
 */
import { hrefOf, relationsOf, type Relation } from "./edges"
import { explorerItems, type ExplorerNode } from "./explorer"
import { pageHref } from "./path"
import type { ReadingPath } from "./paths"
import { authorsOf, type Author } from "./people"
import { relatedNotes } from "./related"
import { splitBaseUrl, type SiteConfig } from "./site"
import type { SiteIndex } from "./siteIndex"
import { stringsFor } from "./strings"
import type { Dates } from "./transformers/dates"
import { breadcrumbs, buildTree, explorerTree, type Crumb } from "./tree"

export interface ShellNote {
  id: string
  data: {
    title: string
    file: string
    frontmatter: Record<string, unknown>
    tags: string[]
    dates: Record<keyof Dates, string>
    translation?: { lang: string; original?: string }
    paths?: ReadingPath[]
  }
}

/** a note that links to the page */
export interface BacklinkItem extends Crumb {
  /** the words around its link, as HTML */
  context?: string
}

interface RecentNote extends Crumb {
  date: string
  authors: Author[]
  tags: Crumb[]
}

/** a reading path as the note that declares it lists it */
export interface PathList {
  name?: string
  parts: Crumb[]
}
/** a note's place in a reading path */
export interface PathPlace extends Crumb {
  at: number
  of: number
  previous?: Crumb
  next?: Crumb
}

export interface Shell {
  /** the reading paths the note `slug` declares, and those it is part of */
  paths(slug: string): { lists: PathList[]; places: PathPlace[] }
  tree: ExplorerNode[]
  /** the explorer's list on the page `slug`, open down to it */
  explorer(slug: string): string
  breadcrumbs(slug: string): Crumb[]
  /** the notes that belong with `slug` and have no link to it */
  seeAlso(slug: string): Crumb[]
  /** the typed edges from `slug` and to it */
  relations(slug: string): Relation[]
  /** the notes that link to `slug` without a typed edge, by title */
  backlinks(slug: string): BacklinkItem[]
  recent: { notes: RecentNote[]; more: number; href?: string } | undefined
}

export function buildShell(
  notes: readonly ShellNote[],
  site: SiteConfig,
  index: Pick<SiteIndex, "backlinks"> &
    Partial<Pick<SiteIndex, "edges" | "cards" | "targets" | "files" | "links">>,
): Shell {
  const { base } = splitBaseUrl(site.baseUrl)
  const strings = stringsFor(site.locale)
  const listed = notes.filter(({ data }) => !data.translation)
  const { root } = buildTree(listed)
  const tree = explorerTree(root, site.folderOrder)

  const titles = new Map(listed.map(({ id, data }) => [id, data.title]))

  /** the pages of a source file and of what it defines (`leanPages.ts`) have each other anyway */
  const sources = new Map(
    listed
      .filter(({ data }) => data.frontmatter.symbol)
      .map(({ id, data }) => [id, data.file] as const),
  )
  const files = new Set(listed.flatMap(({ id, data }) => (data.frontmatter.codeFile ? [id] : [])))
  const isOneFile = (a: string, b: string) =>
    (files.has(a) || files.has(b)) && sources.get(a) === sources.get(b)

  const { edges = new Map(), cards = new Map(), targets = new Map() } = index
  const typed = { edges, cards, targets }
  const related = relatedNotes(
    listed.map(({ id, data }) => ({ slug: id, tags: data.tags })),
    { links: index.links ?? new Map() },
    site.related,
  )
  const linkTo = (slug: string): Crumb => ({ title: titles.get(slug)!, href: pageHref(slug, base) })
  const lists = new Map<string, PathList[]>()
  const places = new Map<string, PathPlace[]>()
  for (const { id, data } of listed) {
    for (const { name, parts } of data.paths ?? []) {
      const links = parts.filter((part) => titles.has(part)).map(linkTo)
      lists.set(id, [...(lists.get(id) ?? []), { name, parts: links }])
      parts
        .filter((part) => titles.has(part))
        .forEach((part, i) => {
          const place: PathPlace = {
            ...{ title: name ?? data.title, href: pageHref(id, base) },
            ...{ at: i + 1, of: links.length, previous: links[i - 1], next: links[i + 1] },
          }
          places.set(part, [...(places.get(part) ?? []), place])
        })
    }
  }

  return {
    paths: (slug) => ({ lists: lists.get(slug) ?? [], places: places.get(slug) ?? [] }),
    tree,
    explorer(slug) {
      const current = pageHref(slug, base)
      return explorerItems(tree, base + "/", current, (href) => (current + "/").startsWith(href))
    },
    breadcrumbs: (slug) => breadcrumbs(root, slug, base, strings.home),
    seeAlso: (slug) => (related.get(slug) ?? []).map(linkTo),
    relations: (slug) =>
      relationsOf(slug, typed, base, site.locale).map((relation) => ({
        ...relation,
        items: relation.items.map((item) => {
          const pair = [`compare/${slug}/${item.slug}`, `compare/${item.slug}/${slug}`]
          const compare = pair.find((page) => index.files?.has(`${page}.html`))
          return compare ? { ...item, compare: pageHref(compare, base) } : item
        }),
      })),
    backlinks: (slug) => {
      // a page with a typed edge is among the relations
      const related = new Set(
        relationsOf(slug, typed, base, site.locale).flatMap(({ items }) =>
          items.map((i) => i.slug),
        ),
      )
      return (index.backlinks.get(slug) ?? [])
        .filter(({ from }) => !related.has(from) && !isOneFile(slug, from))
        .map(({ from, context }) => ({
          title: titles.get(from) ?? typed.targets.get(from)!.title,
          href: hrefOf(from, typed, base),
          context,
        }))
    },
    recent: site.recentNotes && recentNotes(listed, site, base),
  }
}

function recentNotes(notes: readonly ShellNote[], site: SiteConfig, base: string): Shell["recent"] {
  const { limit = 3, folder = "", tags = true } = site.recentNotes!
  const date = ({ data }: ShellNote) => data.dates[site.defaultDateType]
  const below = notes
    .filter(
      ({ id, data }) =>
        id.startsWith(folder) && id !== `${folder}index` && !data.frontmatter.symbol,
    )
    .sort((a, b) => date(b).localeCompare(date(a)) || a.data.title.localeCompare(b.data.title))
  return {
    notes: below.slice(0, limit).map((note) => ({
      title: note.data.title,
      href: pageHref(note.id, base),
      date: date(note),
      authors: authorsOf(note.data.frontmatter, site.peoplePages, base),
      tags: tags
        ? note.data.tags.map((tag) => ({ title: tag, href: pageHref(`tags/${tag}`, base) }))
        : [],
    })),
    more: Math.max(0, below.length - limit),
    href: folder ? pageHref(folder, base) : undefined,
  }
}
