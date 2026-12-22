/** the theme shown: the one the reader chose (`saved-theme` on `<html>`), else the system's */
export function themeOf(root: HTMLElement): "light" | "dark" {
  const saved = root.getAttribute("saved-theme")
  if (saved === "light" || saved === "dark") return saved
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}
