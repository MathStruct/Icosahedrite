import path from "node:path"
import type { Root as Hast } from "hast"
import type { Loader } from "astro/loaders"
import { ankiDeck } from "./lib/anki"
import { readBibliography } from "./lib/bibliography"
import { describeBroken } from "./lib/brokenLinks"
import { itemPage, readDecks, requirementsOf, resolveDecks, type ItemPage } from "./lib/items"
import { live, watchFolders } from "./lib/live"
import { createPipeline, renderNote, toHtmlString, type RenderedNote } from "./lib/markdown"
import { readPrograms } from "./lib/programs"
import { readingPaths } from "./lib/paths"
import { pictureOf } from "./lib/socialImage"
import { ownPageFiles } from "./lib/route"
import { fillTree, renderPage, type PageContext } from "./lib/pages"
import { engineRoot, splitBaseUrl, type SiteConfig } from "./lib/site"
import { buildSiteIndex } from "./lib/siteIndex"
import type { Ambiguous } from "./lib/publishedUrls"
import { stringsFor } from "./lib/strings"
import { datesOf, gitDates } from "./lib/transformers/dates"
import { mathCharacters as mathCharactersOf } from "./lib/mathFonts"
import { readMacros } from "./lib/transformers/macros"
import { mathEngines } from "./lib/transformers/math"
import type { ExampleContext } from "./lib/transformers/examples"
import { tikzFontsOf } from "./lib/transformers/tikz"
import { compareSlug, comparedPairs, halfOf } from "./lib/compare"
import { addCode, readCode, type CodeIndex } from "./lib/code"
import { cardBox, cardLists, railOf } from "./lib/cards"
import { readEdges, relationsOf } from "./lib/edges"
import { pageHref, rootRelative } from "./lib/path"
import { slugOfUrl } from "./lib/transformers/links"
import { listFiles, readVault, type Note } from "./lib/vault"

/**
 * The notes of a vault, in two passes (Q-SPEC-002): every note is rendered with the whole vault's
 * slugs known; then the index of the notes is made, and each page written with it. The dev
 * server watches the vault: a changed note is rendered again, every note when a file has come or
 * gone, because links are resolved among all of them.
 */
