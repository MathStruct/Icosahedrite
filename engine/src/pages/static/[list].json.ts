/** `items.json` and `decks.json` (Q-SPEC-003 §3, §5); a site without items has neither */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { deckList, itemList } from "../../lib/items"
import { live } from "../../lib/live"
import { loadSite, splitBaseUrl } from "../../lib/site"
import { stylesheets } from "../../styles"

export async function getStaticPaths() {
  // the loader has run
  await getCollection("notes")
  const { pages, decks } = live.learning
  return [...(pages.length ? ["items"] : []), ...(decks.length ? ["decks"] : [])].map((list) => ({
    params: { list },
  }))
}

export const GET: APIRoute = ({ params }) => {
  if (params.list === "decks") return Response.json(deckList(live.learning))
  const site = loadSite()
  const { origin } = splitBaseUrl(site.baseUrl)
  const styles = Object.fromEntries(
    Object.entries(stylesheets).map(([name, urls]) => [
      name,
      urls.map((url) => new URL(url, origin).href),
    ]),
  )
  return Response.json(itemList(live.learning, site, styles))
}
