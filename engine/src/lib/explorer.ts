import { escapeHTML } from "./escape"

/** a note, or a folder with its content; its path is that of its parent plus `segment`, which ends
 * in `/` for a folder with nothing in it but its index note */
export type ExplorerNode = [title: string, segment: string, children?: ExplorerNode[]]

/**
 * The explorer's list as HTML, of the folder at `parent` (a URL ending in `/`). A folder is a
 * `<details>`; the ones for which `isOpen` have their content, the others are empty, and the
 * explorer's script fills them when they are opened. Runs in the build and in the browser.
 */
export function explorerItems(
  nodes: readonly ExplorerNode[],
  parent: string,
  current: string,
  isOpen: (href: string) => boolean,
): string {
  return nodes
    .map(([title, segment, children]) => {
      const href = parent + segment + (children ? "/" : "")
      const here = href === current || (children && parent + segment === current)
      const link =
        `<a href="${escapeHTML(href)}"${here ? ' aria-current="page"' : ""}>` +
        `${escapeHTML(title)}</a>`
      if (!children) return `<li>${link}</li>`
      const open = isOpen(href)
      return (
        `<li><details${open ? " open" : ""}><summary>${link}</summary>` +
        `<ul>${open ? explorerItems(children, href, current, isOpen) : ""}</ul></details></li>`
      )
    })
    .join("")
}
