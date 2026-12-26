/**
 * What is written beside the pages once they are built (Q-SPEC-001 §5): the vault's attachments,
 * `static/`, `favicon.ico`, `CNAME` and the search index.
 */
import { existsSync } from "node:fs"
import { copyFile, cp, mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { globby } from "globby"
import * as pagefind from "pagefind"
import sharp from "sharp"
import { unescapeHTML } from "./escape"
import type { IndexedNote } from "./feeds"
import { pageHref, slugifyFilePath } from "./path"
import { engineRoot, ignoredEverywhere, type SiteConfig } from "./site"

/** the engine's own `static/`; a site's files are put over it */
export const engineStatic = path.join(engineRoot, "static")

/**
 * Every file of the vault but notes, by the slug it is published at, as Quartz's `Assets`:
 * `a b.png` at `a-b.png`, files without an extension too.
 */
export async function attachments(
  site: Pick<SiteConfig, "vault" | "ignorePatterns">,
  ignore: string[] = [],
): Promise<{ slug: string; file: string }[]> {
  const files = await globby("**", {
    cwd: site.vault,
    // decks are published as `static/decks.json`
    ignore: [
      "**/*.{md,card}",
      "decks/*.{yaml,yml}",
      ...ignoredEverywhere,
      ...site.ignorePatterns,
      ...ignore,
    ],
    gitignore: true,
  })
  return files
    .sort()
    .map((file) => ({ slug: slugifyFilePath(file), file: path.join(site.vault, file) }))
}

/**
 * Copies the vault's attachments to their slugs. A file that would replace one the build has
 * written is left out and reported.
 */
export async function copyAttachments(
  site: Pick<SiteConfig, "vault" | "ignorePatterns">,
  out: string,
  warn: (message: string) => void,
): Promise<number> {
  const inVault = path.relative(site.vault, out).split(path.sep).join("/")
  // the output of an earlier build, if it is written into the vault
  const written = inVault && !inVault.startsWith("..") && !path.isAbsolute(inVault)
  let copied = 0
  for (const { slug, file } of await attachments(site, written ? [inVault] : [])) {
    const target = path.join(out, slug)
    if (existsSync(target)) {
      const name = path.relative(site.vault, file)
      warn(`${name} is not published: the site has another file at ${slug}`)
      continue
    }
    await mkdir(path.dirname(target), { recursive: true })
    await copyFile(file, target)
    copied++
  }
  return copied
}

/** `favicon.ico`, from the site's icon */
export const favicon = (icon: string): Promise<Buffer> =>
  sharp(icon).resize(48, 48).png().toBuffer()

/**
 * `static/` (the engine's files, the site's over them), `favicon.ico`, `CNAME`, and `.nojekyll`:
 * GitHub Pages runs a site published from a branch through Jekyll without it, which leaves out
 * every file whose name starts with `_`, such as the pages of internal functions
 */
export async function writeSiteFiles(
  site: Pick<SiteConfig, "baseUrl" | "static" | "cname">,
  out: string,
): Promise<void> {
  const target = path.join(out, "static")
  await cp(engineStatic, target, { recursive: true })
  for (const own of site.static) if (existsSync(own)) await cp(own, target, { recursive: true })
  await writeFile(path.join(out, "favicon.ico"), await favicon(path.join(target, "icon.png")))
  await writeFile(path.join(out, ".nojekyll"), "")
  if (site.cname) await writeFile(path.join(out, "CNAME"), new URL(`https://${site.baseUrl}`).host)
}

/** Pagefind's ready-made search pages; the engine has its own (A8) */
const unusedByEngine = /^pagefind-(ui|modular-ui|component-ui|highlight)\./

/**
 * The files of the search index, `pagefind/`: split into chunks, of which a search loads those it needs. Made
 * from the notes' text, not from their pages, whose formulas and diagrams are glyphs without
 * order; so `\otimes` is found as written. URLs are without the site's base path, which
 * `pagefind.js` takes from its own address, also for an index merged from another site.
 */
export async function searchIndex(
  notes: IndexedNote[],
  locale: string,
): Promise<{ path: string; content: Uint8Array }[]> {
  const fail = (errors: string[]) => {
    if (errors.length) throw new Error(`search index: ${errors.join("; ")}`)
  }
  const language = locale.split("-")[0]
  try {
    const { index, errors } = await pagefind.createIndex({ forceLanguage: language })
    fail(errors)
    for (const note of notes) {
      const added = await index!.addCustomRecord({
        url: pageHref(note.slug, ""),
        // Pagefind drops a record without text; a note without any is found by its title
        content: unescapeHTML(note.content).trim() || note.title,
        language,
        meta: { title: note.title },
        filters: {
          ...(note.tags.length ? { tag: note.tags } : {}),
          ...(note.kind ? { kind: [note.kind] } : {}),
          ...(note.status ? { status: [note.status] } : {}),
        },
      })
      fail(added.errors)
    }
    const { files, errors: failed } = await index!.getFiles()
    fail(failed)
    return files.filter((file) => !unusedByEngine.test(file.path))
  } finally {
    await pagefind.close()
  }
}

/** writes the search index; the bytes written */
export async function writeSearchIndex(
  notes: IndexedNote[],
  locale: string,
  out: string,
): Promise<number> {
  let bytes = 0
  for (const { path: name, content } of await searchIndex(notes, locale)) {
    const target = path.join(out, "pagefind", name)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, content)
    bytes += content.length
  }
  return bytes
}
