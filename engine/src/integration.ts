import { readdir, readFile, rename, rm } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { AstroIntegration } from "astro"
import type { IndexedNote } from "./lib/feeds"
import { copyAttachments, writeSearchIndex, writeSiteFiles } from "./lib/files"
import { live } from "./lib/live"
import { indexStandIn } from "./lib/route"
import { previewHandler } from "./lib/preview"
import { siteFilesFromEnv, type SiteConfig } from "./lib/site"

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

/** writes what stands beside the pages (`src/lib/files.ts`); after `folderPages` */
export function siteFiles(site: SiteConfig): AstroIntegration {
  return {
    name: "icosahedrite:site-files",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const out = fileURLToPath(dir)
        const attachments = await copyAttachments(site, out, (m) => logger.warn(m))
        await writeSiteFiles(site, out)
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
      },
    },
  }
}

/** the dev server answers as the built site does (`src/lib/preview.ts`) */
export function livePreview(site: SiteConfig): AstroIntegration {
  return {
    name: "icosahedrite:live-preview",
    hooks: {
      // a changed configuration restarts the server
      "astro:config:setup": ({ addWatchFile }) => addWatchFile(siteFilesFromEnv().config),
      "astro:server:setup": ({ server }) => {
        server.watcher.add(siteFilesFromEnv().config)
        server.middlewares.use(previewHandler(site))
      },
    },
  }
}
