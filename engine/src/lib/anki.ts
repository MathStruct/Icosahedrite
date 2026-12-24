/**
 * A deck as a text file that Anki imports (F3): `static/anki/<deck>.txt`. Formulas are written for
 * Anki's MathJax, gaps as its clozes, diagrams are drawn in the card; the rest is plain HTML, as
 * Anki has none of the site's styles. An item keeps its address as Anki's `guid`, so that a later
 * import changes the card and leaves its dates.
 */
import type { Element, ElementContent, Root as Hast } from "hast"
import { SKIP, visit } from "unist-util-visit"
import { escapeHTML } from "./escape"
import { fromHtml } from "hast-util-from-html"
import type { Deck, Item } from "./items"
import { toHtmlString } from "./markdown"
import { fillTree, type PageContext } from "./pages"
import { pageHref } from "./path"
import { outlined } from "./socialImage"
import { stringsFor } from "./strings"
import { theoremWords } from "./transformers/theorems"
import { gappedSource } from "./transformers/math"
import { nodesOf, type ItemSource } from "./transformers/items"

const text = (value: string): ElementContent => ({ type: "text", value })
const el = (tagName: string, properties = {}, ...children: ElementContent[]): Element => ({
  ...{ type: "element", tagName, properties },
  children,
})

/** a formula for Anki; what would end a cloze is kept apart */
function formula(tex: string, display: boolean, cloze: boolean, gap: () => number): string {
  let safe = tex
  if (cloze) {
    safe = safe
      .replace(/::/g, ":{}:")
      .replace(/\}(?=\})/g, "} ")
      .replace(/\{(?=\{)/g, "{ ")
    for (let at = safe.indexOf("\\cloze{"); at >= 0; at = safe.indexOf("\\cloze{", at + 1)) {
      let depth = 0
      let end = at + 6
      for (; end < safe.length; end++) {
        if (safe[end] === "\\") end++
        else if (safe[end] === "{") depth++
        else if (safe[end] === "}" && --depth === 0) break
      }
      const inner = safe.slice(at + 7, end).trim()
      safe = `${safe.slice(0, at)}{{c${gap()}::${inner} }}${safe.slice(end + 1)}`
    }
  }
  return display ? `\\[${safe}\\]` : `\\(${safe}\\)`
}

const removed = new Set(["script", "style", "template", "button", "iframe"])

/** one side of a card */
async function side(tree: Hast, page: string, cloze: boolean, gap: () => number, diagram: string) {
  const link = () => el("p", {}, el("a", { href: page }, text(diagram)))
  const drawings: { holder: Element; svg: string }[] = []
  const change = (parent: Hast | Element) => {
    visit(parent, "element", (node, at, parent) => {
      if (!parent || at === undefined) return
      const { properties } = node
      const { dataTex, dataTikz } = properties
      const classes = String(properties.className ?? "").split(/[\s,]+/)
      const put = (...nodes: ElementContent[]): [typeof SKIP, number] => {
        parent.children.splice(at, 1, ...nodes)
        return [SKIP, at + nodes.length]
      }
      if (removed.has(node.tagName) || properties.role === "anchor") return put()
      if (typeof dataTex === "string")
        return put(
          text(
            formula(
              (cloze && gappedSource(node)) || dataTex,
              classes.includes("katex-display"),
              cloze,
              gap,
            ),
          ),
        )
      if (dataTikz !== undefined) {
        const svg = toHtmlString({ type: "root", children: [node] }).match(
          /<svg[^>]*tikz-light[\s\S]*?<\/svg>/,
        )?.[0]
        const holder = link()
        if (svg) drawings.push({ holder, svg })
        return put(holder)
      }
      if (classes.includes("diagram")) return put(link())
      if (node.tagName === "svg") {
        // Typst's in the colour of the text, without the text for selecting it and its styles, whose
        // braces would end a cloze
        visit(node, "element", (inner, at, parent) => {
          if (!parent || at === undefined || !/^(style|script|foreignobject)$/i.test(inner.tagName))
            return
          parent.children.splice(at, 1)
          return [SKIP, at]
        })
        delete properties.dataTypst
        if (classes.includes("typst-doc")) properties.fill = "currentColor"
        return SKIP
      }
      const isGap =
        "data-gap" in properties || "dataGap" in properties || classes.includes("text-highlight")
      for (const name of ["href", "src"])
        if (typeof properties[name] === "string")
          properties[name] = new URL(properties[name], page).href
      for (const name of Object.keys(properties))
        if (/^(className|style|data|id$|tabIndex|on)/.test(name)) delete properties[name]
      if (cloze && isGap) {
        // counted before the formulas within
        const n = gap()
        change(node)
        return put(text(`{{c${n}::`), ...node.children, text("}}"))
      }
    })
  }
  change(tree)
  for (const { holder, svg } of drawings) {
    const drawn = await outlined(svg)
    if (!drawn) continue
    Object.assign(holder, el("div", { style: "background:#fff;color:#000;text-align:center" }))
    holder.children = fromHtml(drawn, { fragment: true, space: "svg" }).children as Element[]
  }
  return toHtmlString(tree).trim()
}

const cell = (value: string) => `"${value.replaceAll('"', '""')}"`

/** the file for a deck, and how many of its items are not in it: those of other sites, and programs */
export async function ankiDeck(
  deck: Deck,
  ctx: PageContext,
  site: { siteUrl: string; origin: string },
): Promise<{ file: string; elsewhere: number }> {
  const strings = stringsFor(ctx.locale)
  const rows: string[] = []
  let elsewhere = 0
  for (const address of deck.items) {
    const [where, id] = address.split("#")
    const slug = where.startsWith(`${site.siteUrl}/`) ? where.slice(site.siteUrl.length + 1) : ""
    const { items, left } = ctx.notes.get(slug)?.items ?? {}
    const item = items?.find((item) => item.id === id)
    if (!item || !left || item.ask === "play") {
      elsewhere++
      continue
    }
    const page = site.origin + pageHref(slug, ctx.base)
    const cloze = (item.ask satisfies Item["ask"]) === "fill"
    let gaps = 0
    const html = (parts: ItemSource["front"]) => {
      const children = parts.flatMap((part) => nodesOf(part, left))
      const tree: Hast = { type: "root", children }
      fillTree(tree, slug, ctx)
      return side(tree, page, cloze, () => ++gaps, strings.diagram)
    }
    const front = await html(item.front)
    const back = await html(item.back)
    const hints = await Promise.all(item.hints.map((hint) => html([hint])))
    const folded = hints.map(
      (hint) =>
        `<details><summary>${escapeHTML(theoremWords(ctx.locale).hint)}</summary>${hint}</details>`,
    )
    const { title } = ctx.notes.get(slug)!
    const source = `<p><a href="${escapeHTML(`${page}#${id}`)}">${escapeHTML(title)}</a></p>`
    const row = [address, cloze ? "Cloze" : "Basic", front + folded.join(""), back + source]
    rows.push(row.map(cell).join("\t"))
  }
  const head = [
    "#separator:tab",
    "#html:true",
    "#guid column:1",
    "#notetype column:2",
    `#deck:${deck.title.replace(/\s+/g, " ")}`,
  ]
  return { file: [...head, ...rows, ""].join("\n"), elsewhere }
}
