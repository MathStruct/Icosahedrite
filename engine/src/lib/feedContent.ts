/**
 * A note's text for a feed (C11), which a reader shows without the site's stylesheets, scripts and
 * fonts: formulas as MathML, a diagram as a link to the page, addresses with their host.
 */
import type { Element, ElementContent } from "hast"
import { fromHtml } from "hast-util-from-html"
import { SKIP, visit } from "unist-util-visit"
import { toHtmlString } from "./markdown"
import { wholeFormula } from "./transformers/linkContexts"

const dropped = new Set(["script", "style", "template", "button"])

export function feedContent(html: string, page: string, diagram: string): string {
  const tree = fromHtml(html, { fragment: true })
  visit(tree, "element", (node, at, parent) => {
    if (!parent || at === undefined) return
    const { dataTex, dataTypst, dataTikz, className, role } = node.properties
    const classes = Array.isArray(className) ? className : []
    const put = (...nodes: ElementContent[]): [typeof SKIP, number] => {
      parent.children.splice(at, 1, ...nodes)
      return [SKIP, at + nodes.length]
    }
    if (dropped.has(node.tagName) || role === "anchor" || classes.includes("external-icon"))
      return put()
    if (dataTikz !== undefined || classes.includes("diagram")) {
      const link: Element = {
        ...{ type: "element", tagName: "a", properties: { href: page } },
        children: [{ type: "text", value: diagram }],
      }
      return put({ type: "element", tagName: "p", properties: {}, children: [link] })
    }
    const source = dataTex ?? dataTypst
    if (typeof source === "string") {
      const how = { typst: dataTypst !== undefined }
      const [formula] = fromHtml(wholeFormula(source, how), { fragment: true }).children
      const display = classes.includes("katex-display") || classes.includes("typst-display")
      if (display && formula.type === "element" && formula.tagName === "math")
        formula.properties.display = "block"
      return put(formula as Element)
    }
    for (const name of ["href", "src"]) {
      const url = node.properties[name]
      if (typeof url === "string") node.properties[name] = new URL(url, page).href
    }
    for (const name of Object.keys(node.properties))
      if (/^(className|style|data|id$|tabIndex)/.test(name)) delete node.properties[name]
  })
  return toHtmlString(tree)
}
