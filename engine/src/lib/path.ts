/**
 * Slugs and link targets, ported from Quartz (`quartz/util/path.ts`, `quartz/util/translations.ts`)
 * so that every note keeps its URL (Q-SPEC-001 §4.1, §4.2) and every link its target.
 * `test/path.test.ts` checks these against what Quartz's own functions answered.
 *
 * A *slug* names a page without the base path: `a/b/Note-Name`, `a/index` for a folder's page.
 * A *simple slug* drops the trailing `index`: `a/` (a folder), `/` (the root).
 */
import { slug as slugAnchor } from "github-slugger"

/** languages a note may be translated into: `Note.zh.md` beside `Note.md` */
export const translationLanguages = ["en", "de", "zh"] as const
const translationSuffix = new RegExp(`\\.(${translationLanguages.join("|")})$`)

/** `Note.zh` -> `Note-zh`; anything else unchanged */
export function translationSlug(s: string): string {
  return s.replace(translationSuffix, "-$1")
}

/** the language of a path without its `.md`, e.g. `a/Note.zh` -> `zh` */
export function translationOf(s: string): string | undefined {
  return s.match(translationSuffix)?.[1]
}

function sluggify(s: string): string {
  return s
    .split("/")
    .map((segment) =>
      segment
        .replace(/\s/g, "-")
        .replace(/&/g, "-and-")
        .replace(/%/g, "-percent")
        .replace(/\?/g, "")
        .replace(/#/g, ""),
    )
    .join("/")
    .replace(/\/$/, "")
}

export function getFileExtension(s: string): string | undefined {
  return s.match(/\.[A-Za-z0-9]+$/)?.[0]
}

export function stripSlashes(s: string, onlyStripPrefix?: boolean): string {
  if (s.startsWith("/")) s = s.substring(1)
  if (!onlyStripPrefix && s.endsWith("/")) s = s.slice(0, -1)
  return s
}

export function endsWith(s: string, suffix: string): boolean {
  return s === suffix || s.endsWith("/" + suffix)
}

function trimSuffix(s: string, suffix: string): string {
  return endsWith(s, suffix) ? s.slice(0, -suffix.length) : s
}

/** the slug of a file of the vault, given by its path relative to the vault */
export function slugifyFilePath(fp: string, excludeExt?: boolean): string {
  fp = stripSlashes(fp)
  let ext = getFileExtension(fp)
  const withoutFileExt = fp.replace(new RegExp(ext + "$"), "")
  if (excludeExt || [".md", ".html", undefined].includes(ext)) ext = ""

  let slug = sluggify(withoutFileExt)
  if (!ext) {
    slug = translationSlug(slug)
  } else if (translationOf(ext)) {
    slug = translationSlug(slug + ext)
    ext = ""
  }
  if (endsWith(slug, "_index")) slug = slug.replace(/_index$/, "index")
  return slug + ext
}

export function simplifySlug(slug: string): string {
  const res = stripSlashes(trimSuffix(slug, "index"), true)
  return res.length === 0 ? "/" : res
}

export function isFolderPath(fplike: string): boolean {
  return (
    fplike.endsWith("/") ||
    endsWith(fplike, "index") ||
    endsWith(fplike, "index.md") ||
    endsWith(fplike, "index.html")
  )
}

export function joinSegments(...args: string[]): string {
  if (args.length === 0) return ""
  let joined = args
    .filter((segment) => segment !== "" && segment !== "/")
    .map((segment) => stripSlashes(segment))
    .join("/")
  if (args[0].startsWith("/")) joined = "/" + joined
  if (args[args.length - 1].endsWith("/")) joined = joined + "/"
  return joined
}

/** `a/b/c` -> `../..` */
export function pathToRoot(slug: string): string {
  const up = slug
    .split("/")
    .filter((x) => x !== "")
    .slice(0, -1)
    .map(() => "..")
    .join("/")
  return up.length === 0 ? "." : up
}

export function resolveRelative(current: string, target: string): string {
  return joinSegments(pathToRoot(current), simplifySlug(target))
}

/** `Note#Some Heading` -> [`Note`, `#some-heading`] */
export function splitAnchor(link: string): [string, string] {
  let [fp, anchor] = link.split("#", 2)
  if (fp.endsWith(".pdf")) return [fp, anchor === undefined ? "" : `#${anchor}`]
  anchor = anchor === undefined ? "" : "#" + slugAnchor(anchor)
  return [fp, anchor]
}

export function slugTag(tag: string): string {
  return tag
    .split("/")
    .map((segment) => sluggify(segment))
    .join("/")
}

function isRelativeSegment(s: string): boolean {
  return /^\.{0,2}$/.test(s)
}

function addRelativeToStart(s: string): string {
  if (s === "") s = "."
  if (!s.startsWith(".")) s = joinSegments(".", s)
  return s
}

function transformInternalLink(link: string): string {
  const [fplike, anchor] = splitAnchor(decodeURI(link))
  const folderPath = isFolderPath(fplike)
  const segments = fplike.split("/").filter((x) => x.length > 0)
  const prefix = segments.filter(isRelativeSegment).join("/")
  const fp = segments.filter((seg) => !isRelativeSegment(seg) && seg !== "").join("/")
  const simpleSlug = simplifySlug(slugifyFilePath(fp))
  const joined = joinSegments(stripSlashes(prefix), stripSlashes(simpleSlug))
  return addRelativeToStart(joined) + (folderPath ? "/" : "") + anchor
}

/** the slugs of the vault by file name (the last segment), for "shortest" link resolution */
export type SlugIndex = ReadonlyMap<string, readonly string[]>

export function slugIndex(allSlugs: Iterable<string>): SlugIndex {
  const index = new Map<string, string[]>()
  for (const slug of allSlugs) {
    const name = slug.split("/").at(-1)!
    const list = index.get(name)
    if (list) list.push(slug)
    else index.set(name, [slug])
  }
  return index
}

/**
 * Quartz's "shortest" resolution: a target whose file name is unique in the vault links to that
 * note wherever it is; any other target is a path from the vault's root. The result is relative
 * to the page of `src` at its own URL, as Quartz writes it.
 */
export function transformLink(src: string, target: string, index: SlugIndex): string {
  const targetSlug = transformInternalLink(target)
  const folderTail = isFolderPath(targetSlug) ? "/" : ""
  const canonicalSlug = stripSlashes(targetSlug.slice(".".length))
  const [targetCanonical, targetAnchor] = splitAnchor(canonicalSlug)

  const matching = index.get(targetCanonical) ?? []
  if (matching.length === 1) return resolveRelative(src, matching[0]) + targetAnchor
  return joinSegments(pathToRoot(src), canonicalSlug) + folderTail
}

function decode(s: string): string {
  try {
    return decodeURI(s)
  } catch {
    return s
  }
}

/**
 * The root-relative URL of an internal link from the note `src`: the target Quartz would link
 * to, written from the site's root with its base path (`/Sophia/a/b#h`), so that it works from
 * every URL the page is served at (Q-SPEC-001 §4.5). `base` is `""` or `/path`, without a
 * trailing slash.
 */
export function rootRelative(src: string, target: string, index: SlugIndex, base: string): string {
  const url = new URL(transformLink(src, target, index), "https://site.invalid/" + src)
  return base + decode(url.pathname) + decode(url.hash)
}

/** Root-relative URL for an already resolved page slug. */
export function pageHref(slug: string, base: string): string {
  return base + "/" + stripSlashes(simplifySlug(slug), true)
}

export function segmentPrefixes(slug: string): string[] {
  const segments = slug.split("/")
  return segments.map((_, i) => segments.slice(0, i + 1).join("/"))
}
