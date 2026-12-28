/**
 * Math: `$…$`, `$$…$$` and ```typst fences, rendered at build time by a chain of engines, ported
 * from Quartz's `Latex` (`quartz/plugins/transformers/latex.ts`). `remark-math` is a syntax
 * extension, so math is parsed with the rest of the markdown and before the wikilinks are
 * looked for in the text: `$[[a,b]]$` stays math.
 *
 * With more than one engine, each formula is rendered by the first that can: Typst is tried per
 * formula (it fails loudly on LaTeX), and KaTeX or MathJax takes what Typst did not. A page pins
 * itself to one engine with `math:` (or `mathEngine:`) in its frontmatter; a ```typst fence is
 * always Typst.
 */
// @ts-expect-error: the package has no types
import rehypeTypst from "@myriaddreamin/rehype-typst"
import type { Element, ElementContent, Root } from "hast"
import type { KatexOptions } from "katex"
import type { Code, Root as MdRoot } from "mdast"
import rehypeKatex from "rehype-katex"
import rehypeMathjax from "rehype-mathjax/svg"
import { SKIP, visit } from "unist-util-visit"
import { VFile } from "vfile"
import { useFeature } from "./data"
import type { LinkContext } from "./links"
import {
  expandMacros,
  katexMacros,
  linkDefinitions,
  mathjaxMacros,
  noMacros,
  type Macros,
} from "./macros"

export type MathEngine = "katex" | "mathjax" | "typst"

export interface MathOptions {
  /** the engines tried in order (default KaTeX) */
  engines: MathEngine[]
  katexOptions?: Omit<KatexOptions, "macros" | "output">
  /** the vault's own (default none); symbols link to their definitions if `links` is given */
  macros?: Macros
  links?: LinkContext
  /** log each note that uses more than one engine */
  warnOnMixed?: boolean
}

/** a flashcard's gap within a formula (Q-ADR-0013): marked for `../items.ts`, and looks like no more
 * than what it holds */
const clozeMacro = { "\\cloze": "\\htmlData{gap=1}{#1}" }
const trust = ({ command }: { command: string }) => command === "\\htmlData"

type Transformer = (tree: Root, file: VFile) => void | Promise<void>

const engineAliases: Record<string, MathEngine> = {
  katex: "katex",
  latex: "katex",
  tex: "katex",
  mathjax: "mathjax",
  typst: "typst",
  wypst: "typst",
}

/** `math: katex` → `["katex"]`; a site's `math` option, one engine or a list */
export function mathEngines(value: unknown): MathEngine[] {
  const list = Array.isArray(value) ? value : [value ?? "katex"]
  const engines = list.map((v) => engineAliases[String(v).trim().toLowerCase()])
  if (engines.some((e) => e === undefined)) throw new Error(`unknown math engine in ${value}`)
  return engines
}

export function chainFor(
  frontmatter: Record<string, unknown> | undefined,
  configured: MathEngine[],
) {
  const declared = frontmatter?.math ?? frontmatter?.mathEngine
  if (typeof declared !== "string") return configured
  const key = declared.trim().toLowerCase()
  if (key === "auto" || key === "mixed") return configured
  const pinned = engineAliases[key]
  return pinned ? [pinned] : configured
}

/** Typst never spells an operator as a backslash command; LaTeX almost always does */
export function looksLikeLatex(src: string): boolean {
  return /\\[a-zA-Z]/.test(src)
}

const typstFenceClass = "typst-fence"

function classesOf(node: Element): string[] {
  const className = node.properties?.className
  return Array.isArray(className) ? (className as string[]) : []
}

/** a ```typst fence to display math, marked so that it is held to Typst */
export function remarkTypstFences() {
  return (tree: MdRoot) => {
    visit(tree, "code", (node: Code, index, parent) => {
      if (node.lang !== "typst" || !parent || index === undefined) return
      parent.children[index] = {
        type: "math",
        value: node.value,
        data: {
          hName: "pre",
          hChildren: [
            {
              type: "element",
              tagName: "code",
              properties: { className: ["language-math", "math-display", typstFenceClass] },
              children: [{ type: "text", value: node.value }],
            },
          ],
        },
      }
    })
  }
}

