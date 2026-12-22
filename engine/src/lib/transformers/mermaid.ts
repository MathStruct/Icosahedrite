/**
 * ```mermaid fences to inline SVG at build time, so that a page with a diagram loads no library.
 * The colours are custom properties, `--mermaid-*`, which `src/styles/mermaid.css` sets for both
 * themes. A diagram that does not render stays as its source, and the build reports it.
 */
import { createHash } from "node:crypto"
import type { Element, Root as Hast } from "hast"
import { toString } from "hast-util-to-string"
import type { Code, Root } from "mdast"
import mermaid, { type FontTable } from "mermaid"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import jetbrainsMono from "../fonts/jetbrains-mono.json" with { type: "json" }
import { useFeature } from "./data"

mermaid.initialize({
  theme: "base",
  fontFamily: "JetBrains Mono Variable",
  // measures the labels: `npx mermaid font-table <woff2> --weight 400,700`
  fontTables: [jetbrainsMono as FontTable],
})

/** marks the fences before the syntax highlighter would take them */
export function remarkMermaid() {
  return (tree: Root) => {
    visit(tree, "code", (node: Code) => {
      if (node.lang === "mermaid") node.data = { hProperties: { className: ["mermaid"] } }
    })
  }
}

const isSource = (node: Element["children"][number]): node is Element =>
  node.type === "element" &&
  node.tagName === "code" &&
  ((node.properties.className ?? []) as string[]).includes("mermaid")

export function rehypeMermaid() {
  return async (tree: Hast, file: VFile) => {
    const diagrams: { pre: Element; source: string }[] = []
    visit(tree, "element", (node) => {
      const code = node.tagName === "pre" && node.children.find(isSource)
      if (code) diagrams.push({ pre: node, source: toString(code) })
    })
    for (const { pre, source } of diagrams) {
      const id = "d" + createHash("sha256").update(source).digest("hex").slice(0, 8)
      try {
        const { svg } = await mermaid.render(id, source)
        useFeature(file.data, "mermaid")
        pre.tagName = "figure"
        pre.properties = { className: ["diagram"] }
        pre.children = [{ type: "raw", value: svg } as unknown as Element]
      } catch (error) {
        useFeature(file.data, "code")
        file.message(`Mermaid could not render a diagram: ${String(error).slice(0, 200)}`)
      }
    }
  }
}
