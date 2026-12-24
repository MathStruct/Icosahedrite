/** a deck for Anki (`lib/anki.ts`) */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { live } from "../../../lib/live"

export async function getStaticPaths() {
  await getCollection("notes")
  return Array.from(live.learning.anki, ([deck]) => ({ params: { deck } }))
}

export const GET: APIRoute = ({ params }) =>
  new Response(live.learning.anki.get(params.deck!) ?? null, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