interface MathTarget {
  scope: Element
  parent: Root | Element
  code: Element
  display: boolean
  fence: boolean
}

function collectMath(tree: Root): MathTarget[] {
  const targets: MathTarget[] = []
  visit(tree, "element", (node: Element, _index, parent) => {
    if (!parent || (parent.type !== "root" && parent.type !== "element")) return
    if (node.tagName === "pre") {
      const code = node.children.find(
        (child): child is Element => child.type === "element" && child.tagName === "code",
      )
      if (!code || !classesOf(code).includes("language-math")) return
      targets.push({
        scope: node,
        parent,
        code,
        display: true,
        fence: classesOf(code).includes(typstFenceClass),
      })
      return SKIP
    }
    if (node.tagName === "code" && classesOf(node).includes("language-math")) {
      targets.push({
        scope: node,
        parent,
        code: node,
        display: classesOf(node).includes("math-display"),
        fence: classesOf(node).includes(typstFenceClass),
      })
    }
  })
  return targets
}

function sourceOf(code: Element): string {
  let source = ""
  visit(code, "text", (node) => {
    source += node.value
  })
  return source
}

function replaceScope(target: MathTarget, replacement: ElementContent[]) {
  const index = target.parent.children.indexOf(target.scope)
  if (index === -1) return
  target.parent.children.splice(index, 1, ...replacement)
}

/** one formula with Typst, alone, so that a failure takes nothing else with it */
async function renderWithTypst(
  target: MathTarget,
  transform: Transformer,
  preamble: string,
): Promise<ElementContent[] | null> {
  const scope = preamble ? structuredClone(target.scope) : target.scope
  if (preamble)
    visit(scope, "text", (node) => {
      node.value = `${preamble}\n${node.value}`
    })
  const isolated: Root = { type: "root", children: [scope] }
  // a rejected compile is routine here (it identifies LaTeX), but the compiler prints it
  const consoleError = console.error
  console.error = () => {}
  try {
    await transform(isolated, new VFile({ path: "math" }))
  } catch {
    return null
  } finally {
    console.error = consoleError
  }
  const rendered = isolated.children as ElementContent[]
  if (rendered.length === 1 && rendered[0] === scope) return null
  if (rendered.some((n) => n.type === "element" && classesOf(n).includes("typst-error"))) {
    return null
  }
  return rendered
}

/** a formula with its gaps, which its page does not say (`../anki.ts`) */
export const gappedSource = (node: Element) =>
  (node.data as { gapped?: string } | undefined)?.gapped

/** the formulas in holders that have what they were written as, for copying (`client/copySource.ts`) */
function withSource(targets: MathTarget[], sourceOfTarget: (target: MathTarget) => string) {
  const holders = targets.map((target) => {
    const gapped = sourceOfTarget(target)
    const dataTex = gapped.replace(/\\cloze(?![a-zA-Z])\s*/g, "")
    const holder: Element = {
      ...{ type: "element", tagName: "span", properties: {} },
      children: [target.scope],
    }
    replaceScope(target, [holder])
    return { holder, dataTex, gapped, parent: target.parent }
  })
  return () => {
    for (const { holder, dataTex, gapped, parent } of holders) {
      const [first] = holder.children
      if (first?.type === "element" && !classesOf(first).includes("katex-error")) {
        first.properties.dataTex = dataTex
        if (gapped !== dataTex) first.data = { ...first.data, gapped } as Element["data"]
      }
      parent.children.splice(parent.children.indexOf(holder), 1, ...holder.children)
    }
  }
}

function mathError(target: MathTarget, source: string): ElementContent {
  return {
    type: "element",
    tagName: target.display ? "pre" : "span",
    properties: { className: ["math-error"], title: "Typst could not render this formula" },
    children: [{ type: "text", value: source }],
  }
}

