/**
 * What the page shell shows around a page (breadcrumbs, explorer, backlinks, recent notes),
 * computed once for the site from its notes, apart from the components that render it.
 */
import { explorerItems, type ExplorerNode } from "./explorer"
import { pageHref, simplifySlug } from "./path"
import { authorsOf, type Author } from "./people"
import { splitBaseUrl, type SiteConfig } from "./site"
import { stringsFor } from "./strings"
import type { Dates } from "./transformers/dates"
import { slugOfUrl } from "./transformers/links"
import { breadcrumbs, buildTree, explorerTree, type Crumb } from "./tree"

export interface ShellNote {
  id: string
  data: {
    title: string
    file: string
    frontmatter: Record<string, unknown>
    tags: string[]
    links: string[]
    dates: Record<keyof Dates, string>
    translation?: { lang: string; original?: string }
  }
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
  backlinks(slug: string): Crumb[]
  recent: { notes: RecentNote[]; more: number; href?: string } | undefined
}

export function buildShell(notes: readonly ShellNote[], site: SiteConfig): Shell {
  const { base } = splitBaseUrl(site.baseUrl)
  const strings = stringsFor(site.locale)
  const listed = notes.filter(({ data }) => !data.translation)
  const { root } = buildTree(listed)
  const tree = explorerTree(root, site.folderOrder)

  const { compare } = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
  const backlinks = new Map<string, Crumb[]>()
  for (const { id, data } of listed) {
    const from = { title: data.title, href: pageHref(id, base) }
    // `a/b` and `a/b/` are two pages, but Quartz takes `a/index` and `a/` for the same
    const targets = new Set(data.links.map((url) => simplifySlug(slugOfUrl(url, base))))
    for (const target of targets) {
      const sources = backlinks.get(target)
      if (sources) sources.push(from)
      else backlinks.set(target, [from])
    }
  }
  for (const sources of backlinks.values()) sources.sort((a, b) => compare(a.title, b.title))

  return {
    tree,
    explorer(slug) {
      const current = pageHref(slug, base)
      return explorerItems(tree, base + "/", current, (href) => (current + "/").startsWith(href))
    },
    breadcrumbs: (slug) => breadcrumbs(root, slug, base, strings.home),
    backlinks: (slug) => backlinks.get(simplifySlug(slug)) ?? [],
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
