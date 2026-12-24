/** the graph of the notes, which its script fetches when a reader opens it */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { graphData } from "../../lib/graph"
import { live } from "../../lib/live"
import { cardSlug } from "../../lib/cards"
import { loadSite } from "../../lib/site"

const cards = () =>
  live.cardNotes.map(({ slug, title, tags }) => ({
    ...{ id: cardSlug(slug.split("#")[1]), place: slug },
    data: { title, tags },
  }))

export const GET: APIRoute = async () =>
  Response.json(
    graphData([...(await getCollection("notes")), ...cards()], live.index, loadSite().locale),
  )
