/**
 * The script of every page: the buttons for the theme and for folding the columns, the current
 * headings in the table of contents, the bar of a phone that makes room for the text, and what opens the search, the graph and the previews, whose own scripts load on first
 * use.
 */
import { applyChoices, foldKey, themeKey } from "./choices"
import { themeOf } from "../lib/theme"

const root = document.documentElement

const openSearch = (start = "") => import("./search").then(({ open }) => open(start))
const openGraph = () => import("./graph").then(({ openSite }) => openSite())

function fold(side: "left" | "right") {
  const key = foldKey(side)
  if (localStorage.getItem(key)) localStorage.removeItem(key)
  else localStorage.setItem(key, "on")
  applyChoices()
  // a list that was not shown could not scroll to the page
  if (side === "left")
    document.querySelector(".explorer [aria-current]")?.scrollIntoView({ block: "nearest" })
}

const actions: Record<string, () => unknown> = {
  search: () => openSearch(),
  graph: openGraph,
  theme() {
    const theme = themeOf(root) === "dark" ? "light" : "dark"
    // the system's own theme is followed again, not fixed
    if (matchMedia(`(prefers-color-scheme: ${theme})`).matches) localStorage.removeItem(themeKey)
    else localStorage.setItem(themeKey, theme)
    applyChoices()
    document.dispatchEvent(new Event("themechange"))
  },
  left: () => fold("left"),
  right: () => fold("right"),
}
// which columns are folded, for the buttons
applyChoices()
document.addEventListener("click", ({ target }) => {
  const button = target instanceof Element && target.closest<HTMLElement>("button[data-action]")
  if (button) actions[button.dataset.action!]?.()
})
document.addEventListener("keydown", (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return
  const key = event.key.toLowerCase()
  if (key === "k") openSearch(event.shiftKey ? "#" : "")
  else if (key === "g" && !event.shiftKey && document.querySelector(".graph")) openGraph()
  else return
  event.preventDefault()
})
// a page the browser kept, on the way back
addEventListener("pageshow", ({ persisted }) => persisted && applyChoices())

const localGraph = document.querySelector<HTMLDetailsElement>(".graph > details")
if (localGraph) {
  const draw = () => {
    if (localGraph.open) import("./graph").then(({ showLocal }) => showLocal())
  }
  localGraph.addEventListener("toggle", () => {
    if (localGraph.open) localStorage.setItem("graph", "open")
    else localStorage.removeItem("graph")
    draw()
  })
  draw()
}

const entries = [...document.querySelectorAll<HTMLAnchorElement>(".toc li > a")]
const headings = entries.map((entry) =>
  document.getElementById(decodeURIComponent(entry.hash.slice(1))),
)
const observer = new IntersectionObserver(() =>
  headings.forEach((heading, i) =>
    entries[i].classList.toggle(
      "in-view",
      heading !== null && heading.getBoundingClientRect().top < innerHeight,
    ),
  ),
)
for (const heading of headings) if (heading) observer.observe(heading)

// a phone's bar goes while one reads on, and is back on the way up (`layout.css`)
const bar = document.querySelector<HTMLElement>(".left.sidebar")!
let last = scrollY
addEventListener(
  "scroll",
  () => {
    // a phone lets the page be pulled over its ends, and it springs back: no way up
    const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight))
    // a finger is never quite still
    if (y && Math.abs(y - last) < 8) return
    bar.classList.toggle("away", y > last && y > bar.offsetHeight)
    last = y
  },
  { passive: true },
)

// a table that goes on over the right bar hides all of the bar beside it (`article.css`)
const tables = new ResizeObserver((entries) => {
  for (const { target } of entries)
    target.classList.toggle("wide", target.clientWidth > target.parentElement!.clientWidth)
})
for (const table of document.querySelectorAll("article > .table-container")) tables.observe(table)

// a preview of the page a link leads to, for a mouse that rests on it
let timer = 0
document.addEventListener("pointerover", ({ target, pointerType, clientX, clientY }) => {
  clearTimeout(timer)
  if (pointerType !== "mouse" || !(target instanceof Element)) return
  const link = target.closest<HTMLAnchorElement>(
    ".center a.internal, .pane a.internal, a.citation, .section-ul h3 > a, .backlinks a, .recent-notes li > a",
  )
  if (link)
    timer = window.setTimeout(
      () => import("./preview").then(({ preview }) => preview(link, clientX, clientY)),
      200,
    )
})
