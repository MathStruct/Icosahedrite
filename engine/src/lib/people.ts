import { slug as slugAnchor } from "github-slugger"
import { joinSegments } from "./path"

export interface Author {
  name: string
  /** missing on a site without people's pages */
  href?: string
}

/**
 * The byline of a note: `authors` (or `author`) of its frontmatter, a list or names separated by
 * commas, each linked to the person's page, `<peoplePages><name-slug>`, if there are such pages.
 * `peoplePages` is a URL, or a path of this site (`people/`) on the site that has them.
 */
export function authorsOf(
  frontmatter: Record<string, unknown> | undefined,
  peoplePages: string | undefined,
  base: string,
): Author[] {
  const declared = frontmatter?.authors ?? frontmatter?.author
  if (declared === undefined || declared === null) return []
  const names = Array.isArray(declared) ? declared : String(declared).split(",")
  const people =
    peoplePages &&
    (/^https?:\/\//.test(peoplePages)
      ? peoplePages
      : joinSegments(base || "/", peoplePages)
    ).replace(/\/*$/, "/")
  return names
    .map((name) => String(name).trim())
    .filter((name) => name !== "")
    .map((name) => (people ? { name, href: people + slugAnchor(name) } : { name }))
}
