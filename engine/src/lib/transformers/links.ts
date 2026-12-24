/**
 * Every internal `href` and `src` resolved against the whole vault and written root-relative
 * (Q-SPEC-001 §4.5), ported from Quartz's `CrawlLinks` with "shortest" resolution and pretty
 * links (`quartz/plugins/transformers/links.ts`): the target is the one Quartz links to; only
 * the way it is written differs.
 */
import type { Element, ElementContent, Root as Hast } from "hast"
import isAbsoluteUrl from "is-absolute-url"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { rootRelative, type SlugIndex } from "../path"

export interface LinkContext {
  index: SlugIndex
  /** the site's base path, `""` or `/path` */
  base: string
}

const externalIcon: Element = {
  type: "element",
  tagName: "svg",
  properties: {
    "aria-hidden": "true",
    class: "external-icon",
    style: "max-width:0.8em;max-height:0.8em",
    viewBox: "0 0 512 512",
  },
  children: [
    {
      type: "element",
      tagName: "path",
      properties: {
        d: "M320 0H288V64h32 82.7L201.4 265.4 178.7 288 224 333.3l22.6-22.6L448 109.3V192v32h64V192 32 0H480 320zM32 32H0V64 480v32H32 456h32V480 352 320H424v32 96H64V96h96 32V32H160 32z",
      },
      children: [],
    },
  ],
}

function basename(s: string): string {
  return s.replace(/\/+$/, "").split("/").at(-1) ?? s
}

/** the full slug of a root-relative URL: `/S/a/` → `a/index`, `/S/a/b#h` → `a/b` */
export function slugOfUrl(url: string, base: string): string {
  let p = url.split("#")[0]
  if (base && p.startsWith(base)) p = p.slice(base.length)
  p = p.replace(/^\/+/, "")
  if (p === "" || p.endsWith("/")) p += "index"
  return p
}

/**
 * C23: `<lean:Nat.add_comm>` or `[](lean:Nat.add_comm)` is a badge that leads to the declaration in
 * Mathlib's documentation, which finds the file it is in; `[text](lean:…)` a link to it.
 */
function leanLink(node: Element, name: string) {
  const text = node.children.length === 1 && node.children[0]
  const badge =
    !node.children.length || (text && text.type === "text" && text.value.startsWith("lean:"))
  if (badge) node.children = [{ type: "text", value: "Lean" }]
  node.properties = {
    href: `https://leanprover-community.github.io/mathlib4_docs/find/?pattern=${encodeURIComponent(name)}#doc`,
    title: name,
    className: badge ? ["external", "lean"] : ["external"],
  }
}

export function rehypeLinks(ctx: LinkContext) {
  return () => (tree: Hast, file: VFile) => {
    const slug = file.data.slug!
    const links = new Set<string>()
    visit(tree, "element", (node: Element) => {
      const props = node.properties
      if (node.tagName === "a" && typeof props.href === "string") {
        const href = props.href
        if (href.startsWith("lean:")) return leanLink(node, decodeURIComponent(href.slice(5)))
        const classes = [...((props.className as string[] | undefined) ?? [])]
        const external = isAbsoluteUrl(href, { httpOnly: false })
        classes.push(external ? "external" : "internal")
        if (external) node.children.push(structuredClone(externalIcon))
        const only = node.children.length === 1 ? node.children[0] : undefined
        if (only?.type === "text" && only.value !== href) classes.push("alias")
        props.className = classes
        if (!external && !href.startsWith("#")) {
          props.href = rootRelative(slug, href, ctx.index, ctx.base)
          links.add(props.href.split("#")[0])
          props["data-slug"] = slugOfUrl(props.href, ctx.base)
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
    file.data.links = [...links]
  }
}
