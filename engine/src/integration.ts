import { readdir, rename } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { AstroIntegration } from "astro"
import { indexStandIn } from "./lib/route"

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
