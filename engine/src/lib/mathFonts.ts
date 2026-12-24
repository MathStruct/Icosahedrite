/**
 * KaTeX's fonts cut to what a site's formulas show (C17), one subset for all its pages. The files
 * are named by their content, so that a browser that has an earlier one asks for the new one.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import type { Element, Nodes, Root } from "hast"
import subsetFont from "subset-font"
import { visit, SKIP } from "unist-util-visit"

/** adds the characters of a page's formulas to `found` */
export function mathCharacters(tree: Root, found: Set<string>): void {
  const take = (node: Nodes) => {
    if (node.type === "text") for (const c of node.value) found.add(c)
    else if ("children" in node) node.children.forEach(take)
  }
  visit(tree, "element", (node: Element) => {
    const { className } = node.properties
    if (!Array.isArray(className) || !className.includes("katex")) return
    take(node)
    return SKIP
  })
}

/** as `unicode-range` has it: `U+28-2B,U+3B1` */
export function unicodeRange(characters: Iterable<string>): string {
  const ranges: [number, number][] = []
  for (const code of [...characters].map((c) => c.codePointAt(0)!).sort((a, b) => a - b)) {
    const last = ranges.at(-1)
    if (last && code <= last[1] + 1) last[1] = code
    else ranges.push([code, code])
  }
  const hex = (n: number) => n.toString(16).toUpperCase()
  return ranges.map(([a, b]) => `U+${hex(a)}${a === b ? "" : `-${hex(b)}`}`).join(",")
}

/** KaTeX's stylesheet with its fonts cut to `characters`, which are written to `dir`; the
 * characters are named, so that another site's fonts can stand beside them (`client/pageContent.ts`) */
export async function subsetMathFonts(
  css: string,
  stylesheet: string,
  characters: ReadonlySet<string>,
  dir: string,
): Promise<string> {
  // a browser takes the height of a line from the first font that has the space
  const text = [...new Set([" ", ...characters])].sort().join("")
  const from = path.dirname(stylesheet)
  await mkdir(dir, { recursive: true })
  const urls = [...new Set(Array.from(css.matchAll(/url\((fonts\/[^)]*\.woff2)\)/g), (m) => m[1]))]
  for (const url of urls) {
    const cut = await subsetFont(await readFile(path.join(from, url)), text, {
      targetFormat: "woff2",
    })
    const file = path.join(dir, path.basename(url))
    await writeFile(file, cut)
    css = css.replaceAll(`url(${url})`, `url(${path.relative(from, file)})`)
  }
  return css.replaceAll("@font-face{", `@font-face{unicode-range:${unicodeRange(text)};`)
}
