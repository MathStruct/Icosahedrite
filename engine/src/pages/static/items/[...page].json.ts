/** the items of a page (Q-SPEC-003 §4) */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { itemFile } from "../../../lib/items"
import { live } from "../../../lib/live"

export async function getStaticPaths() {
  await getCollection("notes")
  return live.learning.pages.map(({ page }) => ({ params: { page } }))
}

export const GET: APIRoute = ({ params }) => {
  const page = live.learning.pages.find((p) => p.page === params.page)
  if (!page) return new Response(null, { status: 404 })
  return new Response(itemFile(page), { headers: { "Content-Type": "application/json" } })
}
