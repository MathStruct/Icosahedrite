/**
 * Cards (D1, D2, Q-ADR-0016): `.card` files, a short text with an id and typed edges. A card is no
 * page: `cards/<tag>` lists those with a tag, `cards/` all of them, and a link to a card leads to
 * its place there. With `page: true` it is a page like a note.
 *
 *   ```card
 *   [[Monad]]
 *   ```
 *
 * shows a card in a note; two names show the two beside each other, with the edge between them.
 */
import type { Element, ElementContent, Root as Hast } from "hast"
import type { Code, Html, Root } from "mdast"
import { SKIP, visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { withoutIds } from "./compare"
import { escapeHTML } from "./escape"
import { edgeWords, hrefOf, relationsOf, type Relation } from "./edges"
import { pageHref } from "./path"
import type { RenderedNote } from "./markdown"
import type { SiteIndex } from "./siteIndex"
import { useFeature, type Feature } from "./transformers/data"
import type { Note } from "./vault"

export const isId = (text: unknown): text is string =>
  typeof text === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(text)

export const cardSlug = (id: string) => `cards/${id.toLowerCase()}`
export const isCard = (slug: string) => slug.startsWith("cards/") && isId(slug.slice(6))

/** where the card is shown: `cards/<its first tag>#<id>` */
export const placeOf = (slug: string, tags: readonly string[]) =>
  `cards/${tags[0] ?? ""}#${slug.slice(6)}`

/** the lists of cards: `cards/index` with all, `cards/<tag>` with those of the tag */
export function cardLists(cards: readonly Pick<Note, "slug" | "title" | "frontmatter">[]) {
  if (!cards.length) return []
  const { compare } = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
  const sorted = [...cards].sort((a, b) => compare(a.title, b.title))
  const tags = [...new Set(cards.flatMap(({ frontmatter }) => frontmatter.tags ?? []))].sort()
  return [
    { slug: "cards/index", tag: undefined, cards: sorted.map(({ slug }) => slug) },
    ...tags.map((tag) => ({
      slug: `cards/${tag}`,
      tag,
      cards: sorted.filter((c) => c.frontmatter.tags?.includes(tag)).map(({ slug }) => slug),
    })),
  ]
}

/** a ```card fence becomes links to the cards, which pass 2 replaces with them */
export function remarkCards() {
  return (tree: Root, file: VFile) => {
    visit(tree, "code", (node: Code, at, parent) => {
      if (node.lang !== "card" || !parent || at === undefined) return
      const names = node.value
        .split("\n")
        .map((line) =>
          line
            .replace(/\s#\s.*$/, "")
            .replace(/^\s*!?\[\[([^|\]]*).*\]\]\s*$/, "$1")
            .trim(),
        )
        .filter(Boolean)
      useFeature(file.data, "cards")
      const links = names.map((name) => `<a href="${escapeHTML(name)}">${escapeHTML(name)}</a>`)
      const html: Html = { type: "html", value: `<div class="cards">${links.join("")}</div>` }
      parent.children.splice(at, 1, html)
      return [SKIP, at + 1]
    })
  }
}

const h = (
  tagName: string,
  className: string,
  ...children: (ElementContent | string)[]
): Element => ({
  type: "element",
  tagName,
  properties: className ? { className: [className] } : {},
  children: children.map((c) => (typeof c === "string" ? { type: "text", value: c } : c)),
})
const link = (href: string, text: string, properties = {}): Element => ({
  ...h("a", "", text),
  properties: { href, className: ["internal"], ...properties },
})

export interface CardContext {
  index: SiteIndex
  notes: ReadonlyMap<string, RenderedNote>
  base: string
  locale: string
}

export function relationList(relations: readonly Relation[]): Element[] {
  if (!relations.length) return []
  const rows = relations.flatMap(({ type, label, items }) => [
    { ...h("dt", "", label), properties: { dataType: type } },
    ...items.map(({ title, href, note }) =>
      h("dd", "", link(href, title), ...(note ? [h("span", "", ` – ${note}`)] : [])),
    ),
  ])
  return [h("dl", "relations", ...rows)]
}

/**
 * A card with its text, tags and edges, or a page with its description. Its embeds are still to be
 * expanded; cards in it are links.
 */
export function cardBox(slug: string, ctx: CardContext, fold = false): Element | undefined {
  const { index, notes, base, locale } = ctx
  const note = notes.get(slug)
  if (!note) return undefined
  const own = isCard(slug)
  const body = own
    ? (structuredClone(note.tree.children) as ElementContent[])
    : [h("p", "", note.description.replace(/<[^>]*>/g, "").trim())]
  const tags = own ? note.tags.map((tag) => link(pageHref(`cards/${tag}`, base), `#${tag}`)) : []
  const title = link(hrefOf(slug, index, base), note.title, { dataSlug: slug })
  const parts = [
    h("div", "card-text", ...body),
    ...relationList(relationsOf(slug, index, base, locale)),
    ...(tags.length ? [h("p", "card-tags", ...tags)] : []),
  ]
  if (!fold) return h("div", "card", h("p", "card-title", title), ...parts)
  const box = h(
    "details",
    "card",
    h("summary", "card-title", note.title),
    ...parts,
    ...(own ? [] : [h("p", "", title)]),
  )
  box.properties.dataOf = slug
  return box
}

/** all that a page is related to, closed, by the type of the edge (D5); still to be filled */
export function railOf(slug: string, ctx: CardContext): Hast | undefined {
  const relations = relationsOf(slug, ctx.index, ctx.base, ctx.locale)
  const children = relations.flatMap(({ label, items }) => [
    h("h3", "", label),
    ...items.flatMap((item) => cardBox(item.slug, ctx, true) ?? []),
  ])
  return children.length ? { type: "root", children } : undefined
}

/** the cards of a page's ```card fences, in place; returns what they need */
export function fillCards(tree: Hast, ctx: CardContext): Feature[] {
  const features = new Set<Feature>()
  const { index } = ctx
  visit(tree, "element", (node: Element) => {
    const classes = node.properties.className
    if (node.tagName !== "div" || !Array.isArray(classes) || classes[0] !== "cards") return
    const slugs: string[] = []
    const boxes = node.children.map((child) => {
      const named = child.type === "element" ? child.properties["data-slug"] : undefined
      if (typeof named !== "string") return child
      const slug = index.redirects.get(named) ?? named
      const box = cardBox(slug, ctx)
      if (!box) return child
      slugs.push(slug)
      for (const feature of ctx.notes.get(slug)!.features) features.add(feature)
      // a fence in the card itself stays a list of links
      visit(box, "element", (inner) => {
        const names = inner.properties.className
        if (Array.isArray(names) && names[0] === "cards")
          inner.properties.className = ["card-links"]
      })
      withoutIds(box)
      return box
    })
    node.children = boxes
    if (slugs.length === 2) {
      const [a, b] = slugs
      const there = index.edges.get(a)?.find(({ to }) => to === b)
      const back = index.edges.get(b)?.find(({ to }) => to === a)
      const edge = there ?? back
      if (edge) {
        const [forth, reverse = forth] = edgeWords(edge.type, ctx.locale)
        const label = h("p", "card-edge", h("strong", "", there ? forth : reverse))
        if (edge.note) label.children.push({ type: "text", value: ` – ${edge.note}` })
        node.children = [boxes[0], label, ...boxes.slice(1)]
      }
    }
    return SKIP
  })
  return [...features]
}
