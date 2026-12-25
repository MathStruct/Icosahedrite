/**
 * The picture that a shared link shows (C14): the page's title with its first diagram or formula.
 * The letters are outlines from the site's own font and MathJax's, so that the picture does not
 * depend on the fonts of the machine that builds it.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import type { Element, Root } from "hast"
import { toHtml } from "hast-util-to-html"
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js"
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js"
import { TeX } from "mathjax-full/js/input/tex.js"
import { AllPackages } from "mathjax-full/js/input/tex/AllPackages.js"
import { mathjax } from "mathjax-full/js/mathjax.js"
import { SVG } from "mathjax-full/js/output/svg.js"
import opentype from "opentype.js"
import sharp from "sharp"
import subsetFont from "subset-font"
import { EXIT, visit } from "unist-util-visit"
import { unescapeHTML } from "./escape"
import { colorOf } from "./look"
import { engineRoot, type Colors, type SiteConfig } from "./site"

const width = 1200
const height = 630
const margin = 80

/** the first diagram of a page, else its first formula that stands alone, else its first one */
export function pictureOf(tree: Root): { svg: string } | { tex: string } | undefined {
  let display: string | undefined
  let inline: string | undefined
  let svg: string | undefined
  visit(tree, "element", (node: Element) => {
    const { dataTex, className } = node.properties
    if (typeof dataTex === "string") {
      if (Array.isArray(className) && className.includes("katex-display")) display ??= dataTex
      // a letter alone says little
      else if (dataTex.length > 8) inline ??= dataTex
    }
    if (node.tagName !== "svg") return
    const classes = String(node.properties.className ?? node.properties.class ?? "")
    if (!classes.includes("tikz-light")) return
    svg = toHtml(node, { space: "svg" })
    return EXIT
  })
  if (svg) return { svg }
  const tex = display ?? inline
  return tex === undefined ? undefined : { tex }
}

type Font = ReturnType<typeof opentype.parse>
let titleFont: Promise<Font> | undefined
const loadFont = () =>
  (titleFont ??= (async () => {
    const file = "@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2"
    const woff2 = await readFile(path.join(engineRoot, "node_modules", file))
    const all = Array.from({ length: 0x250 }, (_, i) => String.fromCodePoint(i + 32)).join("")
    const ttf = await subsetFont(woff2, `${all}–—‘’“”∫`, {
      targetFormat: "truetype",
      variationAxes: { wght: 500 },
    })
    return opentype.parse(new Uint8Array(ttf).buffer as ArrayBuffer)
  })())

const tikzFonts = new Map<string, Promise<Font | undefined>>()
/** one of TeX's fonts, as TikZ names it */
function tikzFont(name: string): Promise<Font | undefined> {
  let font = tikzFonts.get(name)
  if (!font) {
    font = (async () => {
      if (!/^[a-z0-9]+$/.test(name)) return undefined
      const file = path.join(engineRoot, "src/styles/tikz-fonts", `${name}.woff2`)
      const all = Array.from({ length: 0x250 }, (_, i) => String.fromCodePoint(i + 32)).join("")
      const ttf = await subsetFont(await readFile(file), all, { targetFormat: "truetype" })
      return opentype.parse(new Uint8Array(ttf).buffer as ArrayBuffer)
    })().catch(() => undefined)
    tikzFonts.set(name, font)
  }
  return font
}

/** a diagram with its labels as outlines; nothing if a label's font or letter is not known */
export async function outlined(svg: string): Promise<string | undefined> {
  const pieces: string[] = []
  let at = 0
  // a label may have its font from a group it is in
  const groups: string[] = []
  const parts = /<g\b([^>]*[^/>])?>|<\/g>|<text\b([^>]*)>([^<]*)<\/text>/g
  for (const found of svg.matchAll(parts)) {
    if (found[2] === undefined) {
      if (found[0] === "</g>") groups.pop()
      else groups.push(found[1] ?? "")
      continue
    }
    const read = (attributes: string, name: string) =>
      attributes.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
    const of = (name: string) => read(found[2], name)
    const inherited = (name: string) =>
      of(name) ?? groups.map((group) => read(group, name)).findLast((value) => value !== undefined)
    const text = unescapeHTML(found[3])
    const font = await tikzFont(inherited("font-family") ?? "")
    if (!font || [...text].some((c) => font.charToGlyphIndex(c) === 0)) return undefined
    const d = font
      .getPath(
        text,
        Number(of("x") ?? 0),
        Number(of("y") ?? 0),
        Number(inherited("font-size") ?? 10),
      )
      .toPathData(3)
    const kept = ["transform", "fill"].map((name) => (of(name) ? ` ${name}="${of(name)}"` : ""))
    pieces.push(svg.slice(at, found.index), `<path stroke="none"${kept.join("")} d="${d}"/>`)
    at = found.index + found[0].length
  }
  return pieces.join("") + svg.slice(at)
}

