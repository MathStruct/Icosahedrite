/** Helpers of the browser's scripts. */

/** the site's base path, with a slash at its end */
export const base = import.meta.env.BASE_URL.replace(/\/*$/, "/")

/** what is a file and no page, by its address; a picture's kind is the first group */
export const filePattern = /\.(?:(png|jpe?g|gif|svg|webp|avif)|pdf|zip|csv|txt|mp4|webm|xml|json)$/i

type Child = Node | string

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)
  node.append(...children)
  return node
}

/** adds a stylesheet to the page once; resolves when it applies */
export function addStylesheet(href: string): Promise<unknown> {
  if ([...document.styleSheets].some((sheet) => sheet.href?.endsWith(href)))
    return Promise.resolve()
  const link = element("link", { rel: "stylesheet", href })
  return new Promise((resolve) => {
    link.onload = link.onerror = resolve
    document.head.append(link)
  })
}

/** a modal window that closes with Escape, its button or a click beside it */
export function modal(className: string, closeLabel: string, ...children: Child[]) {
  const close = element("button", { type: "button", class: "close", "aria-label": closeLabel })
  const dialog = element("dialog", { class: `modal ${className}` }, ...children, close)
  close.onclick = () => dialog.close()
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close()
  })
  document.body.append(dialog)
  return dialog
}
