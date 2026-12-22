/** the graph of the notes, which its script fetches when a reader opens it */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { graphData } from "../../lib/graph"
import { live } from "../../lib/live"

export const GET: APIRoute = async () =>
  Response.json(graphData(await getCollection("notes"), live.index))