/** the words over lines no longer than `most` */
function wrap(font: Font, text: string, size: number, most: number): string[] {
  const lines: string[] = []
  for (const word of text.split(/\s+/)) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word
    if (lines.length && font.getAdvanceWidth(longer, size) <= most) lines[lines.length - 1] = longer
    else lines.push(word)
  }
  return lines
}

const adaptor = liteAdaptor()
RegisterHTMLHandler(adaptor)
const converter = mathjax.document("", {
  InputJax: new TeX({
    packages: AllPackages.filter((name) => !/^(bussproofs|noundefined)$/.test(name)),
  }),
  OutputJax: new SVG({ fontCache: "none" }),
})

/** a formula as SVG; nothing if MathJax cannot read it */
export function formulaSvg(tex: string): string | undefined {
  const svg = adaptor.innerHTML(converter.convert(tex, { display: true }))
  return svg.includes("data-mjx-error") || svg.includes("merror") ? undefined : svg
}

/** writes the pages' pictures below `out`; the site's own where one cannot be made */
export async function writeSocialImages(
  pictures: ReadonlyMap<string, Omit<SocialImage, "site" | "colors">>,
  { pageTitle, colors }: Pick<SiteConfig, "pageTitle" | "colors">,
  out: string,
): Promise<number> {
  const left = [...pictures]
  let bytes = 0
  const work = async () => {
    for (let next = left.pop(); next; next = left.pop()) {
      const [slug, image] = next
      const png =
        (await socialImage({ ...image, site: pageTitle, colors })) ??
        (await readFile(path.join(out, "static/og-image.png")))
      const file = path.join(out, "static/og", `${slug}.png`)
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, png)
      bytes += png.length
    }
  }
  await Promise.all([work(), work(), work(), work()])
  return bytes
}

/** the size an SVG asks for, or that of its `viewBox` */
function placed(svg: string, box: { width: number; height: number }): string {
  const view = svg
    .match(/viewBox="([^"]*)"/i)?.[1]
    .split(/[\s,]+/)
    .map(Number)
  if (!view || view.length !== 4 || !(view[2] > 0) || !(view[3] > 0)) return ""
  // a formula of one letter does not fill the picture
  const isFormula = svg.includes("data-mml-node")
  const scale = Math.min(box.width / view[2], box.height / view[3], isFormula ? 0.075 : 6)
  const [w, h] = [view[2] * scale, view[3] * scale]
  const y = height - margin - 40 - (box.height + h) / 2
  return svg.replace(/<svg([^>]*)>/, (_all, attributes: string) => {
    const rest = attributes.replace(/\s(width|height|x|y|style)="[^"]*"/g, "")
    return `<svg${rest} x="${margin}" y="${y}" width="${w}" height="${h}">`
  })
}

export interface SocialImage {
  title: string
  site: string
  /** the site's own (default none) */
  colors?: Colors
  picture?: { svg: string } | { tex: string }
}

/** nothing if the title has letters the font lacks, e.g. Chinese: the site's own picture stays */
export async function socialImage({
  title,
  site,
  colors = {},
  picture,
}: SocialImage): Promise<Buffer | undefined> {
  const font = await loadFont()
  if ([...title].some((c) => c.trim() && font.charToGlyphIndex(c) === 0)) return undefined
  const size = title.length > 60 ? 56 : 76
  const lines = wrap(font, title, size, width - 2 * margin).slice(0, 3)
  const outline = (text: string, x: number, y: number, size: number) =>
    font.getPath(text, x, y, size).toPathData(1)
  const color = (name: "strong" | "background" | "quiet") => colorOf(colors, name, "light")
  const below = margin + size * 1.12 * lines.length
  const box = { width: width - 2 * margin, height: height - margin - 60 - below - 40 }
  let drawing = ""
  if (picture && box.height > 80) {
    const svg = "svg" in picture ? await outlined(picture.svg) : formulaSvg(picture.tex)
    if (svg) drawing = placed(svg, box)
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `width="${width}" height="${height}" color="${color("strong")}"><rect width="100%" height="100%" fill="${color("background")}"/>` +
    lines
      .map(
        (line, i) =>
          `<path fill="currentColor" d="${outline(line, margin, margin + size * (0.8 + 1.12 * i), size)}"/>`,
      )
      .join("") +
    drawing +
    `<path fill="${color("quiet")}" d="${outline(site, margin, height - margin + 20, 28)}"/></svg>`
  return sharp(Buffer.from(svg)).png({ palette: true, colours: 32 }).toBuffer()
}
