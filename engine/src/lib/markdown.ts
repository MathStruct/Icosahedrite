/**
 * The markdown pipeline: a note's body to an HTML tree, with what the page needs to know about
 * it (table of contents, description, tags, links, translations, the features it uses), the
 * syntax of Q-SPEC-001 §3. The steps are ported from the transformers of Quartz's preset
 * (`mathstruct/config.ts`) and run in the same order, so that a note renders as it does today:
 *
 * - before parsing: comments, callout titles, wikilinks (`ofmText`);
 * - markdown: the title heading, TikZ, examples, tabs, wikilinks and embeds, highlights, arrows, tags,
 *   video embeds, theorems, program cards, callouts, Mermaid, GFM and smart quotes, the table of contents, ```typst
 *   fences; math is a syntax extension, parsed with the rest, so `$[[a,b]]$` stays math;
 * - HTML: syntax highlighting, raw HTML, block ids, YouTube, Mermaid, heading ids and anchors,
 *   links (root-relative, Q-SPEC-001 §4.5), translations, citations, the count of theorems, items, the words around links, the
 *   description, the list of the notation, math.
 *
 * Embeds of notes are expanded afterwards (`transformers/transclude.ts`), once every note is
 * rendered. Every internal link is resolved against the whole vault (`transformers/links.ts`).
 */
import type { Element, Root as Hast } from "hast"
import { toHtml } from "hast-util-to-html"
import rehypeAutolinkHeadings from "rehype-autolink-headings"
import rehypePrettyCode from "rehype-pretty-code"
import rehypeRaw from "rehype-raw"
import rehypeSlug from "rehype-slug"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import remarkSmartypants from "remark-smartypants"
import { unified, type Processor } from "unified"
import { visit } from "unist-util-visit"
import { VFile } from "vfile"
import type { Bibliography } from "./bibliography"
import { slugIndex, type SlugIndex } from "./path"
import type { Programs } from "./programs"
import { rehypeReferences } from "./references"
import { rehypeCitations } from "./transformers/citations"
import { rehypeCodeContrast } from "./transformers/codeContrast"
import { useFeature, type Feature, type TocEntry } from "./transformers/data"
import { rehypeItems, type NoteItems } from "./transformers/items"
import { rehypeLinkContexts } from "./transformers/linkContexts"
import { remarkCards } from "./cards"
import { rehypeLinks } from "./transformers/links"
import { katexMacros, noMacros, rehypeNotation, type Macros } from "./transformers/macros"
import { rehypeMath, remarkTypstFences, type MathEngine } from "./transformers/math"
import {
  headingAnchor,
  rehypeDescription,
  rehypeTableContainers,
  remarkDropTitleHeading,
  remarkTableOfContents,
} from "./transformers/notes"
import {
  ofmText,
  rehypeBlockReferences,
  rehypeYouTube,
  remarkCallouts,
  remarkOfm,
  remarkVideoEmbed,
} from "./transformers/ofm"
import { rehypeMermaid, remarkMermaid } from "./transformers/mermaid"
import { colorOf } from "./look"
import type { Colors } from "./site"
import { remarkExamples, type ExampleContext } from "./transformers/examples"
import { remarkPrograms } from "./transformers/programs"
import { remarkTabs } from "./transformers/tabs"
import {
  rehypeTheoremNames,
  rehypeTheorems,
  remarkTheorems,
  type Theorem,
} from "./transformers/theorems"
import { remarkTikz } from "./transformers/tikz"
import { rehypeBlockIds } from "./transformers/transclude"
import { rehypeTranslations } from "./transformers/translations"

export interface RenderContext {
  index: SlugIndex
  /** the site's base path, `""` or `/path` */
  base: string
  /** every slug of the build (default: those of `index`) */
  slugs?: ReadonlySet<string>
  /** the site's language, for "Theorem" and the like (default English) */
  locale?: string
  /** the math engines, tried in order (default KaTeX) */
  math?: MathEngine[]
  /** the vault's (default none) */
  macros?: Macros
  /** the works that notes cite (default none) */
  bibliography?: Bibliography
  /** the modules for program cards (default none) */
  programs?: Programs
  /** the site's own, which TikZ diagrams have in the dark theme (default none) */
  colors?: Colors
  /** where rendered TikZ diagrams are cached (default `.tikz-cache` in the working directory) */
  tikzCache?: string
  /** how the examples of the notes are run (default: they are not) */
  examples?: ExampleContext
}

export interface NoteInput {
  slug: string
  /** path in the vault, with `/` */
  file: string
  frontmatter: Record<string, unknown> & { title: string; tags?: string[] }
  body: string
}

export interface RenderedNote {
  tree: Hast
  /** the title after the pipeline (a translation's loses its language suffix) */
  title: string
  frontmatter: NoteInput["frontmatter"]
  /** tags from the frontmatter and the text, as slugs */
  tags: string[]
  toc: TocEntry[]
  description: string
  text: string
  /** root-relative targets of the note's internal links and resources, without anchors */
  links: string[]
  /** the words around the note's links, as HTML, by the slug linked to */
  linkContexts: Record<string, string>
  blocks: Record<string, Element>
  /** the theorems with an id, by it */
  theorems: Record<string, Theorem>
  /** the keys of the works it cites */
  citations: string[]
  /** what a learner can be asked */
  items?: NoteItems
  features: Feature[]
  translation?: { lang: string; original?: string }
  translations?: Record<string, string>
  /** problems to report (math or a diagram that did not render, an id used twice) */
  messages: string[]
}

