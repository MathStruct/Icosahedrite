declare module "subset-font" {
  /** the font with the glyphs that `text` needs */
  export default function subsetFont(
    font: Buffer,
    text: string,
    options?: { targetFormat?: "woff2" | "woff" | "truetype" },
  ): Promise<Buffer>
}
