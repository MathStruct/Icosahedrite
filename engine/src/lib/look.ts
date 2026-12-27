/**
 * A site's own colours, fonts and stylesheet over the engine's (`styles/base.css`). A site that
 * sets none of them has none of this.
 */
import type { Colors, Fonts, SiteConfig } from "./site"

/** the engine's names, and its colours in both themes where a picture is made of them */
const colorVariables: Record<keyof Colors, string> = {
  background: "light",
  lines: "lightgray",
  faint: "gray",
  text: "darkgray",
  strong: "dark",
  accent: "secondary",
  quiet: "tertiary",
  highlight: "highlight",
  marker: "textHighlight",
}
const fontVariables: Record<keyof Fonts, string> = {
  body: "bodyFont",
  headings: "headerFont",
  title: "titleFont",
  code: "codeFont",
}
const defaults = {
  background: ["#fafaf9", "#0a0a0a"],
  strong: ["#0b0b0b", "#f4f4f3"],
  quiet: ["#6b6b6b", "#9a9a98"],
} as const

/** a colour in the light and in the dark theme, for what is drawn when the site is built */
export function colorOf(colors: Colors, name: keyof typeof defaults, theme: "light" | "dark") {
  const given = colors[name] ?? defaults[name]
  return typeof given === "string" ? given : given[theme === "light" ? 0 : 1]
}

/** what `styles/look.css` becomes, after the engine's own */
export function lookCss({ colors, fonts }: Pick<SiteConfig, "colors" | "fonts">): string {
  const set = [
    ...Object.entries(colors).map(
      ([name, value]) =>
        `--${colorVariables[name as keyof Colors]}:` +
        (typeof value === "string" ? value : `light-dark(${value.join(",")})`),
    ),
    ...Object.entries(fonts).map(
      ([name, value]) => `--${fontVariables[name as keyof Fonts]}:${value}`,
    ),
  ]
  return [
    set.length ? `:root{${set.join(";")}}` : "",
    // the engine's links have the colour of the text around them
    colors.accent ? "article a{color:var(--secondary)}" : "",
    // these are variants of Inter's letters; in another font they mean something else
    fonts.body ? "body{font-feature-settings:normal}" : "",
  ].join("")
}

/** `styles/base.css` without the fonts that the site's own stand in for */
export const withoutFonts = (css: string, fonts: Fonts): string =>
  css
    .replace(/@import "@fontsource-variable\/(inter|inter-tight)\/.*\n/g, (line, family) =>
      fonts[family === "inter" ? "body" : "headings"] ? "" : line,
    )
    .replace(/@font-face \{\s*font-family: "Inter( Tight)? Fallback"[^}]*\}\n/g, (rule, tight) =>
      fonts[tight ? "headings" : "body"] ? "" : rule,
    )
