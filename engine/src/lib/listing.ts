import { posix as path } from "node:path"
import { isFolderPath, joinSegments, pageHref, segmentPrefixes, simplifySlug } from "./path"
import { authorsOf, type Author } from "./people"
import { defaultPeoplePages, type SiteConfig } from "./site"
import { stringsFor } from "./strings"
import type { Dates } from "./transformers/dates"
import { buildTree, type TreeNode } from "./tree"

type DateType = keyof Dates

interface NoteData {
  id: string
  data: {
    title: string
    file?: string
    tags?: readonly string[]
    aliases?: readonly string[]
    translation?: unknown
    frontmatter?: Record<string, unknown>
    dates?: Partial<Record<DateType, string>>
  }
}

interface Link {
  title: string
  href: string
}

export interface Entry extends Link {
  /** ISO */
  date?: string
  authors: Author[]
  tags: Link[]
}

export interface ListingSection {
  heading?: Link
  content?: string
  /** how many pages there are, and how many are shown if not all */
  summary: string
  entries: Entry[]
}

interface ListingPage {
  slug: string
  title: string
  content?: string
  /** above the sections */
  summary?: string
  sections: ListingSection[]
}

/** how many pages of each tag the tag index shows */
const tagIndexLimit = 10

/** the newest of the notes and folders in a folder, at any depth */
function newestBelow(node: TreeNode<NoteData>, timeOf: (note: NoteData) => number | undefined) {
  let newest: number | undefined
  for (const child of node.children) {
    const time = (child.note && timeOf(child.note)) ?? newestBelow(child, timeOf)
    if (time !== undefined && (newest === undefined || time > newest)) newest = time
  }
  return newest
}

/** the entries show and are sorted by the site's `defaultDateType` */
export function buildListings(
  notes: readonly NoteData[],
  base: string,
  site: Partial<Pick<SiteConfig, "defaultDateType" | "locale" | "peoplePages">> = {},
) {
  const { defaultDateType: dateType = "modified", peoplePages = defaultPeoplePages } = site
  const strings = stringsFor(site.locale ?? "en")
  const timeOf = ({ data }: NoteData) => {
    const date = data.dates?.[dateType]
    return date === undefined ? undefined : Date.parse(date)
  }
  const bySlug = new Map(notes.map((note) => [note.id, note]))
  const visible = notes.filter(({ data }) => !data.translation)
  const { folders } = buildTree(visible)
  const tags = new Map<string, NoteData[]>()
  for (const note of visible) {
    const prefixes = new Set((note.data.tags ?? []).filter(Boolean).flatMap(segmentPrefixes))
    for (const tag of prefixes) {
      const members = tags.get(tag) ?? []
      members.push(note)
      tags.set(tag, members)
    }
  }

  const noteItem = (note: NoteData) => ({
    slug: note.id,
    title: note.data.title,
    time: timeOf(note),
    authors: authorsOf(note.data.frontmatter, peoplePages, base),
    tags: note.data.tags ?? [],
  })
  const tagLink = (tag: string): Link => ({
    title: tag,
    href: pageHref(joinSegments("tags", tag), base),
  })
  const entries = (items: ReturnType<typeof noteItem>[], limit?: number): Entry[] =>
    items
      .sort((a, b) => {
        const foldersFirst = Number(isFolderPath(b.slug)) - Number(isFolderPath(a.slug))
        if (foldersFirst) return foldersFirst
        if (a.time !== undefined && b.time !== undefined) return b.time - a.time
        if (a.time !== undefined) return -1
        if (b.time !== undefined) return 1
        return a.title.toLowerCase().localeCompare(b.title.toLowerCase())
      })
      .slice(0, limit)
      .map(({ slug, title, time, authors, tags }) => ({
        title,
        href: pageHref(slug, base),
        date: time === undefined ? undefined : new Date(time).toISOString(),
        authors,
        tags: tags.map(tagLink),
      }))

  const folderPages: ListingPage[] = Array.from(folders, ([folder, node]) => {
    const slug = joinSegments(folder, "index")
    const note = bySlug.get(slug) ?? bySlug.get(folder)
    const items = node.children.map((child) => {
      if (child.note) return noteItem(child.note)
      return {
        slug: joinSegments(child.slug, "index"),
        title: child.name,
        time: newestBelow(child, timeOf),
        authors: [],
        tags: [],
      }
    })
    return {
      slug,
      title: note?.data.title ?? strings.folder(folder),
      content: note?.id,
      sections: [{ summary: strings.itemsInFolder(items.length), entries: entries(items) }],
    }
  })

  const tagPages: ListingPage[] = [...new Set([...tags.keys(), "index"])].map((tag) => {
    const slug = joinSegments("tags", tag)
    const note = bySlug.get(slug)
    const title = tag === "index" ? strings.tagIndex : strings.tag(tag)
    return {
      slug,
      title: note && note.data.title !== tag ? note.data.title : title,
      content: note?.id,
      summary: tag === "index" ? strings.totalTags(tags.size) : undefined,
      sections:
        tag === "index"
          ? [...tags.keys()]
              .sort((a, b) => a.localeCompare(b))
              .map((tag) => {
                const members = tags.get(tag)!
                const description = bySlug.get(joinSegments("tags", tag))
                return {
                  heading: tagLink(tag),
                  content: description?.data.translation ? undefined : description?.id,
                  summary:
                    strings.itemsWithTag(members.length) +
                    (members.length > tagIndexLimit
                      ? ` ${strings.showingFirst(tagIndexLimit)}`
                      : ""),
                  entries: entries(members.map(noteItem), tagIndexLimit),
                }
              })
          : [
              {
                summary: strings.itemsWithTag(tags.get(tag)!.length),
                entries: entries(tags.get(tag)!.map(noteItem)),
              },
            ],
    }
  })

  const noteSlugs = notes
    .map(({ id }) => id)
    .filter((id) => id !== "404" && !id.endsWith("/index") && !id.startsWith("tags/"))

  // A slug is written to `<slug>.html`, so two pages collide only if their slugs are equal: an
  // alias `a` may stand beside the folder page `a/index`, as Quartz writes both.
  const outputOf = (slug: string) => (slug.endsWith("/") ? slug + "index" : slug)
  const claimed = new Set(
    [...noteSlugs, ...folderPages.map((p) => p.slug), ...tagPages.map((p) => p.slug), "404"].map(
      outputOf,
    ),
  )
  const redirects: { slug: string; href: string }[] = []
  const warnings: string[] = []
  for (const note of notes) {
    for (const alias of note.data.aliases ?? []) {
      const relative = /^\.{1,2}\//.test(alias) && !/\.(md|html)$/.test(alias)
      // as quartz/plugins/emitters/aliases.ts: relative to the simplified slug's parent, where
      // the root index simplifies to "/"
      const from = simplifySlug(note.id) || "/"
      const resolved = relative ? path.join(from, "..", alias) : path.normalize(alias)
      const slug = outputOf(resolved.replace(/^\/+/, ""))
      if (slug === "" || slug === "." || slug === ".." || slug.startsWith("../")) {
        warnings.push(`Skipping invalid alias "${alias}" for "${note.id}"`)
        continue
      }
      if (claimed.has(slug)) {
        warnings.push(
          `Skipping alias "${slug}" for "${note.id}": its output path is already claimed`,
        )
        continue
      }
      claimed.add(slug)
      redirects.push({ slug, href: pageHref(note.id, base) })
    }
  }

  return { noteSlugs, folderPages, tagPages, redirects, warnings }
}
