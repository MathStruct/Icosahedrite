import { slug as slugAnchor } from "github-slugger"
import { joinSegments } from "./path"

export interface Author {
  name: string
  href: string
}

/**
 * The byline of a note: `authors` (or `author`) of its frontmatter, a list or names separated by
 * commas, each linked to the person's page, `<peoplePages><name-slug>`. `peoplePages` is a URL, or
 * a path of this site (`people/`) on the site that has the people's pages.
 */
export function authorsOf(
  frontmatter: Record<string, unknown> | undefined,
  peoplePages: string,
  base: string,
): Author[] {
  const declared = frontmatter?.authors ?? frontmatter?.author
  if (declared === undefined || declared === null) return []
  const names = Array.isArray(declared) ? declared : String(declared).split(",")
  const people = /^https?:\/\//.test(peoplePages)
    ? peoplePages.replace(/\/*$/, "/")
    : joinSegments(base || "/", peoplePages).replace(/\/*$/, "/")
  return names
    .map((name) => String(name).trim())
    .filter((name) => name !== "")
    .map((name) => ({ name, href: people + slugAnchor(name) }))
}
