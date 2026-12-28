/**
 * The columns that can be made wider, and what opens a page beside the one that is read: a click
 * with Alt on a link, one on a name or place of code in the text, the button in a link's preview, the button beside the search. The pane itself
 * is `beside.ts`, loaded when it is first open.
 */
import { movable } from "./divider"
import { base, filePattern } from "./dom"

const root = document.documentElement
const button = document.querySelector<HTMLElement>("[data-action=beside]")!
/** as wide as `../styles/panes.css` asks for */
const wide = matchMedia("(min-width: 1200.02px)")

for (const line of document.querySelectorAll<HTMLElement>(".divider[data-name]")) {
  const { name, side, range } = line.dataset
  movable(line, {
    ...{ side: side!, name: name!, key: `width:${name}` },
    range: range!.split(" ").map(Number),
  })
}

const beside = () => import("./beside")
const mark = () => (button.ariaPressed = String(root.hasAttribute("beside")))
new MutationObserver(mark).observe(root, { attributeFilter: ["beside"] })
mark()

/** as the last page had it (`../layouts/Page.astro` sets the attribute before the first paint) */
const restore = () => {
  if (root.hasAttribute("beside")) beside().then(({ restore }) => restore())
}
if (wide.matches) restore()
else wide.addEventListener("change", restore, { once: true })
// a page the browser kept, on the way back
addEventListener("pageshow", ({ persisted }) => {
  if (!persisted) return
  root.toggleAttribute("beside", false)
  if (sessionStorage.beside) root.setAttribute("beside", sessionStorage.beside)
  restore()
})

button.addEventListener("click", () =>
  beside().then(({ show, close }) => (root.hasAttribute("beside") ? close() : show("statements"))),
)
// the button in a preview
document.addEventListener("beside", (event) => {
  const { detail } = event as CustomEvent<string>
  beside().then(({ open }) => open(detail))
})
document.addEventListener("click", (event) => {
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]")
  if (!link || !wide.matches || event.defaultPrevented) return
  const elsewhere = event.ctrlKey || event.metaKey || event.shiftKey
  // a link in the pane leads on in the pane, but one to the page that is read, or to be read
  const inside =
    link.closest(".pane") &&
    !link.matches(".as-page") &&
    link.pathname !== location.pathname &&
    !elsewhere
  // code that a text names is read beside the text (E14)
  const isCode =
    !elsewhere &&
    link.closest(".center article") &&
    document.querySelector(".pane[data-code]") &&
    link.pathname !== location.pathname &&
    /^(code|source)\//.test(link.pathname.slice(base.length))
  const isPage =
    /^https?:/.test(link.protocol) &&
    link.origin === location.origin &&
    !filePattern.test(link.pathname)
  if (!isPage || !(inside || isCode || event.altKey)) return
  event.preventDefault()
  beside().then(({ open }) => {
    // the text gets narrower and its lines break elsewhere: the link stays where it was
    const { top } = link.getBoundingClientRect()
    open(link.href)
    if (link.closest(".center"))
      scrollBy({ top: link.getBoundingClientRect().top - top, behavior: "instant" })
  })
})