export function vaultLoader(site: SiteConfig): Loader {
  return {
    name: "icosahedrite:vault",
    load: async ({ store, logger, generateDigest, watcher }) => {
      const { base, origin } = splitBaseUrl(site.baseUrl)
      const git = site.dateSources.includes("git") ? gitDates(site.vault) : undefined
      if (site.dateSources.includes("git") && !git)
        logger.warn(`${site.vault} is not in a git repository`)

      // read once: the dev server follows the notes
      let code: CodeIndex | undefined
      let slugs = ""
      let macroText = ""
      let works = ""
      let deckFiles = ""
      // a changed module restarts the dev server
      const programs = (live.programs = await readPrograms(site.flashcards, (m) => logger.warn(m)))
      let pipeline: ReturnType<typeof createPipeline>
      let rendered = new Map<string, { source: string; note: RenderedNote }>()

      const update = async () => {
        const vault = await readVault(site.vault, site.ignorePatterns)
        if (site.code) {
          code ??= await readCode(site.code, path.join(engineRoot, "node_modules/.code"))
          live.sources = addCode(vault, code, site.locale, (m) => logger.warn(m), {
            sourcePages: true,
            ...site.code,
          })
        }
        const before = rendered
        const allSlugs = JSON.stringify(vault.slugs)
        const macros = await readMacros(site.vault, (m) => logger.warn(m))
        const allMacros = JSON.stringify(macros)
        const bibliography = await readBibliography(
          site.bibliography ??
            ["bib", "yaml"].map((type) => path.join(site.vault, `bibliography.${type}`)),
          (m) => logger.warn(m),
        )
        const allWorks = JSON.stringify([...bibliography])
        // every note is rendered with these
        const sameSlugs = allSlugs === slugs && allMacros === macroText && allWorks === works
        if (!sameSlugs) {
          for (const { slug, files } of vault.collisions) {
            logger.warn(`${files.join(", ")} share the slug ${slug}; only ${files[0]} is built`)
          }
          pipeline = createPipeline({
            index: vault.index,
            base,
            slugs: new Set(vault.slugs),
            locale: site.locale,
            math: mathEngines(site.math),
            macros,
            bibliography,
            programs,
            tikzCache: site.tikzCache,
            colors: site.colors,
            examples: site.examples && {
              cacheDir: site.exampleCache,
              languages: site.examples as ExampleContext["languages"],
            },
          })
        }

        const next: typeof rendered = new Map()
        let changed = 0
        let failed = 0
        for (const { file, problem } of vault.problems) logger.warn(`${file} ${problem}`)
        for (const note of [...vault.notes, ...vault.cards]) {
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
        macroText = allMacros
        works = allWorks
        rendered = next
        const decks = await readDecks(site.vault, await listFiles(site.vault, site.ignorePatterns))
        const sameDecks = deckFiles === JSON.stringify([...decks])
        deckFiles = JSON.stringify([...decks])
        if (changed === 0 && next.size === before.size && sameDecks) return

        const notes = new Map(Array.from(rendered, ([slug, { note }]) => [slug, note]))
        const aliased = new Map(
          vault.notes.flatMap(({ slug, aliases }) => aliases.map((alias) => [alias, slug])),
        )
        for (const { slug, aliases } of vault.cards)
          for (const alias of aliases) aliased.set(alias, slug)
        const noteOf = (slug: string) => (notes.has(slug) ? slug : aliased.get(slug))
        const edges = new Map(
          [...vault.notes, ...vault.cards].map((note) => {
            const slugOf = (name: string) =>
              noteOf(slugOfUrl(rootRelative(note.slug, name, vault.index, base), base))
            const warn = (m: string) => logger.warn(`${note.file}: ${m}`)
            return [note.slug, readEdges(note.frontmatter, slugOf, warn)] as const
          }),
        )
        const pairs = comparedPairs(
          vault.notes,
          edges,
          (name, from) => noteOf(slugOfUrl(rootRelative(from, name, vault.index, base), base)),
          (slug, m) => logger.warn(`${slug}: ${m}`),
        )
        const paths = new Map(
          vault.notes.map((note) => [
            note.slug,
            readingPaths(note, {
              index: vault.index,
              base,
              noteOf,
              warn: (m) => logger.warn(`${note.file}: ${m}`),
            }),
          ]),
        )
        const index = await buildSiteIndex(
          vault.notes.map(({ slug, file, aliases }) => {
            const { tree: _, ...note } = notes.get(slug)!
            const parts = paths.get(slug)!.flatMap(({ parts }) => parts)
            const links = [...note.links, ...parts.map((part) => pageHref(part, base))]
            return { ...note, links, slug, file, aliases }
          }),
          site,
          base,
          process.env.ICOSAHEDRITE_OUT,
          vault.cards.map(({ slug, file, aliases }) => {
            const { tree: _, ...card } = notes.get(slug)!
            return { ...card, slug, file, aliases }
          }),
          edges,
          [
            ...pairs.map(compareSlug),
            ...ownPageFiles(site.pages).keys(),
            ...live.sources.map(({ slug }) => slug),
          ].filter((slug) => !slug.includes("[")),
        )
        const context: PageContext = {
          index,
          notes,
          base,
          addedPaths: site.addedPaths,
          locale: site.locale,
          notFoundText: stringsFor(site.locale).notFoundText,
          warn: (m) => logger.warn(m),
        }
        // the shell reads it as soon as a page is asked for
        live.index = index
        const broken: string[] = []
        const missing: string[] = []
        const ambiguous: Ambiguous[] = []
        const itemPages: ItemPage[] = []

        const tikzFonts = new Set<string>()
        const mathCharacters = new Set<string>()

        store.clear()
        live.pictures = new Map()
        for (const note of vault.notes) {
          const r = notes.get(note.slug)!
          const page = renderPage(note.slug, context)
          if (page.broken.length) broken.push(describeBroken(note.file, page.broken, vault.index))
          if (page.missing.length) missing.push(`${note.file}: ${page.missing.join(", ")}`)
          for (const target of page.broken) {
            const slugs = vault.index.get(target) ?? []
            if (slugs.length > 1) ambiguous.push({ file: note.file, target, slugs })
          }
          // what is not there is reported for the page
          const items = itemPage(note.slug, { ...context, warn: () => {} }, { origin })
          if (items) itemPages.push(items)
          if (r.items?.problems.length)
            logger.warn(`${note.file}: cannot be items: ${r.items.problems.join(", ")}`)
          const dates = datesOf(
            note.file,
            path.join(vault.dir, note.file),
            note.frontmatter,
            site.dateSources,
            git,
            (m) => logger.warn(m),
          )
          const html = toHtmlString(page.tree)
          mathCharactersOf(page.tree, mathCharacters)
          if (page.features.includes("tikz"))
            for (const font of tikzFontsOf(html)) tikzFonts.add(font)
          const { layout } = r.frontmatter
          const rail =
            layout === "split" || (site.split && layout !== "plain")
              ? railOf(note.slug, context)
              : undefined
          const railFeatures = rail ? [...fillTree(rail, note.slug, context), "cards" as const] : []
          if (rail) {
            mathCharactersOf(rail, mathCharacters)
            for (const { slug } of relationsOf(note.slug, index, base, site.locale).flatMap(
              ({ items }) => items,
            ))
              if (index.cards.has(slug)) railFeatures.push(...notes.get(slug)!.features)
          }
          const railHtml = rail && toHtmlString(rail)
          if (railHtml) for (const font of tikzFontsOf(railHtml)) tikzFonts.add(font)
          if (site.socialImages)
            live.pictures.set(note.slug, { title: r.title, picture: pictureOf(page.tree) })
          store.set({
            id: note.slug,
            data: {
              title: r.title,
              file: note.file,
              frontmatter: r.frontmatter,
              aliases: note.aliases,
              tags: r.tags,
              toc: r.toc,
              description: page.description,
              text: page.text,
              features: [...new Set([...page.features, ...railFeatures])],
              rail: railHtml,
              paths: paths.get(note.slug)!,
              translation: r.translation,
              translations: r.translations,
              dates: {
                created: dates.created.toISOString(),
                modified: dates.modified.toISOString(),
                published: dates.published.toISOString(),
              },
            },
            rendered: { html },
            digest: generateDigest(note.body),
          })
        }
        // cards have no page of their own: their lists are written here
        const fontsOf = (features: readonly string[], tree: Hast, html: string) => {
          mathCharactersOf(tree, mathCharacters)
          if (features.includes("tikz")) for (const font of tikzFontsOf(html)) tikzFonts.add(font)
        }
        live.comparisons = pairs.map((pair) => {
          const halves = pair.map((slug) => {
            const { tree, features } = renderPage(slug, context)
            const href = pageHref(slug, base)
            const { title } = notes.get(slug)!
            return { slug, title, href, html: toHtmlString(halfOf(tree, href)), features }
          })
          return {
            slug: compareSlug(pair),
            title: halves.map(({ title }) => title).join(" · "),
            halves: halves.map(({ features: _, ...half }) => half),
            features: [...new Set(halves.flatMap(({ features }) => features))],
          }
        })
        const boxes = new Map<string, { html: string; features: string[] }>()
        live.cardNotes = []
        for (const { slug, file } of vault.cards) {
          const page = renderPage(slug, context)
          if (page.broken.length) broken.push(describeBroken(file, page.broken, vault.index))
          if (page.missing.length) missing.push(`${file}: ${page.missing.join(", ")}`)
          const box = cardBox(slug, context)!
          box.properties.id = slug.slice("cards/".length)
          const tree: Hast = { type: "root", children: [box] }
          const features = [
            ...new Set([...page.features, ...fillTree(tree, slug, context), "cards"]),
          ]
          const html = toHtmlString(tree)
          fontsOf(features, tree, html)
          boxes.set(slug, { html, features })
          const { title, tags } = notes.get(slug)!
          live.cardNotes.push({
            slug: index.cards.get(slug)!,
            title,
            tags,
            content: page.text,
            kind: "card",
          })
        }
        const words = stringsFor(site.locale)
        const lists = cardLists(
          vault.cards.map(({ slug }) => {
            const { title, tags } = notes.get(slug)!
            return { slug, title, frontmatter: { title, tags } }
          }),
        )
        live.cardPages = lists.map(({ slug, tag, cards }) => ({
          slug,
          title: tag === undefined ? words.cards : words.cardsWith(tag),
          tags: tag === undefined ? lists.flatMap(({ tag }) => tag ?? []) : [],
          html: cards.map((card) => boxes.get(card)!.html).join("\n"),
          features: [...new Set(cards.flatMap((card) => boxes.get(card)!.features))],
        }))
        for (const { slug } of lists)
          if (notes.has(slug)) logger.warn(`${slug} is a note and a list of cards`)
        itemPages.sort((a, b) => (a.page < b.page ? -1 : 1))
        const withItems = new Set(itemPages.map(({ page }) => page))
        const place = { siteUrl: site.siteUrl, index: vault.index, redirects: index.redirects }
        const resolved = resolveDecks(decks, itemPages, place, (m) => logger.warn(m))
        const anki = new Map<string, string>()
        for (const deck of resolved) {
          const name = deck.id.split("/").at(-1)!
          const { file, elsewhere } = await ankiDeck(
            deck,
            { ...context, warn: () => {} },
            { siteUrl: site.siteUrl, origin },
          )
          if (elsewhere)
            logger.info(
              `decks/${name}: ${elsewhere} items, of other sites or programs, are not in Anki's file`,
            )
          anki.set(name, file)
        }
        live.learning = {
          anki,
          pages: itemPages,
          decks: resolved,
          requires: requirementsOf([...withItems], index),
          moved: Object.fromEntries(
            [...index.redirects].filter(([, to]) => withItems.has(to)).sort(),
          ),
        }
        if (itemPages.length)
          logger.info(
            `${itemPages.reduce((n, { items }) => n + items.length, 0)} items on ` +
              `${itemPages.length} pages, ${live.learning.decks.length} decks`,
          )
        // a build lists them at its end (`integration.ts`); the dev server, those that are new
        if (watcher) {
          for (const line of broken)
            if (!live.brokenLinks.includes(line)) logger.warn(`links to nothing published: ${line}`)
          for (const line of missing)
            if (!live.missingAnchors.includes(line))
              logger.warn(`links to places that are not on their page: ${line}`)
        }
        live.tikzFonts = tikzFonts
        live.mathCharacters = mathCharacters
        live.brokenLinks = broken
        live.missingAnchors = missing
        live.translations = new Set(
          vault.notes.map(({ slug }) => slug).filter((slug) => notes.get(slug)!.translation),
        )
        live.ambiguousLinks = ambiguous
        live.pages = vault.notes.flatMap(({ slug, aliases }) => [slug, ...aliases])
        logger.info(
          before.size === 0
            ? `${vault.notes.length} notes from ${vault.dir}`
            : `${changed} of ${vault.notes.length} notes rendered again`,
        )
        if (failed)
          logger.warn(
            `${failed} notes with warnings: math or diagrams that did not render, or ids used twice`,
          )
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
