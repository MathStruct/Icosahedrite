/**
 * The pane beside the page that is read. Its tabs are what the right column has otherwise
 * (`page`), the statements that belong to the page (`statements`), and pages, each by its address.
 * They stay while the reader goes from page to page, until the browser's tab is closed.
 */
import "./tabs"
import { base, element } from "./dom"
import { markInView } from "./inView"
import { pageContent } from "./pageContent"

const root = document.documentElement
const pane = document.querySelector<HTMLElement>(".pane")!
const bar = document.querySelector<HTMLElement>(".pane-tabs")!
const opened = bar.querySelector<HTMLElement>(".opened")!

const shown = () => root.getAttribute("beside")
/** the pages that are open: address and title */
let pages: [string, string][] = JSON.parse(sessionStorage.besidePages ?? "[]")
const contents = new Map<string, Promise<HTMLElement>>()
const places = new Map<string, number>()

function draw() {
  sessionStorage.besidePages = JSON.stringify(pages)
  opened.replaceChildren(
    ...pages.map(([url, title]) => {
      const label = element("button", { type: "button", "data-tab": url, title }, title)
      const close = element("button", {
        ...{ type: "button", class: "close", "data-close": url },
        "aria-label": `${bar.dataset.close}: ${title}`,
      })
      return element("span", {}, label, close)
    }),
  )
  for (const tab of bar.querySelectorAll<HTMLElement>("[data-tab]")) {
    const current = tab.dataset.tab === shown()
    tab.ariaCurrent = String(current)
    if (current) tab.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" })
  }
}

async function pageOf(url: string): Promise<HTMLElement> {
  const { content } = await pageContent(url)
  const heading = content.querySelector("h1.article-title")
  if (!heading) throw new Error(`no page at ${url}`)
  const title = heading.textContent!
  heading.replaceChildren(element("a", { class: "as-page", href: url }, ...heading.childNodes))
  pages = pages.map(([page, name]) => [page, page === url ? title : name])
  return element("div", {}, content)
}

/** shows a tab, and the element `anchor` of a page in it */
export async function show(tab: string, anchor = "") {
  const before = shown()
  if (before && pane.childElementCount) places.set(before, pane.scrollTop)
  root.setAttribute("beside", tab)
  sessionStorage.beside = tab
  draw()
  if (tab === "page") return
  pane.ariaBusy = "true"
  let content = contents.get(tab)
  if (!content) contents.set(tab, (content = tab === "statements" ? statements() : pageOf(tab)))
  try {
    const box = await content
    // another one was asked for meanwhile
    if (shown() !== tab) return
    pane.replaceChildren(box)
    draw()
    const target = anchor && box.querySelector<HTMLElement>(`[data-id="${CSS.escape(anchor)}"]`)
    if (target) {
      target.closest("details")?.setAttribute("open", "")
      box.querySelector(".target")?.classList.remove("target")
      target.classList.add("target")
      // above a line of code, some of those before it
      const above = target.matches("[data-line]") ? 100 : 16
      pane.scrollTop +=
        target.getBoundingClientRect().top - pane.getBoundingClientRect().top - above
    } else pane.scrollTop = places.get(tab) ?? 0
  } catch (error) {
    contents.delete(tab)
    throw error
  } finally {
    if (shown() === tab) pane.ariaBusy = null
  }
}

export async function open(href: string) {
  const { origin, pathname, hash } = new URL(href)
  const url = origin + pathname
  if (!pages.some(([page]) => page === url))
    pages.push([url, decodeURIComponent(pathname.split("/").filter(Boolean).at(-1) ?? "/")])
  try {
    await show(url, decodeURIComponent(hash.slice(1)))
  } catch {
    // what cannot be shown here is opened as any link
    forget(url)
    location.href = href
  }
}

export function close() {
  root.removeAttribute("beside")
  sessionStorage.removeItem("beside")
  draw()
}

function forget(url: string) {
  const at = pages.findIndex(([page]) => page === url)
  pages = pages.filter(([page]) => page !== url)
  contents.delete(url)
  places.delete(url)
  if (shown() !== url) return draw()
  const next = pages[at] ?? pages[at - 1]
  if (next) return show(next[0])
  close()
}

export function restore() {
  pages = JSON.parse(sessionStorage.besidePages ?? "[]")
  const tab = shown()!
  places.set(tab, Number(sessionStorage.besidePlace ?? 0))
  show(tab).catch(() => forget(tab))
}
addEventListener("pagehide", () => (sessionStorage.besidePlace = pane.scrollTop))

bar.addEventListener("click", ({ target }) => {
  if (!(target instanceof HTMLElement)) return
  const { tab, close: url } = target.dataset
  if (url === "all") close()
  else if (url) forget(url)
  else if (tab) show(tab).catch(() => forget(tab))
})

/**
 * The page's own theorems, definitions and cards, and those it links to; of a page that it links to
 * as a whole, all. Those that the text in view links to are marked.
 */
async function statements(): Promise<HTMLElement> {
  const here = location.origin + location.pathname
  const response = await fetch(`${base}static/statements.json`)
  const known = new Set(
    ((await response.json()) as string[]).map((href) => new URL(href, location.origin).href),
  )
  const cards = `${location.origin}${base}cards/`
  /** the pages in the order of the text, with the places in them that it links to */
  const wanted = new Map<string, Set<string>>([[here, new Set()]])
  const split = (link: HTMLAnchorElement) => {
    const hash = decodeURIComponent(link.hash.slice(1))
    return [link.origin + link.pathname, hash] as const
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>(".center article a[href]")) {
    const [url, hash] = split(link)
    if (url === here || !(known.has(url) || (hash && url.startsWith(cards)))) continue
    wanted.set(url, (wanted.get(url) ?? new Set()).add(hash))
  }

  const found = new Map<string, HTMLElement[]>()
  const groups = await Promise.all(
    [...wanted].map(async ([url, hashes]) => {
      const { content } = await pageContent(url).catch(() => ({ content: undefined }))
      if (!content) return []
      const all = [...content.querySelectorAll<HTMLElement>(".theorem, .card")].filter(
        (block) => !block.parentElement?.closest(".theorem, .card"),
      )
      const idOf = (block: HTMLElement) => block.dataset.id ?? ""
      const named = all.filter((block) => idOf(block) && hashes.has(idOf(block)))
      const blocks = named.length ? named : url.startsWith(cards) ? [] : all
      if (!blocks.length) return []
      for (const block of blocks) {
        const label = block.querySelector(".card-title, strong")
        if (idOf(block) && label && !label.querySelector("a"))
          label.replaceChildren(
            element("a", { href: `${url}#${idOf(block)}` }, ...label.childNodes),
          )
        found.set(`${url}#${idOf(block)}`, [block])
      }
      found.set(`${url}#`, blocks)
      const title = content.querySelector("h1.article-title")?.textContent ?? ""
      const heading = url === here ? pane.dataset.here! : element("a", { href: url }, title)
      return [element("h2", { class: "panel-title" }, heading), ...blocks]
    }),
  )
  markInView((link) => {
    const [url, hash] = split(link)
    return url === here && !hash ? [] : (found.get(`${url}#${hash}`) ?? [])
  })
  const blocks = groups.flat()
  return element(
    "div",
    { class: "statements" },
    ...(blocks.length ? blocks : [element("p", {}, pane.dataset.none!)]),
    element("p", { class: "hint" }, pane.dataset.hint!),
  )
}
