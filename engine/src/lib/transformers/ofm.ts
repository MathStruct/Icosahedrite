/**
 * The Obsidian syntax the vaults use (Q-SPEC-001 §3), ported from Quartz's
 * `ObsidianFlavoredMarkdown` (`quartz/plugins/transformers/ofm.ts`) with the preset's options:
 * comments, highlights, wikilinks and embeds, callouts, Mermaid fences, inline tags, arrows, block
 * ids, video and YouTube embeds. Links are left as written; `links.ts` resolves them.
 */
import type { Element, Literal, Root as Hast } from "hast"
import type { BlockContent, DefinitionContent, Html, Paragraph, Root } from "mdast"
import { findAndReplace, type ReplaceFunction } from "mdast-util-find-and-replace"
import { toHast } from "mdast-util-to-hast"
import { toHtml } from "hast-util-to-html"
import { SKIP, visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { pathToRoot, slugTag, slugifyFilePath, splitAnchor } from "../path"
import { useFeature } from "./data"
import { isTheorem } from "./theorems"

const calloutMapping: Record<string, string> = {
  note: "note",
  abstract: "abstract",
  summary: "abstract",
  tldr: "abstract",
  info: "info",
  todo: "todo",
  tip: "tip",
  hint: "tip",
  important: "tip",
  success: "success",
  check: "success",
  done: "success",
  question: "question",
  help: "question",
  faq: "question",
  warning: "warning",
  attention: "warning",
  caution: "warning",
  failure: "failure",
  missing: "failure",
  fail: "failure",
  danger: "danger",
  error: "danger",
  bug: "bug",
  example: "example",
  quote: "quote",
  cite: "quote",
}

const arrowMapping: Record<string, string> = {
  "->": "&rarr;",
  "-->": "&rArr;",
  "=>": "&rArr;",
  "==>": "&rArr;",
  "<-": "&larr;",
  "<--": "&lArr;",
  "<=": "&lArr;",
  "<==": "&lArr;",
}

export const externalLinkRegex = /^https?:\/\//i
const arrowRegex = /(-{1,2}>|={1,2}>|<-{1,2}|<={1,2})/g
export const wikilinkRegex = /!?\[\[([^\[\]\|\#\\]+)?(#+[^\[\]\|\#\\]+)?(\\?\|[^\[\]\#]*)?\]\]/g
const tableRegex = /^\|([^\n])+\|\n(\|)( ?:?-{3,}:? ?\|)+\n(\|([^\n])+\|\n?)+/gm
const tableWikilinkRegex = /(!?\[\[[^\]]*?\]\]|\[\^[^\]]*?\])/g
const highlightRegex = /==([^=]+)==/g
const commentRegex = /%%[\s\S]*?%%/g
const calloutRegex = /^\[\!([\w-]+)\|?(.+?)?\]([+-]?)/
const calloutLineRegex = /^((?:> *)+)\[\!\w+\|?.*?\][+-]?.*$/gm
const tagRegex = /(?<=^| )#((?:[-_\p{L}\p{Emoji}\p{M}\d])+(?:\/[-_\p{L}\p{Emoji}\p{M}\d]+)*)/gu
const blockReferenceRegex = /\^([-_A-Za-z0-9]+)$/g
const ytLinkRegex = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/
const ytPlaylistLinkRegex = /[?&]list=([^#?&]*)/
const videoExtensionRegex = /\.(mp4|webm|ogg|avi|mov|flv|wmv|mkv|mpg|mpeg|3gp|m4v)$/
const imageEmbedRegex = /^(?<alt>(?!^\d*x?\d*$).*?)?(\|?\s*?(?<width>\d+)(x(?<height>\d+))?)?$/

const imageExtensions = [".png", ".jpg", ".jpeg", ".gif", ".bmp", ".svg", ".webp"]
const videoExtensions = [".mp4", ".webm", ".ogv", ".mov", ".mkv"]
const audioExtensions = [".mp3", ".webm", ".wav", ".m4a", ".ogg", ".3gp", ".flac"]

const capitalize = (s: string) => s.substring(0, 1).toUpperCase() + s.substring(1)
const extname = (fp: string) => (fp.match(/\.[^./]+$/)?.[0] ?? "").toLowerCase()

/**
 * The source before parsing (Quartz's `textTransform`): comments removed, a line break after a
 * callout's title line, wikilinks normalised (pipes and anchors escaped in tables, a label with
 * math or code turned into a markdown link so that its label is parsed).
 */
export function ofmText(src: string): string {
  src = src.replace(commentRegex, "")
  src = src.replace(calloutLineRegex, (value, quote: string) => `${value}\n${quote}`)
  src = src.replace(tableRegex, (table) =>
    table.replace(tableWikilinkRegex, (_value, raw: string | undefined) =>
      (raw ?? "").replace("#", "\\#").replace(/((^|[^\\])(\\\\)*)\|/g, "$1\\|"),
    ),
  )
  return src.replace(wikilinkRegex, (value, ...capture: (string | undefined)[]) => {
    const [rawFp, rawHeader, rawAlias] = capture
    const [fp, anchor] = splitAnchor(`${rawFp ?? ""}${rawHeader ?? ""}`)
    const blockRef = rawHeader?.startsWith("#^") ? "^" : ""
    const displayAnchor = anchor ? `#${blockRef}${anchor.trim().replace(/^#+/, "")}` : ""
    const displayAlias = rawAlias ?? rawHeader?.replace("#", "|") ?? ""
    const embed = value.startsWith("!") ? "!" : ""
    if (rawFp?.match(externalLinkRegex)) {
      return `${embed}[${displayAlias.replace(/^\|/, "")}](${rawFp})`
    }
    const aliasText = rawAlias?.replace(/^\\?\|/, "")
    if (!embed && aliasText && /[$`]/.test(aliasText)) {
      return `[${aliasText}](<${fp}${displayAnchor}>)`
    }
    return `${embed}[[${fp}${displayAnchor}${displayAlias}]]`
  })
}

/** wikilinks and embeds, highlights, arrows and inline tags in the text */
export function remarkOfm() {
  return (tree: Root, file: VFile) => {
    const base = pathToRoot(file.data.slug!)
    const replacements: [RegExp, ReplaceFunction][] = [
      [
        wikilinkRegex,
        (value: string, rawFp?: string, rawHeader?: string, rawAlias?: string) => {
          const fp = rawFp?.trim() ?? ""
          const anchor = rawHeader?.trim() ?? ""
          const alias = rawAlias?.slice(1).trim()
          const block = anchor.match(/^#\^([-\w]+)$/)?.[1]
          if (value.startsWith("!")) {
            const ext = extname(fp)
            const url = slugifyFilePath(fp)
            if (imageExtensions.includes(ext)) {
              const match = imageEmbedRegex.exec(alias ?? "")
              return {
                type: "image",
                url,
                data: {
                  hProperties: {
                    width: match?.groups?.width ?? "auto",
                    height: match?.groups?.height ?? "auto",
                    alt: match?.groups?.alt ?? "",
                  },
                },
              }
            } else if (videoExtensions.includes(ext)) {
              return { type: "html", value: `<video src="${url}" controls></video>` }
            } else if (audioExtensions.includes(ext)) {
              return { type: "html", value: `<audio src="${url}" controls></audio>` }
            } else if (ext === ".pdf") {
              return { type: "html", value: `<iframe src="${url}" class="pdf"></iframe>` }
            }
            useFeature(file.data, "transclusion")
            return {
              type: "html",
              data: { hProperties: { transclude: true } },
              value: `<blockquote class="transclude" data-url="${url}" data-block="${anchor}" data-embed-alias="${alias}"><a href="${
                url + anchor
              }" class="transclude-inner">Transclude of ${url}${anchor}</a></blockquote>`,
            }
          }
          return {
            type: "link",
            url: fp + anchor,
            // a link to a block, for `../references.ts`
            ...(block && { data: { hProperties: { dataRef: block } } }),
            // in a table `ofmText` leaves the link without its id as text
            children: [{ type: "text", value: alias ?? (block ? `^${block}` : fp) }],
          }
        },
      ],
      [
        highlightRegex,
        (_value: string, inner: string) => ({
          type: "html",
          value: `<span class="text-highlight">${inner}</span>`,
        }),
      ],
      [
        arrowRegex,
        (value: string) => {
          const arrow = arrowMapping[value]
          if (arrow === undefined) return false
          return { type: "html", value: `<span>${arrow}</span>` }
        },
      ],
      [
        tagRegex,
        (_value: string, tag: string) => {
          if (/^[\/\d]+$/.test(tag)) return false
          tag = slugTag(tag)
          const fm = file.data.frontmatter
          if (fm) fm.tags = [...new Set([...(fm.tags ?? []), tag])]
          return {
            type: "link",
            url: base + `/tags/${tag}`,
            data: { hProperties: { className: ["tag-link"] } },
            children: [{ type: "text", value: tag }],
          }
        },
      ],
    ]
    findAndReplace(tree, replacements)
  }
}

/** an image whose file is a video is a video */
export function remarkVideoEmbed() {
  return (tree: Root) => {
    visit(tree, "image", (node, index, parent) => {
      if (parent && index !== undefined && videoExtensionRegex.test(node.url)) {
        const video: Html = { type: "html", value: `<video controls src="${node.url}"></video>` }
        parent.children.splice(index, 1, video)
        return SKIP
      }
    })
  }
}

const mdastToHtml = (ast: Paragraph) =>
  toHtml(toHast(ast, { allowDangerousHtml: true }), {
    allowDangerousHtml: true,
  })

/** `> [!type] title` blockquotes to callouts */
export function remarkCallouts() {
  return (tree: Root, file: VFile) => {
    visit(tree, "blockquote", (node) => {
      if (node.children.length === 0) return
      const [firstChild, ...calloutContent] = node.children
      if (firstChild.type !== "paragraph" || firstChild.children[0]?.type !== "text") return

      const text = firstChild.children[0].value
      const restOfTitle = firstChild.children.slice(1)
      const [firstLine, ...remainingLines] = text.split("\n")
      const remainingText = remainingLines.join("\n")

      const match = firstLine.match(calloutRegex)
      if (!match?.input) return
      useFeature(file.data, "callouts")
      const [directive, typeString, metadata, collapseChar] = match
      const calloutType = calloutMapping[typeString.toLowerCase()] ?? typeString.toLowerCase()
      const collapse = collapseChar === "+" || collapseChar === "-"
      const titleContent = match.input.slice(directive.length).trim()
      // one that folds is a <details>, which needs no script
      const titleTag = collapse ? "summary" : "div"
      const useDefaultTitle = titleContent === "" && restOfTitle.length === 0
      const title = mdastToHtml({
        type: "paragraph",
        children: [
          {
            type: "text",
            value: useDefaultTitle ? capitalize(typeString).replace(/-/g, " ") : titleContent + " ",
          },
          ...restOfTitle,
        ],
      })
      const titleHtml: Html = {
        type: "html",
        value:
          `<${titleTag} class="callout-title"><div class="callout-icon"></div>` +
          `<div class="callout-title-inner">${title}</div>` +
          `${collapse ? `<div class="fold-callout-icon"></div>` : ""}</${titleTag}>`,
      }
      const content: (BlockContent | DefinitionContent)[] = [titleHtml]
      if (remainingText.length > 0) {
        content.push({ type: "paragraph", children: [{ type: "text", value: remainingText }] })
      }
      if (calloutContent.length > 0) {
        node.children = [
          node.children[0],
          {
            data: { hProperties: { className: ["callout-content"] }, hName: "div" },
            type: "blockquote",
            children: [...calloutContent],
          },
        ]
      }
      node.children.splice(0, 1, ...content)

      const classNames = ["callout", calloutType]
      if (collapse) classNames.push("is-collapsible")
      node.data = {
        ...(collapse && { hName: "details" }),
        hProperties: {
          ...(node.data?.hProperties ?? {}),
          // one string, as Quartz writes it (`class="callout note"`)
          className: classNames.join(" ") as unknown as string[],
          open: collapseChar === "+" || undefined,
          "data-callout": calloutType,
          // "true" as Quartz writes it; absent when not foldable
          "data-callout-fold": collapse ? "true" : undefined,
          "data-callout-metadata": metadata,
        },
      }
    })
  }
}

/** block ids `^id` at the end of a paragraph, list item or after a blockquote */
export function rehypeBlockReferences() {
  const inlineTagTypes = new Set(["p", "li"])
  const blockTagTypes = new Set(["blockquote", "details"])
  return (tree: Hast, file: VFile) => {
    const blocks: Record<string, Element> = (file.data.blocks = {})
    const twice = (id: string) => file.message(`the id ^${id} is used twice`)
    visit(tree, "element", (node, index, parent) => {
      if (blockTagTypes.has(node.tagName) || isTheorem(node)) {
        const nextChild = parent?.children.at(index! + 2) as Element | undefined
        if (nextChild && nextChild.tagName === "p") {
          const text = nextChild.children.at(0) as Literal | undefined
          if (text && text.value && text.type === "text") {
            const matches = text.value.match(blockReferenceRegex)
            if (matches && matches.length >= 1) {
              parent!.children.splice(index! + 2, 1)
              const block = matches[0].slice(1)
              if (!(block in blocks)) {
                node.properties = { ...node.properties, id: block }
                blocks[block] = node
              } else twice(block)
            }
          }
        }
      } else if (inlineTagTypes.has(node.tagName)) {
        const last = node.children.at(-1) as Literal | undefined
        if (last && last.value && typeof last.value === "string") {
          const matches = last.value.match(blockReferenceRegex)
          if (matches && matches.length >= 1) {
            last.value = last.value.slice(0, -matches[0].length)
            const block = matches[0].slice(1)
            if (last.value === "") {
              // the block is the element above the line with the id
              let idx = (index ?? 1) - 1
              while (idx >= 0) {
                const element = parent?.children.at(idx)
                if (!element) break
                if (element.type !== "element") {
                  idx -= 1
                } else {
                  if (!(block in blocks)) {
                    element.properties = { ...element.properties, id: block }
                    blocks[block] = element
                  } else twice(block)
                  return
                }
              }
            } else if (!(block in blocks)) {
              node.properties = { ...node.properties, id: block }
              blocks[block] = node
            } else twice(block)
          }
        }
      }
    })
    file.data.htmlAst = tree
  }
}

/** an image whose source is a YouTube video or playlist is the embedded player */
export function rehypeYouTube() {
  return (tree: Hast) => {
    visit(tree, "element", (node) => {
      if (node.tagName !== "img" || typeof node.properties.src !== "string") return
      const match = node.properties.src.match(ytLinkRegex)
      const videoId = match && match[2].length == 11 ? match[2] : null
      const playlistId = node.properties.src.match(ytPlaylistLinkRegex)?.[1]
      if (!videoId && !playlistId) return
      node.tagName = "iframe"
      node.properties = {
        class: "external-embed youtube",
        allow: "fullscreen",
        frameborder: 0,
        width: "600px",
        src: videoId
          ? `https://www.youtube.com/embed/${videoId}${playlistId ? `?list=${playlistId}` : ""}`
          : `https://www.youtube.com/embed/videoseries?list=${playlistId}`,
      }
    })
  }
}
