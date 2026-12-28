/**
 * What the dev server's two halves share: the loader, which Vite bundles with the pages, and the
 * request handler of `preview.ts`, which runs beside them; in a build, the loader, the pages and
 * what runs after them (`../integration.ts`). Each has its own copy of this module,
 * so the state is kept on `globalThis`.
 */
import { watch, type FSWatcher } from "node:fs"
import path from "node:path"
import type { Ambiguous } from "./publishedUrls"
import type { IndexedNote } from "./feeds"
import type { SocialImage } from "./socialImage"
import type { Learning } from "./items"
import type { Programs } from "./programs"
import type { SiteIndex } from "./siteIndex"
import type { SourcePage } from "./sourcePages"

/** a page with cards */
export interface CardPage {
  slug: string
  title: string
  /** the pages of tags, on the page of all cards */
  tags: string[]
  html: string
  features: string[]
}

export interface Comparison {
  slug: string
  title: string
  halves: { slug: string; title: string; href: string; html: string }[]
  features: string[]
}

interface Live {
  /** the slugs of the notes and of their aliases */
  pages: string[]
  /** the lists of cards, as HTML */
  cardPages: CardPage[]
  /** pairs of pages side by side (`compare.ts`) */
  comparisons: Comparison[]
  /** the source files that have a page (`sourcePages.ts`) */
  sources: SourcePage[]
  /** the cards for the search */
  cardNotes: IndexedNote[]
  /** the slugs of the translations */
  translations: Set<string>
  /** the notes with links to nothing published, a line each */
  brokenLinks: string[]
  /** those of them by a name that several files have */
  ambiguousLinks: Ambiguous[]
  /** the notes with links to places that their page does not have, a line each */
  missingAnchors: string[]
  /** what pass 1 knows of the notes (`siteIndex.ts`) */
  index: SiteIndex
  /** the items and decks (`items.ts`) */
  learning: Learning
  /** the modules for program cards */
  programs: Programs
  /** the fonts of the TikZ diagrams */
  tikzFonts: Set<string>
  /** the characters in formulas by KaTeX */
  mathCharacters: Set<string>
  /** what the pictures of the pages show, by slug (`socialImage.ts`) */
  pictures: Map<string, Omit<SocialImage, "site">>
  /** counts the changes in the vault, those of attachments too */
  version: number
  watchers: Map<string, FSWatcher>
}

export const live: Live = ((globalThis as Record<symbol, unknown>)[
  Symbol.for("icosahedrite.live")
] ??= {
  pages: [],
  translations: new Set(),
  cardPages: [],
  cardNotes: [],
  comparisons: [],
  sources: [],
  brokenLinks: [],
  missingAnchors: [],
  ambiguousLinks: [],
  index: {
    redirects: new Map(),
    links: new Map(),
    backlinks: new Map(),
    targets: new Map(),
    citedBy: new Map(),
    edges: new Map(),
    cards: new Map(),
    files: new Set(),
  },
  learning: { pages: [], decks: [], moved: {}, requires: {}, anki: new Map() },
  programs: new Map(),
  tikzFonts: new Set(),
  mathCharacters: new Set(),
  pictures: new Map(),
  version: 0,
  watchers: new Map(),
}) as Live

/** the folders that hold `files`, and those above them down from the root, `""` */
export function foldersOf(files: readonly string[]): Set<string> {
  const folders = new Set([""])
  for (const file of files) {
    let dir = path.posix.dirname(file)
    while (dir !== "." && !folders.has(dir)) {
      folders.add(dir)
      dir = path.posix.dirname(dir)
    }
  }
  return folders
}

/**
 * Calls `changed` after a change in the vault, never twice at once. Only the folders of the
 * vault's files are watched: a vault may be a whole repository, with build output and
 * dependencies the site ignores.
 */
export async function watchFolders(
  root: string,
  list: () => Promise<string[]>,
  { changed, failed }: { changed: () => Promise<void>; failed: (error: unknown) => void },
): Promise<void> {
  const { watchers } = live
  for (const watcher of watchers.values()) watcher.close()
  watchers.clear()

  let timer: NodeJS.Timeout | undefined
  let running = false
  let again = false

  const run = async () => {
    if (running) {
      again = true
      return
    }
    running = true
    try {
      live.version++
      await changed()
      await follow()
    } catch (error) {
      failed(error)
    }
    running = false
    if (again) {
      again = false
      await run()
    }
  }
  // an editor writes a file in several steps
  const soon = () => {
    clearTimeout(timer)
    timer = setTimeout(run, 80)
  }
  const follow = async () => {
    const folders = foldersOf(await list())
    for (const [folder, watcher] of watchers) {
      if (folders.has(folder)) continue
      watcher.close()
      watchers.delete(folder)
    }
    for (const folder of folders) {
      if (watchers.has(folder)) continue
      const watcher = watch(path.join(root, folder), soon)
      // a folder that is deleted; its parent reports the change
      watcher.on("error", () => {
        watcher.close()
        watchers.delete(folder)
      })
      watchers.set(folder, watcher)
    }
  }
  await follow()
}
