/**
 * What a reader chose for every page: the theme (kept in the browser under the key Quartz uses, so
 * that the MathStruct sites share it) and the columns that are folded (kept too). Attributes on
 * `<html>`, which `src/layouts/Page.astro` also sets before the first paint.
 */
export const themeKey = "theme"
export const foldKey = (side: "left" | "right") => `fold-${side}`

export function applyChoices() {
  const root = document.documentElement
  const theme = localStorage.getItem(themeKey)
  if (theme) root.setAttribute("saved-theme", theme)
  else root.removeAttribute("saved-theme")
  for (const side of ["left", "right"] as const) {
    const folded = localStorage.getItem(foldKey(side)) !== null
    root.toggleAttribute(foldKey(side), folded)
    document.querySelector(`.${side} > .fold-bar`)?.setAttribute("aria-expanded", String(!folded))
  }
}