/** rehype-typst's layout `style` on display math replaced by a class */
function tidyTypstOutput(tree: Root) {
  visit(tree, "element", (node: Element) => {
    if (node.tagName !== "svg" || !classesOf(node).includes("typst-doc")) return
    const style = String(node.properties?.style ?? "").replace(/\s/g, "")
    if (!style.includes("display:block")) return
    node.properties.className = [...classesOf(node), "typst-display"]
    delete node.properties.style
  })
}

function hasClass(tree: Root, name: string): boolean {
  let found = false
  visit(tree, "element", (node: Element) => {
    if (found) return SKIP
    if (classesOf(node).includes(name)) found = true
  })
  return found
}

export function rehypeMath(opts: MathOptions) {
  const warnOnMixed = opts.warnOnMixed ?? true
  const { tex, typst: preamble } = opts.macros ?? noMacros
  const texMacros = katexMacros(tex, Boolean(opts.links))
  // built on first use: the Typst compiler is expensive and most pages never need it
  const renderers: Partial<Record<MathEngine, Transformer>> = {}
  const rendererFor = (engine: MathEngine): Transformer =>
    (renderers[engine] ??= {
      // KaTeX's macros (`\newcommand`, `\gdef`) hold from one formula to the next on a page;
      // a fresh table per page keeps them from leaking into the next page (Quartz shares one
      // table per worker thread, so there they leak in an order that depends on the build)
      katex: (): Transformer => (tree, file) =>
        (
          rehypeKatex({
            output: "html",
            macros: { ...texMacros, ...clozeMacro },
            trust,
            ...(opts.katexOptions ?? {}),
          }) as Transformer
        )(tree, file),
      typst: () => rehypeTypst({}) as Transformer,
      mathjax: () =>
        // the types leave out MathJax's own option
        rehypeMathjax({
          tex: { macros: { ...mathjaxMacros(tex), cloze: ["\\class{gap}{#1}", 1] } } as object,
        }) as Transformer,
    }[engine]())

  return () => async (tree: Root, file: VFile) => {
    const chain = chainFor(file.data.frontmatter, opts.engines)
    const targets = collectMath(tree)
    if (targets.length === 0) return

    const lastResort = chain.find((engine) => engine !== "typst")
    let typstCount = 0
    let lastResortCount = 0
    const typstTargets = chain.includes("typst") ? targets : targets.filter((t) => t.fence)
    if (typstTargets.length > 0) {
      const transform = rendererFor("typst")
      for (const target of typstTargets) {
        const source = sourceOf(target.code)
        if (!target.fence && lastResort && looksLikeLatex(source)) {
          lastResortCount++
          continue
        }
        const rendered = await renderWithTypst(target, transform, preamble)
        if (rendered) {
          const [svg] = rendered
          if (svg.type === "element") svg.properties.dataTypst = source.trim()
          replaceScope(target, rendered)
          typstCount++
        } else if (target.fence || !lastResort) {
          replaceScope(target, [mathError(target, source)])
        } else {
          lastResortCount++
        }
      }
      tidyTypstOutput(tree)
      if (typstCount > 0) useFeature(file.data, "typst")
    }

    if (lastResort) {
      const rest = targets.filter(({ parent, scope }) =>
        (parent.children as ElementContent[]).includes(scope),
      )
      const keepSource = withSource(rest, ({ code }) => expandMacros(sourceOf(code).trim(), tex))
      await rendererFor(lastResort)(tree, file)
      keepSource()
      if (opts.links) linkDefinitions(tree, file.data.slug ?? "", tex, opts.links)
      if (typstCount < targets.length) useFeature(file.data, lastResort)
    }
    if (hasClass(tree, "katex-error")) file.message("KaTeX could not render a formula")
    if (hasClass(tree, "math-error")) file.message("Typst could not render a formula")

    if (warnOnMixed && typstCount > 0 && lastResortCount > 0) {
      console.warn(
        `Mixed math in ${file.data.relativePath}: ${typstCount} formula(s) rendered with Typst, ` +
          `${lastResortCount} with ${lastResort}`,
      )
    }
  }
}
