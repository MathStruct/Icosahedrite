/** The preview of a link's page, beside the link while the mouse is on either. */
import previewCss from "../styles/preview.css?url"
import { addStylesheet, element } from "./dom"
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

/** the content of the box, or nothing where there is none to show */
async function contentOf(
  url: URL,
): Promise<{ content: Node; target: HTMLElement | null } | undefined> {
  const file = url.pathname.match(/\.(?:(png|jpe?g|gif|svg|webp|avif)|pdf|zip|csv|txt|mp4|webm)$/i)
  if (file) {
    const image = file[1] && element("img", { src: url.href, alt: "" })
    return image ? { content: image, target: null } : undefined
  }
  const page = await pageContent(url.origin + url.pathname, decodeURIComponent(url.hash.slice(1)))
  return page.content.childElementCount ? page : undefined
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
