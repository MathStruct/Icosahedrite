import { posix as path } from "node:path"
import { isFolderPath, joinSegments, pageHref, segmentPrefixes, simplifySlug } from "./path"

type DateType = "created" | "modified" | "published"

interface NoteData {
  id: string
  data: {
    title: string
    file?: string
    tags?: readonly string[]
    aliases?: readonly string[]
    translation?: string
    dates?: Partial<Record<DateType, string>>
  }
}

interface Link {
  title: string
  href: string
}

interface Entry extends Link {
  tags: Link[]
}

export interface ListingSection {
  heading?: Link
  content?: string
  entries: Entry[]
}

interface ListingPage {
  slug: string
  title: string
  content?: string
  sections: ListingSection[]
}

interface FolderNode {
  slug: string
  name: string
  note?: NoteData
  children: FolderNode[]
}

/** `dateType` is the date the entries are sorted by, the site's `defaultDateType` */
export function buildListings(
  notes: readonly NoteData[],
  base: string,
  dateType: DateType = "modified",
) {
  const timeOf = ({ data }: NoteData) => {
    const date = data.dates?.[dateType]
    return date === undefined ? undefined : Date.parse(date)
  }
  const bySlug = new Map(notes.map((note) => [note.id, note]))
  const visible = notes.filter(({ data }) => !data.translation)
  const folders = new Map<string, FolderNode>()
  const root: FolderNode = { slug: "", name: "", children: [] }
  const tags = new Map<string, NoteData[]>()

  // Quartz's trie stores index notes as the data of the folder node.
  for (const note of visible) {
    const segments = note.id.split("/")
    const fileSegments = note.data.file?.split("/")
    let node = root
    for (const [i, segment] of segments.slice(0, -1).entries()) {
      const slug = joinSegments(node.slug, segment)
      let child = node.children.find((entry) => entry.slug === slug)
      if (!child) {
        child = { slug, name: segment, children: [] }
        node.children.push(child)
      }
      child.name = fileSegments?.[i] ?? segment
      node = child
      if (slug !== "tags") folders.set(slug, node)
    }
    if (segments.at(-1) === "index") {
      node.note ??= note
    } else {
      node.children.push({ slug: note.id, name: note.data.title, note, children: [] })
    }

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
      .map(({ slug, title, tags }) => ({
        title,
        href: pageHref(slug, base),
        tags: tags.map(tagLink),
      }))

  const folderPages: ListingPage[] = Array.from(folders, ([folder, node]) => {
    const slug = joinSegments(folder, "index")
    const note = bySlug.get(slug) ?? bySlug.get(folder)
    const items = node.children.map((child) => {
      if (child.note) return noteItem(child.note)
      const dates = child.children.flatMap(({ note }) => (note && timeOf(note)) ?? [])
      return {
        slug: joinSegments(child.slug, "index"),
        title: child.name,
        time: dates.length ? Math.max(...dates) : Number.MAX_SAFE_INTEGER,
        tags: [],
      }
    })
    return {
      slug,
      title: note?.data.title ?? `Folder: ${folder}`,
      content: note?.id,
      sections: [{ entries: entries(items) }],
    }
  })

  const tagPages: ListingPage[] = [...new Set([...tags.keys(), "index"])].map((tag) => {
    const slug = joinSegments("tags", tag)
    const note = bySlug.get(slug)
    const title = tag === "index" ? "Tag Index" : `Tag: ${tag}`
    return {
      slug,
      title: note && note.data.title !== tag ? note.data.title : title,
      content: note?.id,
      sections:
        tag === "index"
          ? [...tags.keys()]
              .sort((a, b) => a.localeCompare(b))
              .map((tag) => {
                const description = bySlug.get(joinSegments("tags", tag))
                return {
                  heading: tagLink(tag),
                  content: description?.data.translation ? undefined : description?.id,
                  entries: entries(tags.get(tag)!.map(noteItem), 10),
                }
              })
          : [{ entries: entries((tags.get(tag) ?? []).map(noteItem)) }],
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
