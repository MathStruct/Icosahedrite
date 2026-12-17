/**
 * The markdown pipeline: a note's body to HTML, with every internal link resolved against the
 * whole vault and written root-relative (Q-SPEC-001 §4.5). A3 covers wikilinks, GFM and links;
 * the rest of the syntax of Q-SPEC-001 §3 arrives with A4.
 *
 * Wikilinks follow Quartz's `ObsidianFlavoredMarkdown` (`quartz/plugins/transformers/ofm.ts`)
 * and links its `CrawlLinks` with "shortest" resolution and pretty links
 * (`quartz/plugins/transformers/links.ts`).
 */
import type { Element, ElementContent, Root as Hast } from "hast"
import { toHtml } from "hast-util-to-html"
import isAbsoluteUrl from "is-absolute-url"
import type { PhrasingContent, Root as Mdast } from "mdast"
import { findAndReplace } from "mdast-util-find-and-replace"
import remarkGfm from "remark-gfm"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { unified } from "unified"
import { visit } from "unist-util-visit"
import { rootRelative, slugifyFilePath, splitAnchor, type SlugIndex } from "./path"

export interface RenderContext {
  index: SlugIndex
  /** the site's base path, `""` or `/path` */
  base: string
}

export interface Rendered {
  html: string
  /** root-relative targets of the note's internal links and resources, without anchors */
  links: string[]
}

const externalLinkRegex = /^https?:\/\//i
export const wikilinkRegex = /!?\[\[([^\[\]\|\#\\]+)?(#+[^\[\]\|\#\\]+)?(\\?\|[^\[\]\#]*)?\]\]/g
const tableRegex = /^\|([^\n])+\|\n(\|)( ?:?-{3,}:? ?\|)+\n(\|([^\n])+\|\n?)+/gm
const tableWikilinkRegex = /(!?\[\[[^\]]*?\]\]|\[\^[^\]]*?\])/g
const imageEmbedRegex = /^(?<alt>(?!^\d*x?\d*$).*?)?(\|?\s*?(?<width>\d+)(x(?<height>\d+))?)?$/
const imageExtensions = [".png", ".jpg", ".jpeg", ".gif", ".bmp", ".svg", ".webp"]

/**
 * Wikilinks normalised before parsing (Quartz's `textTransform`): pipes and anchors escaped in
 * tables, a label with math or code turned into a markdown link so that its label is parsed.
 */
export function normaliseWikilinks(src: string): string {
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

/** wikilinks in the text to links and images; their targets are resolved with the others */
function remarkWikilinks() {
  return (tree: Mdast) => {
    findAndReplace(tree, [
      wikilinkRegex,
      (value: string, rawFp?: string, rawHeader?: string, rawAlias?: string) => {
        const fp = rawFp?.trim() ?? ""
        const anchor = rawHeader?.trim() ?? ""
        const alias = rawAlias?.slice(1).trim()
        if (value.startsWith("!")) {
          const ext = (fp.match(/\.[^./]+$/)?.[0] ?? "").toLowerCase()
          if (imageExtensions.includes(ext)) {
            const match = imageEmbedRegex.exec(alias ?? "")
            return {
              type: "image",
              url: slugifyFilePath(fp),
              data: {
                hProperties: {
                  width: match?.groups?.width ?? "auto",
                  height: match?.groups?.height ?? "auto",
                  alt: match?.groups?.alt ?? "",
                },
              },
            } as PhrasingContent
          }
          // other embeds (transclusion, video, PDF) arrive with A4; until then a link
        }
        return {
          type: "link",
          url: fp + anchor,
          children: [{ type: "text", value: alias ?? fp }],
        } as PhrasingContent
      },
    ])
  }
}

function isInternal(href: string): boolean {
  return !(isAbsoluteUrl(href, { httpOnly: false }) || href.startsWith("#"))
}

function basename(s: string): string {
  return s.replace(/\/+$/, "").split("/").at(-1) ?? s
}

/** every internal `href` and `src` resolved and written root-relative (Quartz's CrawlLinks) */
function rehypeLinks(slug: string, ctx: RenderContext, links: Set<string>) {
  return () => (tree: Hast) => {
    visit(tree, "element", (node: Element) => {
      const props = node.properties
      if (node.tagName === "a" && typeof props.href === "string") {
        const href = props.href
        const classes = [...((props.className as string[] | undefined) ?? [])]
        classes.push(isAbsoluteUrl(href, { httpOnly: false }) ? "external" : "internal")
        const only = node.children.length === 1 ? node.children[0] : undefined
        if (only?.type === "text" && only.value !== href) classes.push("alias")
        props.className = classes
        if (isInternal(href)) {
          props.href = rootRelative(slug, href, ctx.index, ctx.base)
          links.add(props.href.split("#")[0])
          // pretty links: a label that is a path shows only its last segment
          if (only?.type === "text" && !only.value.startsWith("#")) {
            ;(only as ElementContent & { value: string }).value = basename(only.value)
          }
        }
      }
      if (
        ["img", "video", "audio", "iframe"].includes(node.tagName) &&
        typeof props.src === "string" &&
        !isAbsoluteUrl(props.src, { httpOnly: false })
      ) {
        props.src = rootRelative(slug, props.src, ctx.index, ctx.base)
        links.add(props.src.split("#")[0])
      }
    })
  }
}

export async function renderMarkdown(
  slug: string,
  body: string,
  ctx: RenderContext,
): Promise<Rendered> {
  const links = new Set<string>()
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkWikilinks)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeLinks(slug, ctx, links))
  const tree = (await processor.run(processor.parse(normaliseWikilinks(body)))) as Hast
  return { html: toHtml(tree, { allowDangerousHtml: true }), links: [...links] }
}
