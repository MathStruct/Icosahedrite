/** the graph of the notes, which its script fetches when a reader opens it */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { graphData } from "../../lib/graph"
import { loadSite, splitBaseUrl } from "../../lib/site"

export const GET: APIRoute = async () => {
  const { base } = splitBaseUrl(loadSite().baseUrl)
  return Response.json(graphData(await getCollection("notes"), base))
}
