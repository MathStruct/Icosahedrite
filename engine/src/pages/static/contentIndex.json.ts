import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { contentIndex } from "../../lib/feeds"
import { loadSite, splitBaseUrl } from "../../lib/site"

export const GET: APIRoute = async () => {
  const { base } = splitBaseUrl(loadSite().baseUrl)
  return Response.json(contentIndex(await getCollection("notes"), base))
}
