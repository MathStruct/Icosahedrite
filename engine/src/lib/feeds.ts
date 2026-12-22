/**
 * The files about a site's notes for machines (Q-SPEC-001 §5), computed from the notes' data:
 * `sitemap.xml`, `index.xml` (RSS) and `static/contentIndex.json`, as Quartz's `ContentIndex`
 * writes them (`quartz/plugins/emitters/contentIndex.tsx`). Translations are in none of them.
 */
import { escapeHTML } from "./escape"
import { pageHref, simplifySlug } from "./path"
import { splitBaseUrl, type SiteConfig } from "./site"
import { slugOfUrl } from "./transformers/links"

/** what this module reads of a note (an entry of the `notes` collection) */
export interface FeedNote {
  id: string
  data: {
    title: string
    file: string
    frontmatter: Record<string, unknown>
    tags: string[]
    /** root-relative URLs of the note's internal links and media */
    links: string[]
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
export function rss(notes: readonly FeedNote[], site: FeedSite): string {
  const date = (n: FeedNote) => n.data.dates[site.defaultDateType]
  const items = listed(notes)
    .sort((a, b) => (date(a) === date(b) ? 0 : date(a) < date(b) ? 1 : -1))
    .slice(0, rssLimit)
    .map((n) => {
      const url = escapeHTML(absoluteUrl(n.id, site.baseUrl))
      const own = n.data.frontmatter.description
      const isText = typeof own === "string" && own !== ""
      // readers take the description for HTML
      const html = (isText ? escapeHTML(n.data.description) : n.data.description).trim()
      return `<item>
<title>${escapeHTML(n.data.title)}</title>
<link>${url}</link>
<guid>${url}</guid>
<description>${escapeHTML(html)}</description>
<pubDate>${new Date(date(n)).toUTCString()}</pubDate>
</item>
`
    })
  const title = escapeHTML(site.pageTitle)
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>${title}</title>
<link>${escapeHTML(absoluteUrl("index", site.baseUrl))}</link>
<description>Last ${rssLimit} notes on ${title}</description>
<generator>icosahedrite</generator>
${items.join("")}</channel>
</rss>
`
}

/** one note in `static/contentIndex.json` */
export interface IndexedNote {
  slug: string
  filePath: string
  title: string
  /** the notes it links to, as simple slugs */
  links: string[]
  tags: string[]
  /** the note's text, as HTML */
  content: string
}

/**
 * Every note's title, tags, links and text by slug. The search index is made from it
 * (`src/integration.ts`), and it stays published in Quartz's format while a site still runs on
 * Quartz: their search fetches it from every other site.
 */
export function contentIndex(
  notes: readonly FeedNote[],
  base: string,
): Record<string, IndexedNote> {
  const slugs = new Set(notes.map((n) => n.id))
  return Object.fromEntries(
    listed(notes).map((n) => [
      n.id,
      {
        slug: n.id,
        filePath: n.data.file,
        title: n.data.title,
        links: n.data.links
          .map((url) => slugOfUrl(url, base))
          .filter((slug) => slugs.has(slug))
          .map(simplifySlug),
        tags: n.data.tags,
        content: n.data.text,
      },
    ]),
  )
}
