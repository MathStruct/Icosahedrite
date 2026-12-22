import path from "node:path"
import type { Loader } from "astro/loaders"
import { brokenLinks, describeBroken, markBrokenLinks, publishedFiles } from "./lib/brokenLinks"
import { live, watchFolders } from "./lib/live"
import { createPipeline, renderNote, toHtmlString, type RenderedNote } from "./lib/markdown"
import { splitBaseUrl, type SiteConfig } from "./lib/site"
import type { Ambiguous } from "./lib/publishedUrls"
import { stringsFor } from "./lib/strings"
import { datesOf, gitDates } from "./lib/transformers/dates"
import { mathEngines } from "./lib/transformers/math"
import { expandTransclusions } from "./lib/transformers/transclude"
import { listFiles, readVault, type Note } from "./lib/vault"

/**
 * The notes of a vault, each rendered with the whole vault's slugs known. Two passes: every note
 * is rendered, then each page's embeds of other notes are expanded and its HTML written. The dev
 * server watches the vault: a changed note is rendered again, every note when a file has come or
 * gone, because links are resolved among all of them.
 */
export function vaultLoader(site: SiteConfig): Loader {
  return {
    name: "icosahedrite:vault",
    load: async ({ store, logger, generateDigest, watcher }) => {
      const { base } = splitBaseUrl(site.baseUrl)
      const git = site.dateSources.includes("git") ? gitDates(site.vault) : undefined
      if (site.dateSources.includes("git") && !git)
        logger.warn(`${site.vault} is not in a git repository`)

      let slugs = ""
      let pipeline: ReturnType<typeof createPipeline>
      let rendered = new Map<string, { source: string; note: RenderedNote }>()

      const update = async () => {
        const vault = await readVault(site.vault, site.ignorePatterns)
        const before = rendered
        const allSlugs = JSON.stringify(vault.slugs)
        const sameSlugs = allSlugs === slugs
        if (!sameSlugs) {
          for (const { slug, files } of vault.collisions) {
            logger.warn(`${files.join(", ")} share the slug ${slug}; only ${files[0]} is built`)
          }
          pipeline = createPipeline({
            index: vault.index,
            base,
            slugs: new Set(vault.slugs),
            math: mathEngines(site.math),
            tikzCache: site.tikzCache,
          })
        }

        const next: typeof rendered = new Map()
        let changed = 0
        let failed = 0
        for (const note of vault.notes) {
          const source = sourceOf(note)
          const old = before.get(note.slug)
          if (sameSlugs && old?.source === source) {
            next.set(note.slug, old)
            continue
          }
          const r = await renderNote(pipeline, note)
          for (const m of r.messages) logger.warn(`${note.file}: ${m}`)
          if (r.messages.length) failed++
          changed++
          next.set(note.slug, { source, note: r })
        }
        slugs = allSlugs
        rendered = next
        if (changed === 0 && next.size === before.size) return

        const check = {
          files: await publishedFiles(
            vault.notes.map(({ slug, file, aliases }) => {
              const { title, tags, translation } = rendered.get(slug)!.note
              return { id: slug, data: { title, file, tags, aliases, translation } }
            }),
            site,
            process.env.ICOSAHEDRITE_OUT,
          ),
          base,
          addedPaths: site.addedPaths,
        }
        const { notFoundText } = stringsFor(site.locale)
        const broken: string[] = []
        const ambiguous: Ambiguous[] = []

        store.clear()
        for (const note of vault.notes) {
          const r = rendered.get(note.slug)!.note
          const missing = brokenLinks(r.tree, check)
          if (missing.length) broken.push(describeBroken(note.file, missing, vault.index))
          for (const target of missing) {
            const slugs = vault.index.get(target) ?? []
            if (slugs.length > 1) ambiguous.push({ file: note.file, target, slugs })
          }
          // a note is embedded elsewhere as it was rendered, so its tree is kept
          const tree = structuredClone(r.tree)
          if (r.features.includes("transclusion")) {
            expandTransclusions(
              tree,
              note.slug,
              (s) => rendered.get(s)?.note,
              (m) => logger.warn(m),
            )
          }
          markBrokenLinks(tree, check, notFoundText)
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
        // a build lists them at its end (`integration.ts`); the dev server, those that are new
        if (watcher) {
          for (const line of broken)
            if (!live.brokenLinks.includes(line)) logger.warn(`links to nothing published: ${line}`)
        }
        live.brokenLinks = broken
        live.ambiguousLinks = ambiguous
        live.files = check.files
        live.pages = vault.notes.flatMap(({ slug, aliases }) => [slug, ...aliases])
        logger.info(
          before.size === 0
            ? `${vault.notes.length} notes from ${vault.dir}`
            : `${changed} of ${vault.notes.length} notes rendered again`,
        )
        if (failed) logger.warn(`${failed} notes with math or diagrams that did not render`)
      }

      await update()
      if (watcher)
        await watchFolders(site.vault, () => listFiles(site.vault, site.ignorePatterns), {
          changed: update,
          failed: (error) => logger.warn(`the vault was not read again: ${error}`),
        })
    },
  }
}

/** everything a note is rendered from */
const sourceOf = ({ file, frontmatter, aliases, body }: Note) =>
  JSON.stringify([file, frontmatter, aliases, body])
