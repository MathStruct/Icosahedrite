/**
 * What pass 1 knows once every note is rendered (Q-SPEC-002): the build's one index of how notes
 * relate. Pass 2 (`pages.ts`) and the page shell read it and never change it. It names pages by their full slug
 * (`a/index` for a folder's page).
 */
import { publishedFiles } from "./brokenLinks"
import { buildListings } from "./listing"
import type { SiteConfig } from "./site"
import { slugOfUrl } from "./transformers/links"

/** what the index is made from: a note as pass 1 leaves it */
export interface IndexInput {
  slug: string
  file: string
  aliases: readonly string[]
  title: string
  tags: readonly string[]
  /** root-relative URLs, as written */
  links: readonly string[]
  translation?: unknown
}

export interface SiteIndex {
  /** the page a redirect page leads to, by the redirect's slug */
  readonly redirects: ReadonlyMap<string, string>
  /** what each note links to: pages and files, published or not, each once; redirects followed */
  readonly links: ReadonlyMap<string, readonly string[]>
  /** the notes that link to a page, by title; translations are left out */
  readonly backlinks: ReadonlyMap<string, readonly string[]>
  /** the files that the build publishes (`brokenLinks.ts`) */
  readonly files: ReadonlySet<string>
}

/** the index without the published files, which need the disk */
export function linkIndex(
  notes: readonly IndexInput[],
  redirects: ReadonlyMap<string, string>,
  base: string,
): Omit<SiteIndex, "files"> {
  const links = new Map<string, readonly string[]>()
  const sources = new Map<string, IndexInput[]>()
  for (const note of notes) {
    const targets = new Set<string>()
    for (const url of note.links) {
      const slug = slugOfUrl(url, base)
      targets.add(redirects.get(slug) ?? slug)
    }
    links.set(note.slug, [...targets])
    if (note.translation) continue
    for (const target of targets) {
      const from = sources.get(target)
      if (from) from.push(note)
      else sources.set(target, [note])
    }
  }
  const { compare } = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
  const backlinks = new Map(
    Array.from(sources, ([slug, from]) => [
      slug,
      from.sort((a, b) => compare(a.title, b.title)).map((note) => note.slug),
    ]),
  )
  return { redirects, links, backlinks }
}

export async function buildSiteIndex(
  notes: readonly IndexInput[],
  site: Pick<SiteConfig, "vault" | "ignorePatterns" | "static" | "rss" | "addedPaths">,
  base: string,
  out?: string,
): Promise<SiteIndex> {
  const listings = buildListings(
    notes.map(({ slug: id, ...data }) => ({ id, data })),
    base,
  )
  const redirects = new Map(
    listings.redirects.map(({ slug, href }) => [slug, slugOfUrl(href, base)]),
  )
  return {
    ...linkIndex(notes, redirects, base),
    files: await publishedFiles(listings, site, out),
  }
}
