/** The content of a page of this site or of another one, for a preview of it. */
import { addStylesheet, base } from "./dom"

const cache = new Map<string, Promise<Document>>()

function load(url: string): Promise<Document> {
  let page = cache.get(url)
  if (!page) {
    page = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error(`${response.status} ${url}`)
      const html = new DOMParser().parseFromString(await response.text(), "text/html")
      const target = html.querySelector('meta[http-equiv="refresh"]')
      const canonical = html.querySelector('link[rel="canonical"]')?.getAttribute("href")
      return target && canonical ? load(new URL(canonical, url).href) : html
    })
    page.catch(() => cache.delete(url))
    cache.set(url, page)
  }
  return page
}

/** `/static/build/katex.min.D1a2b3c4.css` → `katex.min`; two sites have different hashes */
const nameOf = (href: string) => href.split("/").at(-1)!.split(".").slice(0, -2).join(".")

/**
 * A copy of the page's heading and article, its ids as `data-id`, and the element that had the id
 * `anchor`. The
 * stylesheets the page has and this one lacks (formulas, code, …) are added first.
 */
export async function pageContent(url: string, anchor = "") {
  const here = url === location.origin + location.pathname
  const page = here ? document : await load(url)
  const present = new Set([...document.styleSheets].map((sheet) => nameOf(sheet.href ?? "")))
  // KaTeX's fonts have the characters of their own site only (`lib/mathFonts.ts`)
  const ours = url.startsWith(location.origin + base)
  const missing = [...page.querySelectorAll('link[rel="stylesheet"]')]
    .map((link) => new URL(link.getAttribute("href")!, url).href)
    .filter((href) => !present.has(nameOf(href)) || (!ours && /^(katex|math)\b/.test(nameOf(href))))
  await Promise.all(missing.map(addStylesheet))

  const content = document.createDocumentFragment()
  for (const part of page.querySelectorAll(".popover-hint")) content.append(part.cloneNode(true))
  const target = anchor ? content.querySelector<HTMLElement>(`[id="${CSS.escape(anchor)}"]`) : null
  target?.classList.add("target")
  for (const link of content.querySelectorAll('a[href^="#"]'))
    link.setAttribute("href", url + link.getAttribute("href"))
  // the ids are this page's; those in a drawing are what its parts refer to
  for (const node of content.querySelectorAll<HTMLElement>("[id]:not(svg, svg *)")) {
    node.dataset.id = node.id
    node.removeAttribute("id")
  }
  return { content, target }
}
