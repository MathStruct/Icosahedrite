/**
 * Pass 2 (Q-SPEC-002): a note as pass 1 rendered it becomes its page, with what depends on other
 * notes filled in from the index and from the notes it embeds. A new kind of reference is
 * one more step here.
 */
import type { Root as Hast } from "hast"
import { visit } from "unist-util-visit"
import { mendAnchors, missingAnchors } from "./anchors"
import { brokenLinks, markBrokenLinks } from "./brokenLinks"
import { fillCards } from "./cards"
import type { RenderedNote } from "./markdown"
import { pageHref } from "./path"
import { fillReferences, fillText, missingBlocks } from "./references"
import type { SiteIndex } from "./siteIndex"
import { fillCitedBy } from "./transformers/citations"
import type { Feature } from "./transformers/data"
import { slugOfUrl } from "./transformers/links"
import { localeOf } from "./transformers/theorems"
import { expandTransclusions, settleEmbeds, type Embeds } from "./transformers/transclude"

export interface PageContext {
  index: SiteIndex
  /** the notes as pass 1 rendered them, by slug */
  notes: ReadonlyMap<string, RenderedNote>
  base: string
  addedPaths: readonly string[]
  /** the site's language */
  locale: string
  /** the title of a link to nothing published */
  notFoundText: string
  warn: (message: string) => void
}

export interface RenderedPage {
  tree: Hast
  /** the note's own and those of the notes embedded in it */
  features: Feature[]
  /** the targets of the note's own links that are not published */
  broken: string[]
  /** its links to places that their page does not have, `Note#heading` and `Note#^id` */
  missing: string[]
  /** the note's text and description, with the theorems' names */
  text: string
  description: string
}

/** links to a card made to go to its place, and those to a redirect page made to go where it leads: a redirect loses the anchor */
function followRedirects(tree: Hast, { redirects, cards }: SiteIndex, base: string) {
  visit(tree, "element", ({ tagName, properties }) => {
    const { href } = properties
    if (tagName !== "a" || typeof href !== "string" || !href.startsWith(base + "/")) return
    const slug = slugOfUrl(href, base)
    const to = redirects.get(slug) ?? (cards.has(slug) ? slug : undefined)
    if (!to) return
    const card = cards.get(to)
    properties.href = card
      ? pageHref(card, base)
      : pageHref(to, base) + (href.match(/#.*/)?.[0] ?? "")
    if (properties["data-slug"]) properties["data-slug"] = to
  })
}

/**
 * What a tree of the note `slug`, its page or a part of it, needs of other notes, in place; returns
 * the features that come with it
 */
export function fillTree(tree: Hast, slug: string, ctx: PageContext): Set<Feature> {
  const { index, notes, base } = ctx
  const note = notes.get(slug)!
  const locale = localeOf(note.frontmatter, note.translation, ctx.locale)
  const features = new Set<Feature>(
    note.features.includes("cards") ? fillCards(tree, { index, notes, base, locale }) : [],
  )
  let embeds: Embeds | undefined
  if (note.features.includes("transclusion") || features.has("transclusion")) {
    const lookup = (target: string) => {
      const embedded = notes.get(index.redirects.get(target) ?? target)
      for (const feature of embedded?.features ?? []) features.add(feature)
      return embedded
    }
    embeds = expandTransclusions(tree, slug, lookup, ctx.warn)
  }
  for (const feature of fillReferences(tree, index, locale)) features.add(feature)
  if (note.features.includes("references")) fillCitedBy(tree, index.citedBy, base, locale)
  followRedirects(tree, index, base)
  mendAnchors(tree, slug, ctx)
  if (embeds) settleEmbeds(tree, embeds, (of) => pageHref(index.redirects.get(of) ?? of, base))
  markBrokenLinks(tree, { files: index.files, base, addedPaths: ctx.addedPaths }, ctx.notFoundText)
  return features
}

export function renderPage(slug: string, ctx: PageContext): RenderedPage {
  const { index, notes, base } = ctx
  const note = notes.get(slug)!
  // other pages embed the note as pass 1 left it
  const tree = structuredClone(note.tree)
  const features = new Set([...note.features, ...fillTree(tree, slug, ctx)])
  const filled = (text: string) => fillText(text, note.tree, index)
  return {
    tree,
    features: [...features].sort(),
    broken: brokenLinks(note.tree, {
      ...{ files: index.files, base, addedPaths: ctx.addedPaths },
      isCard: (slug) => index.cards.has(index.redirects.get(slug) ?? slug),
    }),
    missing: [...missingBlocks(note.tree, index), ...missingAnchors(note.tree, slug, ctx)],
    text: filled(note.text),
    description: filled(note.description),
  }
}
