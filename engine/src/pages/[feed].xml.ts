/** `sitemap.xml`, and `index.xml` (RSS) unless the site has `rss: false` */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { rss, sitemap } from "../lib/feeds"
import { loadSite } from "../lib/site"

export function getStaticPaths() {
  const feeds = loadSite().rss ? ["sitemap", "index"] : ["sitemap"]
  return feeds.map((feed) => ({ params: { feed } }))
}

export const GET: APIRoute = async ({ params }) => {
  const notes = await getCollection("notes")
  const xml = (params.feed === "index" ? rss : sitemap)(notes, loadSite())
  return new Response(xml, { headers: { "Content-Type": "application/xml" } })
}
