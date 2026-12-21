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
const engineStatic = path.join(engineRoot, "static")

/**
 * Copies every file of the vault but notes to its slug, as Quartz's `Assets`: `a b.png` to
 * `a-b.png`, files without an extension too. A file that would replace one the build has written
 * is left out and reported.
 */
export async function copyAttachments(
  site: Pick<SiteConfig, "vault" | "ignorePatterns">,
  out: string,
  warn: (message: string) => void,
): Promise<number> {
  const inVault = path.relative(site.vault, out).split(path.sep).join("/")
  const files = await globby("**", {
    cwd: site.vault,
    ignore: [
      "**/*.md",
      ...ignoredEverywhere,
      ...site.ignorePatterns,
      // the output of an earlier build, if it is written into the vault
      ...(inVault && !inVault.startsWith("..") && !path.isAbsolute(inVault) ? [inVault] : []),
    ],
    gitignore: true,
  })
  let copied = 0
  for (const file of files.sort()) {
    const target = path.join(out, slugifyFilePath(file))
    if (existsSync(target)) {
      warn(`${file} is not published: the site has another file at ${path.relative(out, target)}`)
      continue
    }
    await mkdir(path.dirname(target), { recursive: true })
    await copyFile(path.join(site.vault, file), target)
    copied++
  }
  return copied
}

/** `static/` (the engine's files, the site's over them), `favicon.ico` and `CNAME` */
export async function writeSiteFiles(
  site: Pick<SiteConfig, "baseUrl" | "static" | "cname">,
  out: string,
): Promise<void> {
  const target = path.join(out, "static")
  await cp(engineStatic, target, { recursive: true })
  if (existsSync(site.static)) await cp(site.static, target, { recursive: true })
  const icon = await sharp(path.join(target, "icon.png")).resize(48, 48).png().toBuffer()
  await writeFile(path.join(out, "favicon.ico"), icon)
  if (site.cname) await writeFile(path.join(out, "CNAME"), new URL(`https://${site.baseUrl}`).host)
}

/** Pagefind's ready-made search pages; the engine has its own (A8) */
const unusedByEngine = /^pagefind-(ui|modular-ui|component-ui|highlight)\./

/**
 * The search index, `pagefind/`: split into chunks, of which a search loads those it needs. Made
 * from the notes' text, not from their pages, whose formulas and diagrams are glyphs without
 * order; so `\otimes` is found as written. URLs are without the site's base path, which
 * `pagefind.js` takes from its own address, also for an index merged from another site.
 */
export async function writeSearchIndex(
  notes: IndexedNote[],
  locale: string,
  out: string,
): Promise<number> {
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
        filters: note.tags.length ? { tag: note.tags } : {},
      })
      fail(added.errors)
    }
    const { files, errors: failed } = await index!.getFiles()
    fail(failed)
    let bytes = 0
    for (const { path: name, content } of files) {
      if (unusedByEngine.test(name)) continue
      const target = path.join(out, "pagefind", name)
      await mkdir(path.dirname(target), { recursive: true })
      await writeFile(target, content)
      bytes += content.length
    }
    return bytes
  } finally {
    await pagefind.close()
  }
}
