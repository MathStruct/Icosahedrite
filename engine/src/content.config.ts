import { defineCollection } from "astro:content"
import { loadSite } from "./lib/site"
import { vaultLoader } from "./loader"

export const collections = {
  notes: defineCollection({ loader: vaultLoader(loadSite()) }),
}
