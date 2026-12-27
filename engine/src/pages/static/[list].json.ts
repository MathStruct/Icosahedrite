/**
 * `items.json` and `decks.json` (Q-SPEC-003 §3, §5), which a site without items does not have, and
 * with the option `panes` `statements.json`, the pages with theorems and the like
 */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { deckList, itemList } from "../../lib/items"
import { pageHref } from "../../lib/path"
import { live } from "../../lib/live"
import { loadSite, splitBaseUrl } from "../../lib/site"
import { stylesheets } from "../../styles"

export async function getStaticPaths() {
  // the loader has run
  await getCollection("notes")
  const { pages, decks } = live.learning
  return [
    ...(pages.length ? ["items"] : []),
    ...(decks.length ? ["decks"] : []),
    ...(loadSite().panes ? ["statements"] : []),
  ].map((list) => ({ params: { list } }))
}

export const GET: APIRoute = ({ params }) => {
  if (params.list === "decks") return Response.json(deckList(live.learning))
  const site = loadSite()
  const { origin, base } = splitBaseUrl(site.baseUrl)
  if (params.list === "statements")
    return Response.json(
      [...live.index.targets]
        .filter(([, { features }]) => features.includes("theorems"))
        .map(([slug]) => pageHref(slug, base)),
    )
  const styles = Object.fromEntries(
    Object.entries(stylesheets).map(([name, urls]) => [
      name,
      urls.map((url) => new URL(url, origin).href),
    ]),
  )
  return Response.json(itemList(live.learning, site, styles))
}
