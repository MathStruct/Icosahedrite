/**
 * The preview of what a link leads to, beside the link while the mouse is on either: a page, or the
 * theorem, reference or other block of it that the link names.
 */
import previewCss from "../styles/preview.css?url"
import { addStylesheet, element, filePattern } from "./dom"
import { pageContent } from "./pageContent"

const margin = 8

let shown: { box: HTMLElement; link: HTMLElement } | undefined
let closing = 0

function close() {
  shown?.box.remove()
  shown = undefined
}

document.addEventListener("pointerover", ({ target }) => {
  if (!shown || !(target instanceof Node)) return
  clearTimeout(closing)
  if (!shown.box.contains(target) && !shown.link.contains(target))
    closing = window.setTimeout(close, 150)
})
document.addEventListener("keydown", ({ key }) => key === "Escape" && close())

/** the block at `target` alone; nothing if it is a heading, which stands for all below it, or a line of
 * a source file */
function blockOf(target: HTMLElement, title?: string): HTMLElement | undefined {
  if (/^H\d$/.test(target.tagName) || target.matches("article, section, [data-line]"))
    return undefined
  const block = target.closest(".theorem, details") ?? target
  const parts: Node[] = [block]
  if (block instanceof HTMLLIElement) {
    // a number or a style comes from its list
    const list = block.parentElement!.cloneNode() as HTMLElement
    if (list instanceof HTMLOListElement)
      list.start =
        [...block.parentElement!.children].indexOf(block) +
        (block.parentElement as HTMLOListElement).start
    list.append(block)
    parts[0] = list
  } else if (/^T[RDH]$/.test(block.tagName)) parts[0] = block.closest("table")!
  if (title) parts.unshift(element("p", { class: "from" }, title))
  return element("article", {}, ...parts)
}

/** the content of the box, or nothing where there is none to show */
async function contentOf(
  url: URL,
): Promise<{ content: Node; target: HTMLElement | null } | undefined> {
  const file = url.pathname.match(filePattern)
  if (file) {
    const image = file[1] && element("img", { src: url.href, alt: "" })
    return image ? { content: image, target: null } : undefined
  }
  const page = await pageContent(url.origin + url.pathname, decodeURIComponent(url.hash.slice(1)))
  if (!page.content.childElementCount) return undefined
  const elsewhere = url.pathname !== location.pathname
  const title = elsewhere && page.content.querySelector("h1.article-title")?.textContent
  const block = page.target && blockOf(page.target, title || undefined)
  if (!block) return page
  page.target!.closest("details")?.setAttribute("open", "")
  return { content: block, target: null }
}

export async function preview(link: HTMLAnchorElement, x: number, y: number) {
  if (shown?.link === link) return
  const url = new URL(link.href)
  if (url.origin !== location.origin) return
  const [page] = await Promise.all([
    contentOf(url).catch(() => undefined),
    addStylesheet(previewCss),
  ])
  if (!page || !link.matches(":hover")) return
  close()

  page.target?.closest("details")?.setAttribute("open", "")
  const box = element("div", { class: "preview", popover: "manual" }, page.content)
  // with the option `panes`
  const beside = document.querySelector<HTMLTemplateElement>("#open-beside")
  if (beside && !filePattern.test(url.pathname)) {
    box.prepend(beside.content.cloneNode(true))
    box.querySelector<HTMLElement>(".open-beside")!.onclick = () => {
      document.dispatchEvent(new CustomEvent("beside", { detail: link.href }))
      close()
    }
  }
  document.body.append(box)
  box.showPopover()
  // a link may be broken over lines: at the part under the mouse
  const parts = [...link.getClientRects()]
  const part = parts.find((r) => y >= r.top && y <= r.bottom && x >= r.left && x <= r.right)
  const { left, top, bottom } = part ?? parts[0] ?? link.getBoundingClientRect()
  const { width, height } = box.getBoundingClientRect()
  const below = bottom + margin + height <= innerHeight || top < innerHeight - bottom
  box.style.left = `${Math.max(margin, Math.min(left, innerWidth - width - margin))}px`
  box.style.top = `${below ? bottom : Math.max(0, top - height)}px`
  if (page.target) box.scrollTop = page.target.offsetTop - 12
  shown = { box, link }
}
