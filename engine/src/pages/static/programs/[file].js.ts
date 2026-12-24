/** a module for program cards (`lib/programs.ts`) */
import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { live } from "../../../lib/live"

const files = () => [...live.programs.values()]

export async function getStaticPaths() {
  await getCollection("notes")
  return files().map(({ file }) => ({ params: { file } }))
}

export const GET: APIRoute = ({ params }) =>
  new Response(files().find(({ file }) => file === params.file)?.code ?? null, {
    headers: { "Content-Type": "text/javascript; charset=utf-8" },
  })
