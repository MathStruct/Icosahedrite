/** The buttons that copy a formula or a diagram, at its corner while the mouse is on it. */
import copyCss from "../styles/copySource.css?url"
import { addStylesheet, element } from "./dom"

const formatKey = "formulas"
const label = document.querySelector<HTMLElement>("#copy-source")!.dataset.label!

let shown: { box: HTMLElement; of: HTMLElement } | undefined

function close() {
  shown?.box.remove()
  shown = undefined
}

document.addEventListener("pointerover", ({ target }) => {
  if (!shown || !(target instanceof Node)) return
  if (!shown.box.contains(target) && !shown.of.contains(target)) close()
})

/** in the language asked for; the translator is loaded for one that is not written there */
async function sourceIn(format: string, { tex, typst, tikz }: DOMStringMap): Promise<string> {
  if (tikz) return tikz
  if (format === "Typst") return typst ?? (await import("tex2typst")).tex2typst(tex!)
  return tex ?? (await import("tex2typst")).typst2tex(typst!)
}

export async function showButtons(of: HTMLElement) {
  if (shown?.of === of) return
  await addStylesheet(copyCss)
  if (!of.matches(":hover")) return
  close()
  const own = of.dataset.tikz ? ["TikZ"] : ["LaTeX", "Typst"]
  const preferred = localStorage.getItem(formatKey) ?? (of.dataset.typst ? "Typst" : "LaTeX")
  const box = element(
    "div",
    { class: "copy-source", role: "group", "aria-label": label },
    ...own.map((format) => {
      const button = element("button", { type: "button", title: label }, format)
      button.classList.toggle("preferred", own.length === 1 || format === preferred)
      button.onclick = async () => {
        try {
          await navigator.clipboard.writeText(await sourceIn(format, of.dataset))
          button.classList.add("done")
          if (own.length > 1) localStorage.setItem(formatKey, format)
        } catch {
          // a formula the translator cannot read
          button.disabled = true
        }
        setTimeout(() => button.classList.remove("done"), 2000)
      }
      return button
    }),
  )
  document.body.append(box)
  const { right, top } = (of.closest("p, figure") ?? of).getBoundingClientRect()
  box.style.left = `${scrollX + right - box.offsetWidth}px`
  box.style.top = `${scrollY + top - 4}px`
  shown = { box, of }
}
