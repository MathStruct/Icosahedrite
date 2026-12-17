import type { Loader } from "astro/loaders"
import { renderMarkdown } from "./lib/markdown"
import { splitBaseUrl, type SiteConfig } from "./lib/site"
import { readVault } from "./lib/vault"

/** the notes of a vault, each rendered with the whole vault's slugs known */
export function vaultLoader(site: SiteConfig): Loader {
  return {
    name: "icosahedrite:vault",
    load: async ({ store, logger, generateDigest }) => {
      const vault = await readVault(site.vault, site.ignorePatterns)
      const { base } = splitBaseUrl(site.baseUrl)
      for (const { slug, files } of vault.collisions) {
        logger.warn(`${files.join(", ")} share the slug ${slug}; only ${files[0]} is built`)
      }
      store.clear()
      for (const note of vault.notes) {
        const rendered = await renderMarkdown(note.slug, note.body, { index: vault.index, base })
        store.set({
          id: note.slug,
          data: {
            title: note.title,
            file: note.file,
            frontmatter: note.frontmatter,
            links: rendered.links,
          },
          rendered: { html: rendered.html },
          digest: generateDigest(note.body),
        })
      }
      logger.info(`${vault.notes.length} notes from ${vault.dir}`)
    },
  }
}
