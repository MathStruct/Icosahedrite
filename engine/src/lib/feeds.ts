/**
 * The files about a site's notes for machines (Q-SPEC-001 §5), computed from the notes' data:
 * `sitemap.xml` and `index.xml` (RSS), as Quartz's `ContentIndex` wrote them, and what the search
 * index is made from. Translations are in none of them.
 */
import { escapeHTML } from "./escape"
import { pageHref, slugifyFilePath, slugTag } from "./path"
import { splitBaseUrl, type SiteConfig } from "./site"

/** what this module reads of a note (an entry of the `notes` collection) */
export interface FeedNote {
  id: string
  data: {
    title: string
    file: string
    frontmatter: Record<string, unknown>
    tags: string[]
    /** as HTML, unless it is the frontmatter's */
    description: string
    /** as HTML */
    text: string
    translation?: unknown
    /** ISO dates */
    dates: { created: string; modified: string; published: string }
  }
}

type FeedSite = Pick<SiteConfig, "baseUrl" | "defaultDateType" | "pageTitle">

/** how many notes the RSS feed has */
export const rssLimit = 10

/** the absolute URL of a page, percent-encoded */
export function absoluteUrl(slug: string, baseUrl: string): string {
  const { origin, base } = splitBaseUrl(baseUrl)
  return origin + encodeURI(pageHref(slug, base))
}

const bySlug = (a: FeedNote, b: FeedNote) => (a.id < b.id ? -1 : 1)
const listed = (notes: readonly FeedNote[]) => notes.filter((n) => !n.data.translation).sort(bySlug)

export function sitemap(notes: readonly FeedNote[], site: FeedSite): string {
  const urls = listed(notes).map(
    (n) =>
      `<url><loc>${escapeHTML(absoluteUrl(n.id, site.baseUrl))}</loc>` +
      `<lastmod>${n.data.dates[site.defaultDateType]}</lastmod></url>\n`,
  )
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("")}</urlset>\n`
  )
}

/** the newest notes, by the site's date type; those of one date by slug, so that builds agree */
export function rss(
  notes: readonly FeedNote[],
  site: FeedSite,
  /** a feed of a folder or tag: its page's title, and each note's whole text */
  own?: { title: string; page: string; contentOf: (note: FeedNote) => string },
): string {
  const date = (n: FeedNote) => n.data.dates[site.defaultDateType]
  const items = listed(notes)
    .filter(({ data }) => !data.frontmatter.symbol)
    .sort((a, b) => (date(a) === date(b) ? 0 : date(a) < date(b) ? 1 : -1))
    .slice(0, rssLimit)
    .map((n) => {
      const url = escapeHTML(absoluteUrl(n.id, site.baseUrl))
      const written = n.data.frontmatter.description
      const isText = typeof written === "string" && written !== ""
      // readers take the description for HTML
      const html = (isText ? escapeHTML(n.data.description) : n.data.description).trim()
      return `<item>
<title>${escapeHTML(n.data.title)}</title>
<link>${url}</link>
<guid>${url}</guid>
<description>${escapeHTML(html)}</description>
${own ? `<content:encoded>${escapeHTML(own.contentOf(n))}</content:encoded>\n` : ""}<pubDate>${new Date(date(n)).toUTCString()}</pubDate>
</item>
`
    })
  const title = escapeHTML(own ? `${own.title} · ${site.pageTitle}` : site.pageTitle)
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"${own ? ' xmlns:content="http://purl.org/rss/1.0/modules/content/"' : ""}>
<channel>
<title>${title}</title>
<link>${escapeHTML(absoluteUrl(own?.page ?? "index", site.baseUrl))}</link>
<description>Last ${rssLimit} notes on ${title}</description>
<generator>icosahedrite</generator>
${items.join("")}</channel>
</rss>
`
}

/** the feeds of folders and tags that a site asks for (`feeds`) */
export function extraFeeds(feeds: readonly string[]) {
  return feeds.map((name) => {
    const tag = name.startsWith("#") ? slugTag(name.slice(1)) : undefined
    const folder = tag === undefined ? slugifyFilePath(name.slice(0, -1), true) + "/" : ""
    const page = tag === undefined ? `${folder}index` : `tags/${tag}`
    return {
      name,
      page,
      file: tag === undefined ? `${folder}index.xml` : `${page}/index.xml`,
      has: ({ id, data }: Pick<FeedNote, "id"> & { data: { tags: string[] } }) =>
        tag === undefined
          ? id.startsWith(folder) && id !== page
          : data.tags.some((t) => t === tag || t.startsWith(tag + "/")),
    }
  })
}

/** how finished a note says it is (C15) */
export const statuses = ["stub", "growing", "evergreen"]
const isStatus = (status: unknown): status is string => statuses.includes(status as string)

/** a note as the search index has it */
export interface IndexedNote {
  slug: string
  title: string
  tags: string[]
  /** the note's text, as HTML */
  content: string
  /** none for a note */
  kind?: "card"
  status?: string
}

export const searchNotes = (notes: readonly FeedNote[]): IndexedNote[] =>
  listed(notes).map((n) => ({
    slug: n.id,
    title: n.data.title,
    tags: n.data.tags,
    content: n.data.text,
    ...(isStatus(n.data.frontmatter.status) ? { status: n.data.frontmatter.status } : {}),
  }))
