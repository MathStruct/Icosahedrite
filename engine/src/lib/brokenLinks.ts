/**
 * Links whose target the build does not publish (QP-003): the build lists them, and a page shows
 * them as marked text, so that no reader is sent to a 404. What is published is only known once
 * every note is rendered, since tags have pages too; hence this is no step of the pipeline.
 * Anchors that their page does not have are looked for in `anchors.ts`.
 */
import type { Element, Root as Hast } from "hast"
import { globby } from "globby"
import isAbsoluteUrl from "is-absolute-url"
import path from "node:path"
import { visit } from "unist-util-visit"
import { extraFeeds } from "./feeds"
import { attachments, engineStatic } from "./files"
import type { buildListings } from "./listing"
import type { SlugIndex } from "./path"
import type { SiteConfig } from "./site"

type Site = Pick<SiteConfig, "vault" | "ignorePatterns" | "static" | "rss" | "addedPaths"> &
  Partial<Pick<SiteConfig, "feeds">>

/** the files of the built site that a note can link to, pages as `<slug>.html` */
export async function publishedFiles(
  listings: Pick<
    ReturnType<typeof buildListings>,
    "noteSlugs" | "folderPages" | "tagPages" | "redirects"
  >,
  site: Site,
  out?: string,
): Promise<Set<string>> {
  const { noteSlugs, folderPages, tagPages, redirects } = listings
  const pages = [
    ...noteSlugs,
    ...[...folderPages, ...tagPages, ...redirects].map(({ slug }) => slug),
    "404",
  ]
  const inVault = out && path.relative(site.vault, out).split(path.sep).join("/")
  const attached = await attachments(site, inVault && !inVault.startsWith("..") ? [inVault] : [])
  const fixed = await Promise.all(
    [engineStatic, ...site.static].map((cwd) => globby("**", { cwd, dot: true })),
  )
  return new Set([
    ...pages.map((slug) => `${slug}.html`),
    ...attached.map(({ slug }) => slug),
    ...fixed.flat().map((file) => `static/${file}`),
    "favicon.ico",
    "sitemap.xml",
    ...(site.rss ? ["index.xml"] : []),
    ...extraFeeds(site.feeds ?? []).map(({ file }) => file),
  ])
}

/** a root-relative URL as a path below the site's root, without its anchor */
function pathOf(url: string, base: string): string {
  const p = url.split("#")[0]
  const below = (p === base || p.startsWith(base + "/") ? p.slice(base.length) : p).slice(1)
  try {
    return decodeURIComponent(below)
  } catch {
    return below
  }
}

/** whether GitHub Pages answers `target`, a path below the site's root */
export function isPublished(
  target: string,
  files: ReadonlySet<string>,
  addedPaths: readonly string[] = [],
): boolean {
  if (target === "" || target.endsWith("/")) {
    if (files.has(`${target}index.html`)) return true
  } else if ([target, `${target}.html`, `${target}/index.html`].some((f) => files.has(f))) {
    return true
  }
  return addedPaths.some((added) =>
    added.endsWith("/") ? `${target}/`.startsWith(added) : target === added,
  )
}

export interface LinkCheck {
  files: ReadonlySet<string>
  base: string
  addedPaths?: readonly string[]
  /** whether a slug is a card or a name of one, which leads to its place in a list */
  isCard?: (slug: string) => boolean
}

const media = new Set(["img", "video", "audio", "iframe"])

/** the target of an internal link or resource that is not published */
function brokenTarget(
  node: Element,
  { files, base, addedPaths, isCard }: LinkCheck,
): string | undefined {
  const url =
    node.tagName === "a"
      ? node.properties.href
      : media.has(node.tagName)
        ? node.properties.src
        : undefined
  if (typeof url !== "string" || url.startsWith("#") || isAbsoluteUrl(url, { httpOnly: false }))
    return
  const target = pathOf(url, base)
  return isPublished(target, files, addedPaths) || isCard?.(target) ? undefined : target
}

/** the targets of a note's links, images and embeds that are not published, each once */
export function brokenLinks(tree: Hast, check: LinkCheck): string[] {
  const targets = new Set<string>()
  visit(tree, "element", (node) => {
    const target = brokenTarget(node, check)
    if (target !== undefined) targets.add(target)
  })
  return [...targets]
}

/** the links of `tree` that lead nowhere as marked text, in place */
export function markBrokenLinks(tree: Hast, check: LinkCheck, title: string): void {
  visit(tree, "element", (node) => {
    if (node.tagName !== "a" || brokenTarget(node, check) === undefined) return
    node.tagName = "span"
    node.properties = { className: ["broken-link"], title }
  })
}

/** the line of the build's list for one note */
export function describeBroken(file: string, targets: string[], index: SlugIndex): string {
  const named = targets.map((target) => {
    const same = index.get(target)?.length ?? 0
    return same > 1 ? `${target} (${same} files have this name: give the path)` : target
  })
  return `${file}: ${named.join(", ")}`
}
