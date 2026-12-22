/**
 * What the page shell shows around a page (breadcrumbs, explorer, backlinks, recent notes),
 * computed once for the site from its notes, apart from the components that render it.
 */
import { explorerItems, type ExplorerNode } from "./explorer"
import { pageHref } from "./path"
import { authorsOf, type Author } from "./people"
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

export interface Shell {
  tree: ExplorerNode[]
  /** the explorer's list on the page `slug`, open down to it */
  explorer(slug: string): string
  breadcrumbs(slug: string): Crumb[]
  /** the notes that link to `slug`, by title */
  backlinks(slug: string): BacklinkItem[]
  recent: { notes: RecentNote[]; more: number; href?: string } | undefined
}

export function buildShell(
  notes: readonly ShellNote[],
  site: SiteConfig,
  index: Pick<SiteIndex, "backlinks">,
): Shell {
  const { base } = splitBaseUrl(site.baseUrl)
  const strings = stringsFor(site.locale)
  const listed = notes.filter(({ data }) => !data.translation)
  const { root } = buildTree(listed)
  const tree = explorerTree(root, site.folderOrder)

  const titles = new Map(listed.map(({ id, data }) => [id, data.title]))

  return {
    tree,
    explorer(slug) {
      const current = pageHref(slug, base)
      return explorerItems(tree, base + "/", current, (href) => (current + "/").startsWith(href))
    },
    breadcrumbs: (slug) => breadcrumbs(root, slug, base, strings.home),
    backlinks: (slug) =>
      (index.backlinks.get(slug) ?? []).map(({ from, context }) => ({
        title: titles.get(from)!,
        href: pageHref(from, base),
        context,
      })),
    recent: site.recentNotes && recentNotes(listed, site, base),
  }
}

function recentNotes(notes: readonly ShellNote[], site: SiteConfig, base: string): Shell["recent"] {
  const { limit = 3, folder = "", tags = true } = site.recentNotes!
  const date = ({ data }: ShellNote) => data.dates[site.defaultDateType]
  const below = notes
    .filter(({ id }) => id.startsWith(folder) && id !== `${folder}index`)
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
