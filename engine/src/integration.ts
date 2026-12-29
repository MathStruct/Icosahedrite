import { appendFile, readdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { AstroIntegration } from "astro"
import type { IndexedNote } from "./lib/feeds"
import { copyAttachments, writeSearchIndex, writeSiteFiles } from "./lib/files"
import { healthOf, healthReport } from "./lib/health"
import { writeSocialImages } from "./lib/socialImage"
import { live } from "./lib/live"
import {
  describeLost,
  gateOf,
  lostSince,
  previousUrls,
  urlList,
  urlsOf,
  type Previous,
} from "./lib/publishedUrls"
import { programFiles } from "./lib/programs"
import { indexStandIn, ownPageFiles, routeOf } from "./lib/route"
import { previewHandler } from "./lib/preview"
import { engineRoot, siteFilesFromEnv, type SiteConfig } from "./lib/site"

async function* walk(dir: string): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(full)
    else yield full
  }
}

/** renames each folder's page from `a/_index.html` to `a/index.html` (`src/lib/route.ts`) */
export function folderPages(): AstroIntegration {
  return {
    name: "icosahedrite:folder-pages",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        let renamed = 0
        for await (const file of walk(fileURLToPath(dir))) {
          if (path.basename(file) !== `${indexStandIn}.html`) continue
          await rename(file, path.join(path.dirname(file), "index.html"))
          renamed++
        }
        logger.info(`${renamed} folder pages renamed to index.html`)
      },
    },
  }
}

/** the site's own pages (`pages`), built with the engine's Astro and served as its pages are */
export function ownPages(site: SiteConfig): AstroIntegration {
  return {
    name: "icosahedrite:own-pages",
    hooks: {
      "astro:config:setup": async ({ injectRoute, updateConfig, logger }) => {
        if (!site.pages) return
        const pages = ownPageFiles(site.pages)
        for (const [slug, file] of pages)
          injectRoute({ pattern: `/${routeOf(slug) ?? ""}`, entrypoint: file, prerender: true })
        updateConfig({
          vite: { server: { fs: { allow: [engineRoot, site.pages, site.vault] } } },
        })
        logger.info(`${pages.size} pages of the site's own`)
      },
    },
  }
}

/** writes what stands beside the pages (`src/lib/files.ts`); after `folderPages` */
export function siteFiles(site: SiteConfig): AstroIntegration {
  return {
    name: "icosahedrite:site-files",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const out = fileURLToPath(dir)
        const attachments = await copyAttachments(site, out, (m) => logger.warn(m))
        await writeSiteFiles(site, out)
        if (live.pictures.size) {
          const bytes = await writeSocialImages(live.pictures, site, out)
          logger.info(
            `${live.pictures.size} pictures for shared links, ${Math.round(bytes / 1024)} KB`,
          )
        }
        // written by `src/pages/static/searchNotes.json.ts` for the index alone
        const source = path.join(out, "static/searchNotes.json")
        const notes = JSON.parse(await readFile(source, "utf8")) as IndexedNote[]
        await rm(source)
        const bytes = await writeSearchIndex(notes, site.locale, out)
        logger.info(
          `${attachments} attachments; ${notes.length} notes in the search index, ` +
            `${Math.round(bytes / 1024)} KB`,
        )
        if (live.brokenLinks.length)
          logger.warn(
            `links to nothing published, in ${live.brokenLinks.length} notes:\n` +
              live.brokenLinks.map((line) => `   ${line}`).join("\n"),
          )
        if (live.missingAnchors.length)
          logger.warn(
            `links to places that are not on their page, in ${live.missingAnchors.length} notes:\n` +
              live.missingAnchors.map((line) => `   ${line}`).join("\n"),
          )
        const health = healthOf(
          live.index,
          live.brokenLinks,
          live.missingAnchors,
          (slug) =>
            live.translations.has(slug) || (site.code !== undefined && slug.startsWith("code/")),
        )
        logger.info(
          `of ${health.notes} notes, ${health.orphans.length} have no link to them and ` +
            `${health.deadEnds.length} none to another`,
        )
        const summary = process.env.GITHUB_STEP_SUMMARY
        if (summary) await appendFile(summary, healthReport(health, site.pageTitle) + "\n")
      },
    },
  }
}

/**
 * Writes the list of the site's URLs, and compares it with the live site's (`src/lib/publishedUrls.ts`);
 * last, since it may fail the build.
 */
export function publishedUrls(site: SiteConfig): AstroIntegration {
  return {
    name: "icosahedrite:published-urls",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const out = fileURLToPath(dir)
        await writeFile(path.join(out, urlList), JSON.stringify(urlsOf(live.index.files)))
        const gate = gateOf()
        if (gate === "off") return
        let previous: Previous | undefined
        try {
          previous = await previousUrls(site.baseUrl)
        } catch (error) {
          // a site that cannot be reached must not keep the next version from being deployed
          logger.warn(`the URLs were not compared with ${site.baseUrl}: ${error}`)
          return
        }
        if (!previous) {
          logger.info(`nothing is published at ${site.baseUrl} yet`)
          return
        }
        const lost = lostSince(previous, live.index.files, live.ambiguousLinks, site)
        if (lost.tags.length) logger.info(`tag pages that are gone: ${lost.tags.join(", ")}`)
        if (lost.symbols.length)
          logger.info(`pages of symbols and source files that are gone: ${lost.symbols.join(", ")}`)
        const problem = describeLost(lost)
        if (!problem) {
          logger.info(
            `none of the ${previous.files.length} URLs published at ${site.baseUrl} is lost` +
              (previous.complete ? "" : " (of notes: it has no list of the others yet)"),
          )
        } else if (gate === "fail") throw new Error(problem)
        else logger.warn(problem)
      },
    },
  }
}

/** the dev server answers as the built site does (`src/lib/preview.ts`) */
export function livePreview(site: SiteConfig): AstroIntegration {
  return {
    name: "icosahedrite:live-preview",
    hooks: {
      // a changed configuration, or a module for program cards, restarts the server
      "astro:config:setup": async ({ addWatchFile }) => {
        addWatchFile(siteFilesFromEnv().config)
        for (const file of site.extends)
          addWatchFile(path.resolve(path.dirname(siteFilesFromEnv().config), file))
        for (const file of await programFiles(site.flashcards))
          addWatchFile(path.join(site.flashcards, file))
      },
      "astro:server:setup": ({ server }) => {
        server.watcher.add(siteFilesFromEnv().config)
        server.middlewares.use(previewHandler(site))
      },
    },
  }
}
