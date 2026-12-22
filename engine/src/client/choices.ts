/**
 * What a reader chose for every page: the theme (kept in the browser under the key Quartz uses, so
 * that the MathStruct sites share it) and the reader mode (until the tab is closed). Attributes on
 * `<html>`, which `src/layouts/Page.astro` also sets before the first paint.
 */
export const themeKey = "theme"
export const readerKey = "reader"

export function applyChoices() {
  const root = document.documentElement
  const theme = localStorage.getItem(themeKey)
  if (theme) root.setAttribute("saved-theme", theme)
  else root.removeAttribute("saved-theme")
  root.toggleAttribute("reader-mode", sessionStorage.getItem(readerKey) !== null)
}
