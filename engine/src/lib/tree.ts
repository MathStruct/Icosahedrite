/**
 * The vault as a tree of folders, as Quartz's `FileTrieNode` builds it (`quartz/util/fileTrie.ts`):
 * an index note is the note of its folder. Used by the folder pages, the breadcrumbs and the
 * explorer. Translations are not in it.
 */
import type { ExplorerNode } from "./explorer"
import { joinSegments, pageHref } from "./path"

export interface TreeNote {
  id: string
  data: { title: string; file?: string; translation?: unknown }
}

export interface TreeNode<N extends TreeNote> {
  /** without a trailing `index`: `a/b` for the folder `a/b/`, `""` for the root */
  slug: string
  /** the folder's name in the vault, or the note's title */
  name: string
  /** a note, or a folder's index note */
  note?: N
  folder: boolean
  children: TreeNode<N>[]
}

export function buildTree<N extends TreeNote>(notes: readonly N[]) {
  const root: TreeNode<N> = { slug: "", name: "", folder: true, children: [] }
  /** the folders by slug, without the one of the tag pages */
  const folders = new Map<string, TreeNode<N>>()
  for (const note of notes) {
    if (note.data.translation) continue
    const segments = note.id.split("/")
    // a symbol's file is its source (`code.ts`), and says nothing of its folder
    const { file } = note.data
    const fileSegments = file && /\.(md|card)$/.test(file) ? file.split("/") : undefined
    let node = root
    for (const [i, segment] of segments.slice(0, -1).entries()) {
      const slug = joinSegments(node.slug, segment)
      let child = node.children.find((entry) => entry.slug === slug)
      if (!child) {
        child = { slug, name: segment, folder: true, children: [] }
        node.children.push(child)
      }
      child.folder = true
      child.name = fileSegments?.[i] ?? segment
      node = child
      if (slug !== "tags") folders.set(slug, node)
    }
    if (segments.at(-1) === "index") node.note ??= note
    else
      node.children.push({
        slug: note.id,
        // the folder says the module
        name: file && !fileSegments ? segments.at(-1)! : note.data.title,
        note,
        folder: false,
        children: [],
      })
  }
  return { root, folders }
}

const titleOf = ({ note, name }: TreeNode<TreeNote>) =>
  note && note.data.title !== "index" ? note.data.title : name

const slugOf = (node: TreeNode<TreeNote>) =>
  node.folder ? joinSegments(node.slug, "index") : node.slug

export interface Crumb {
  title: string
  href: string
}

/** the way from the root to the page `slug`, itself included; empty if it is not in the tree */
export function breadcrumbs(
  root: TreeNode<TreeNote>,
  slug: string,
  base: string,
  home: string,
): Crumb[] {
  const crumbs: Crumb[] = [{ title: home, href: pageHref("index", base) }]
  let node: TreeNode<TreeNote> | undefined = root
  for (const segment of segmentsOf(slug)) {
    const next: string = joinSegments(node.slug, segment)
    node = node.children.find((child) => child.slug === next)
    if (!node) return []
    // a folder's name may be a slug (`category-theory`); a title is shown as it is written
    const title = titleOf(node)
    crumbs.push({
      title: node.note ? title : title.replaceAll("-", " "),
      href: pageHref(slugOf(node), base),
    })
  }
  return crumbs
}

function segmentsOf(slug: string): string[] {
  const segments = slug.split("/")
  return segments.at(-1) === "index" ? segments.slice(0, -1) : segments
}

/**
 * The explorer's tree: folders first, then by title, numbers by value; `folderOrder` names
 * folders (their slug's last segment) that come before the others, at every level. The folder of
 * the code's symbols is one entry, a link to its page: every page has this tree.
 */
export function explorerTree(
  root: TreeNode<TreeNote>,
  folderOrder: readonly string[] = [],
): ExplorerNode[] {
  const { compare } = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
  const rank = ([, segment, children]: ExplorerNode) => {
    if (!children) return folderOrder.length + 1
    const i = folderOrder.indexOf(segment)
    return i < 0 ? folderOrder.length : i
  }
  /** nothing but pages of the code's symbols (`code.ts`), of which there may be thousands */
  const isCode = ({ note, children }: TreeNode<TreeNote>): boolean =>
    note?.data.file ? !/\.(md|card)$/.test(note.data.file) : children.every(isCode)
  const convert = (nodes: TreeNode<TreeNote>[]): ExplorerNode[] =>
    nodes
      .map((node): ExplorerNode => {
        const segment = node.slug.split("/").at(-1)!
        if (node.children.length && !isCode(node))
          return [titleOf(node), segment, convert(node.children)]
        return [titleOf(node), segment + (node.folder ? "/" : "")]
      })
      .sort((a, b) => rank(a) - rank(b) || compare(a[0], b[0]))
  return convert(root.children.filter(({ slug }) => slug !== "tags"))
}