/** code blocks, highlighted or not, and highlighted code in the text, which needs only the style */
function rehypeCodeFeature() {
  return (tree: Hast, file: VFile) => {
    visit(tree, "element", (node) => {
      if (node.tagName === "pre") useFeature(file.data, "code")
      if (node.tagName === "code" && node.properties.dataLanguage) {
        useFeature(file.data, "highlighting")
      }
    })
  }
}

export function createPipeline(ctx: RenderContext): Processor<any, any, any, any, any> {
  const engines = ctx.math ?? ["katex"]
  const { macros = noMacros, index, base, colors = {} } = ctx
  const palette = {
    foreground: colorOf(colors, "strong", "dark"),
    background: colorOf(colors, "background", "dark"),
  }
  const locale = ctx.locale ?? "en"
  const plainMacros = katexMacros(macros.tex)
  const slugs = ctx.slugs ?? new Set([...ctx.index.values()].flat())
  return (
    unified()
      .use(remarkParse)
      .use(remarkDropTitleHeading)
      .use(remarkTikz({ cacheDir: ctx.tikzCache ?? ".tikz-cache", palette }))
      .use(ctx.examples ? remarkExamples(ctx.examples) : () => {})
      .use(remarkTabs)
      .use(remarkCards)
      .use(remarkOfm)
      .use(remarkVideoEmbed)
      .use(remarkTheorems)
      .use(remarkPrograms({ programs: ctx.programs ?? new Map(), base }))
      .use(remarkCallouts)
      .use(remarkMermaid)
      .use(remarkGfm)
      .use(remarkSmartypants)
      .use(remarkTableOfContents)
      .use(remarkMath)
      .use(remarkTypstFences)
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(rehypePrettyCode, {
        theme: { light: "github-light", dark: "github-dark" },
        keepBackground: false,
      })
      .use(rehypeCodeContrast)
      .use(rehypeRaw)
      .use(rehypeBlockReferences)
      .use(rehypeYouTube)
      .use(rehypeSlug)
      .use(rehypeAutolinkHeadings, headingAnchor)
      .use(rehypeLinks({ index: ctx.index, base: ctx.base }))
      .use(rehypeTranslations(slugs, ctx.base))
      .use(rehypeCitations({ bibliography: ctx.bibliography ?? new Map(), locale, base }))
      .use(rehypeReferences)
      .use(rehypeTheorems({ engines, locale, macros: plainMacros }))
      .use(rehypeItems)
      .use(rehypeBlockIds)
      .use(rehypeLinkContexts(engines, plainMacros))
      .use(rehypeDescription)
      .use(rehypeNotation({ macros, engines, locale, index, base }))
      .use(
        rehypeMath({
          engines,
          macros,
          links: { index, base },
          katexOptions: { throwOnError: false, strict: false },
        }),
      )
      .use(rehypeTheoremNames)
      .use(rehypeTableContainers)
      // after the text for search is taken, which has a diagram as it is written
      .use(rehypeMermaid)
      // last: what was a <pre> for formulas and diagrams is none any more
      .use(rehypeCodeFeature) as any
  )
}

export async function renderNote(
  pipeline: Processor<any, any, any, any, any>,
  note: NoteInput,
): Promise<RenderedNote> {
  const frontmatter = structuredClone(note.frontmatter)
  const file = new VFile({ path: note.file, value: ofmText(note.body) })
  file.data.slug = note.slug
  file.data.relativePath = note.file
  file.data.frontmatter = frontmatter
  const tree = (await pipeline.run(pipeline.parse(file), file)) as Hast
  return {
    tree,
    title: frontmatter.title,
    frontmatter,
    tags: frontmatter.tags ?? [],
    toc: file.data.toc ?? [],
    description: file.data.description ?? "",
    text: file.data.text ?? "",
    links: file.data.links ?? [],
    linkContexts: file.data.linkContexts ?? {},
    blocks: file.data.blocks ?? {},
    theorems: file.data.theorems ?? {},
    citations: file.data.citations ?? [],
    items: file.data.items,
    features: [...(file.data.features ?? [])].sort(),
    translation: file.data.translation,
    translations: file.data.translations,
    messages: file.messages.map((m) => m.reason),
  }
}

export function toHtmlString(tree: Hast): string {
  return toHtml(tree, { allowDangerousHtml: true })
}

/** one note alone, for tests: its HTML and links */
export async function renderMarkdown(
  slug: string,
  body: string,
  ctx: RenderContext,
  frontmatter: Record<string, unknown> = {},
): Promise<RenderedNote & { html: string }> {
  const title = String(frontmatter.title ?? slug.split("/").at(-1))
  const rendered = await renderNote(createPipeline(ctx), {
    slug,
    file: slug + ".md",
    frontmatter: { ...frontmatter, title },
    body,
  })
  return { ...rendered, html: toHtmlString(rendered.tree) }
}

export { slugIndex }
