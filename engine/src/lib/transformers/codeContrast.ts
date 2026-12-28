/**
 * Shiki's themes `github-light` and `github-dark` have colours with less contrast on the ground of
 * our code blocks than the 4.5 to 1 of WCAG AA: comments in both, keywords and parameters in the
 * light one. They get the nearest that has it (C26).
 */
import type { Root as Hast } from "hast"
import { visit } from "unist-util-visit"

const instead: Record<string, string> = {
  "--shiki-light:#6A737D": "--shiki-light:#616A74",
  "--shiki-light:#D73A49": "--shiki-light:#C9303F",
  "--shiki-light:#E36209": "--shiki-light:#B34A00",
  "--shiki-dark:#6A737D": "--shiki-dark:#7D8590",
}

/** the colour of a theme, or the one that stands in for it */
export const readable = (theme: "light" | "dark", colour: string) =>
  (instead[`--shiki-${theme}:${colour.toUpperCase()}`] ?? colour).split(":").at(-1)!

export function rehypeCodeContrast() {
  return (tree: Hast) => {
    visit(tree, "element", ({ properties }) => {
      if (typeof properties.style === "string" && properties.style.includes("--shiki-"))
        properties.style = properties.style.replace(
          /--shiki-(?:light|dark):#\w{6}/g,
          (colour) => instead[colour] ?? colour,
        )
    })
  }
}
