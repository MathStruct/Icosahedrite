import path from "node:path"
import type { Loader } from "astro/loaders"
import { createPipeline, renderNote, toHtmlString, type RenderedNote } from "./lib/markdown"
import { splitBaseUrl, type SiteConfig } from "./lib/site"
import { datesOf, gitDates } from "./lib/transformers/dates"
import { mathEngines } from "./lib/transformers/math"
import { expandTransclusions } from "./lib/transformers/transclude"
import { readVault } from "./lib/vault"

/**
 * The notes of a vault, each rendered with the whole vault's slugs known. Two passes: every note
 * is rendered, then each page's embeds of other notes are expanded and its HTML written.
 */
export function vaultLoader(site: SiteConfig): Loader {
  return {
    name: "icosahedrite:vault",
    load: async ({ store, logger, generateDigest }) => {
      const vault = await readVault(site.vault, site.ignorePatterns)
      const { base } = splitBaseUrl(site.baseUrl)
      for (const { slug, files } of vault.collisions) {
        logger.warn(`${files.join(", ")} share the slug ${slug}; only ${files[0]} is built`)
      }
      const pipeline = createPipeline({
        index: vault.index,
        base,
        slugs: new Set(vault.slugs),
        math: mathEngines(site.math),
        tikzCache: site.tikzCache,
      })
      const git = site.dateSources.includes("git") ? gitDates(site.vault) : undefined
      if (site.dateSources.includes("git") && !git)
        logger.warn(`${site.vault} is not in a git repository`)

      const rendered = new Map<string, RenderedNote>()
      let failed = 0
      for (const note of vault.notes) {
        const r = await renderNote(pipeline, note)
        for (const m of r.messages) logger.warn(`${note.file}: ${m}`)
        if (r.messages.length) failed++
        rendered.set(note.slug, r)
      }

      store.clear()
      for (const note of vault.notes) {
        const r = rendered.get(note.slug)!
        let tree = r.tree
        if (r.features.includes("transclusion")) {
          tree = structuredClone(tree)
          expandTransclusions(
            tree,
            note.slug,
            (s) => rendered.get(s),
            (m) => logger.warn(m),
          )
        }
        const dates = datesOf(
          note.file,
          path.join(vault.dir, note.file),
          note.frontmatter,
          site.dateSources,
          git,
          (m) => logger.warn(m),
        )
        store.set({
          id: note.slug,
          data: {
            title: r.title,
            file: note.file,
            frontmatter: r.frontmatter,
            aliases: note.aliases,
            tags: r.tags,
            toc: r.toc,
            description: r.description,
            text: r.text,
            links: r.links,
            features: r.features,
            translation: r.translation,
            translations: r.translations,
            dates: {
              created: dates.created.toISOString(),
              modified: dates.modified.toISOString(),
              published: dates.published.toISOString(),
            },
          },
          rendered: { html: toHtmlString(tree) },
          digest: generateDigest(note.body),
        })
      }
      logger.info(`${vault.notes.length} notes from ${vault.dir}`)
      if (failed) logger.warn(`${failed} notes with math or diagrams that did not render`)
    },
  }
}
