/**
 * `sitemap.xml`, `index.xml` (RSS) unless the site has `rss: false`, and the feeds of the folders
 * and tags it names (`feeds`)
 */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { feedContent } from "../lib/feedContent"
import { absoluteUrl, extraFeeds, rss, sitemap } from "../lib/feeds"
import { buildListings } from "../lib/listing"
import { loadSite, splitBaseUrl } from "../lib/site"
import { stringsFor } from "../lib/strings"

export function getStaticPaths() {
  const { rss, feeds } = loadSite()
  return [
    "sitemap",
    ...(rss ? ["index"] : []),
    ...extraFeeds(feeds).map(({ file }) => file.slice(0, -4)),
  ].map((feed) => ({ params: { feed } }))
}

export const GET: APIRoute = async ({ params }) => {
  const notes = await getCollection("notes")
  const site = loadSite()
  const extra = extraFeeds(site.feeds).find(({ file }) => file === `${params.feed}.xml`)
  let xml: string
  if (extra) {
    const { folderPages, tagPages } = buildListings(notes, splitBaseUrl(site.baseUrl).base, site)
    const page = [...folderPages, ...tagPages].find(({ slug }) => slug === extra.page)
    if (!page) throw new Error(`the site's feed ${extra.name} has no notes`)
    const html = new Map(notes.map(({ id, rendered }) => [id, rendered?.html ?? ""]))
    const { diagram } = stringsFor(site.locale)
    xml = rss(notes.filter(extra.has), site, {
      ...{ title: page.title, page: extra.page },
      contentOf: ({ id }) => feedContent(html.get(id)!, absoluteUrl(id, site.baseUrl), diagram),
    })
  } else xml = (params.feed === "index" ? rss : sitemap)(notes, site)
  return new Response(xml, { headers: { "Content-Type": "application/xml" } })
}
