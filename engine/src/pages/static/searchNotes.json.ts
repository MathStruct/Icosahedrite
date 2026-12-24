/**
 * What the search index is made from (`src/lib/files.ts`). The build removes it once the index is
 * written (`src/integration.ts`); the dev server reads it when a search first asks for the index.
 */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { searchNotes } from "../../lib/feeds"
import { live } from "../../lib/live"
import { loadSite } from "../../lib/site"

export const GET: APIRoute = async () =>
  Response.json([...searchNotes(await getCollection("notes"), loadSite()), ...live.cardNotes])
