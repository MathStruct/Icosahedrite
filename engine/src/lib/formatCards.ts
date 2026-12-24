/**
 * The formatter of cards: a card gets an id, and an edge written `to: "[[Monad]]"` the id of that
 * card, with its title as a comment. A link to a page stays, pages have no id.
 */
import { randomUUID } from "node:crypto"
import { isId } from "./cards"

export interface KnownCards {
  /** a card's id by its name, as links have it */
  idOf(name: string): string | undefined
  titleOf(id: string): string | undefined
}

/** the file with an id; `source` itself if it has one */
export function withId(source: string, id = randomUUID() as string): string {
  const front = source.match(/^---\r?\n([\s\S]*?)^---\s*$/m)
  if (!front || front.index !== 0) return `---\nid: ${id}\n---\n${source}`
  if (/^id:\s*\S/m.test(front[1])) return source
  return source.replace(/^---\r?\n/, `---\nid: ${id}\n`)
}

export function withIdsInEdges(source: string, { idOf, titleOf }: KnownCards): string {
  const end = source.search(/\n---\s*(\n|$)/)
  if (!source.startsWith("---") || end < 0) return source
  const front = source
    .slice(0, end)
    .replace(
      /^(\s*(?:-\s+)?to:\s*)(["']?)([^\n#"']+|\[\[[^\]\n]*\]\])\2[ \t]*(#.*)?$/gm,
      (line, before: string, _quote, written: string) => {
        const name = written
          .trim()
          .replace(/^\[\[([^|\]]*).*\]\]$/, "$1")
          .trim()
        const id = isId(name) ? name.toLowerCase() : idOf(name)
        const title = id && titleOf(id)
        return title ? `${before}${id} # ${title}` : line
      },
    )
  return front + source.slice(end)
}
