/**
 * Formulas and diagrams copied as they are written (C21): the build leaves their source in
 * `data-tex`, `data-typst` or `data-tikz`. A selection takes it in place of the drawn formula. The
 * buttons beside a formula that stands alone, and the change from one language into the other, are
 * loaded when the mouse is on one.
 */
const written = "[data-tex], [data-typst], [data-tikz]"

export const isDisplay = (node: Element) =>
  node.matches(".katex-display, .typst-display, figure") || node.getAttribute("display") === "true"

const sourceOf = (node: HTMLElement): string => {
  const { tex, typst, tikz } = node.dataset
  if (tikz) return `\`\`\`tikz\n${tikz}\n\`\`\``
  if (!isDisplay(node)) return `$${tex ?? typst}$`
  return tex === undefined ? `$ ${typst} $` : `$$\n${tex}\n$$`
}

document.addEventListener("copy", (event) => {
  const selection = getSelection()
  if (!selection || selection.isCollapsed || !event.clipboardData) return
  const range = selection.getRangeAt(0).cloneRange()
  // a formula is copied as a whole
  const around = (node: Node) =>
    (node instanceof Element ? node : node.parentElement)?.closest(written)
  const [first, last] = [around(range.startContainer), around(range.endContainer)]
  if (first) range.setStartBefore(first)
  if (last) range.setEndAfter(last)
  const copied = document.createElement("div")
  copied.append(range.cloneContents())
  const formulas = copied.querySelectorAll<HTMLElement>(written)
  if (!formulas.length) return
  event.clipboardData.setData("text/html", copied.innerHTML)
  for (const formula of formulas) formula.replaceWith(sourceOf(formula))
  for (const block of copied.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, tr, pre"))
    block.append("\n")
  event.clipboardData.setData("text/plain", copied.textContent!.trim())
  event.preventDefault()
})

document.addEventListener("pointerover", ({ target }) => {
  const node = target instanceof Element && target.closest<HTMLElement>(written)
  if (node && isDisplay(node)) import("./copyButtons").then(({ showButtons }) => showButtons(node))
})
