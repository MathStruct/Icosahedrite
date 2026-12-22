/**
 * ` ````tabs ` fences of the Obsidian "Markdown Tabs" plugin, ported from Quartz's
 * `ObsidianTabs` (`quartz/plugins/transformers/tabs.ts`):
 *
 *   ````tabs
 *   tab: Julia
 *   ```julia
 *   ...
 *   ```
 *   tab: Haskell
 *   ...
 *   ````
 *
 * A tab's fenced code stays a `code` node, so the syntax highlighter takes it; its text is
 * parsed as markdown (links, emphasis, inline code, math); its wikilinks were normalised with the
 * rest of the source (`ofmText`) and are found in its text like any other.
 */
import type { Code, Root, RootContent } from "mdast"
import { fromMarkdown } from "mdast-util-from-markdown"
import { gfmFromMarkdown } from "mdast-util-gfm"
import { mathFromMarkdown } from "mdast-util-math"
import { gfm } from "micromark-extension-gfm"
import { math } from "micromark-extension-math"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { useFeature } from "./data"

type Tab = { title: string; nodes: RootContent[] }

function parseTabs(src: string): Tab[] {
  const tabs: Tab[] = []
  let cur: Tab | null = null
  let fence: { lang: string; marker: string; lines: string[] } | null = null
  let text: string[] = []
  const flushText = () => {
    const t = text.join("\n").trim()
    if (t && cur)
      cur.nodes.push(
        ...(fromMarkdown(t, {
          extensions: [gfm(), math()],
          mdastExtensions: [gfmFromMarkdown(), mathFromMarkdown()],
        }).children as RootContent[]),
      )
    text = []
  }
  for (const line of src.split("\n")) {
    if (fence) {
      if (line.trim() === fence.marker) {
        cur!.nodes.push({ type: "code", lang: fence.lang || null, value: fence.lines.join("\n") })
        fence = null
      } else fence.lines.push(line)
      continue
    }
    const m = line.match(/^tab:\s*(.*)$/)
    if (m) {
      flushText()
      cur = { title: m[1].trim(), nodes: [] }
      tabs.push(cur)
      continue
    }
    const f = line.match(/^(`{3,})(\S*)\s*$/)
    if (f && cur) {
      flushText()
      fence = { lang: f[2], marker: f[1], lines: [] }
      continue
    }
    if (cur) text.push(line)
  }
  flushText()
  return tabs
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")

export function remarkTabs() {
  return (tree: Root, file: VFile) => {
    visit(tree, "code", (node: Code, index, parent) => {
      if (node.lang !== "tabs" || !parent || index === undefined) return
      const tabs = parseTabs(node.value)
      if (tabs.length === 0) return
      useFeature(file.data, "tabs")
      const nav = tabs
        .map(
          (t, i) =>
            `<button type="button" role="tab" aria-selected="${i === 0}" class="tab-button${i === 0 ? " active" : ""}" data-tab="${i}">${escape(t.title)}</button>`,
        )
        .join("")
      const out: RootContent[] = [
        {
          type: "html",
          value: `<div class="obsidian-tabs"><div class="tab-nav" role="tablist">${nav}</div>`,
        },
      ]
      tabs.forEach((t, i) => {
        out.push({
          type: "html",
          value: `<div role="tabpanel" class="tab-panel${i === 0 ? " active" : ""}" data-tab="${i}">`,
        })
        out.push(...t.nodes)
        out.push({ type: "html", value: `</div>` })
      })
      out.push({ type: "html", value: `</div>` })
      parent.children.splice(index, 1, ...out)
      return index + out.length
    })
  }
}
