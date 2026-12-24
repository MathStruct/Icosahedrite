declare module "subset-font" {
  /** the font with the glyphs that `text` needs; an axis of a variable font may be fixed */
  export default function subsetFont(
    font: Buffer,
    text: string,
    options?: {
      targetFormat?: "woff2" | "woff" | "truetype"
      variationAxes?: Record<string, number>
    },
  ): Promise<Buffer>
}

declare module "opentype.js" {
  interface Font {
    charToGlyphIndex(char: string): number
    getAdvanceWidth(text: string, size: number): number
    getPath(
      text: string,
      x: number,
      y: number,
      size: number,
    ): { toPathData(places: number): string }
  }
  const opentype: { parse(font: ArrayBuffer): Font }
  export default opentype
}
