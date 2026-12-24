/**
 * ```tikz fences (the TikZJax format: `\usepackage` lines, then `\begin{document}` …
 * `\end{document}`) to inline SVG at build time with node-tikzjax, ported from Quartz's `TikZ`
 * (`quartz/plugins/transformers/tikz.ts`). Each SVG is cached by the hash of its source in the
 * site's `.tikz-cache/` (committed, so a build only renders new diagrams), and emitted twice: as
 * drawn and with its colours remapped for dark mode; the stylesheet shows the one that fits.
 */
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import type { Code, Root } from "mdast"
import * as tikzjax from "node-tikzjax"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { useFeature } from "./data"
import { darkVariant, type DarkPalette } from "./tikzTheme"

// CommonJS interop: the default export may be nested under `.default`
const tex2svg: (src: string, o?: object) => Promise<string> =
  (tikzjax as any).default?.default ?? (tikzjax as any).default ?? (tikzjax as any)

export interface TikzOptions {
  cacheDir: string
  /** the dark theme's text and background colours */
  palette: DarkPalette
}

/** the fonts the diagrams in `html` name */
export const tikzFontsOf = (html: string): string[] =>
  [...html.matchAll(/<text\b[^>]*\sfont-family="([^"]+)"/g)].map(([, name]) => name)

/** `styles/tikz-fonts/fonts.css` with the rules of the fonts `used` alone */
export const usedTikzFonts = (css: string, used: ReadonlySet<string>): string =>
  css.replace(/@font-face\s*\{\s*font-family:\s*([^;\s]+);[^}]*\}\n?/g, (rule, name) =>
    used.has(name) ? rule : "",
  )

// node-tikzjax must not run concurrently within one process
let queue: Promise<unknown> = Promise.resolve()
function serialize<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task)
  queue = next.catch(() => {})
  return next
}

function splitSource(src: string): { preamble: string; body: string } {
  const preamble: string[] = []
  const body: string[] = []
  let inDoc = false
  for (const line of src.split("\n")) {
    if (!inDoc && !line.includes("\\begin{document}")) preamble.push(line)
    else {
      inDoc = true
      body.push(line)
    }
  }
  if (!inDoc) {
    return {
      preamble: preamble.filter((l) => l.trim().startsWith("\\use")).join("\n"),
      body: `\\begin{document}\n${src}\n\\end{document}`,
    }
  }
  return { preamble: preamble.join("\n"), body: body.join("\n") }
}

async function render(src: string, cacheDir: string): Promise<string> {
  const hash = createHash("sha256").update(src).digest("hex")
  const cachePath = path.join(cacheDir, `${hash}.svg`)
  if (fs.existsSync(cachePath)) return fs.readFileSync(cachePath, "utf8")
  const { preamble, body } = splitSource(src)
  const svg = await serialize(() =>
    tex2svg(body, {
      showConsole: false,
      texPackages: { amssymb: "", amstext: "" },
      addToPreamble: preamble,
      embedFontCss: false,
    }),
  )
  fs.mkdirSync(cacheDir, { recursive: true })
  fs.writeFileSync(cachePath, svg)
  return svg
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")

export function remarkTikz(opts: TikzOptions) {
  return () => async (tree: Root, file: VFile) => {
    const jobs: Promise<void>[] = []
    visit(tree, "code", (node: Code, index, parent) => {
      if (node.lang !== "tikz" || !parent || index === undefined) return
      useFeature(file.data, "tikz")
      const job = render(node.value, opts.cacheDir)
        .then((svg) => {
          parent.children[index] = {
            type: "html",
            value:
              `<figure class="tikz" data-tikz="${escape(node.value).replace(/"/g, "&quot;").replace(/\n/g, "&#10;")}">` +
              svg.replace(/<svg\b/, '<svg class="tikz-light"') +
              darkVariant(svg, opts.palette).replace(/<svg\b/, '<svg class="tikz-dark"') +
              `</figure>`,
          }
        })
        .catch((err) => {
          file.message(`TikZ could not render a diagram: ${String(err).slice(0, 200)}`)
          parent.children[index] = {
            type: "html",
            value: `<pre class="tikz-error"><code>${escape(node.value)}</code></pre>`,
          }
        })
      jobs.push(job)
    })
    await Promise.all(jobs)
  }
}
