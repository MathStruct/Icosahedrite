/**
 * Citations (C4, Q-ADR-0015), as Pandoc writes them, of the works in the site's bibliography:
 *
 *     Structured cospans [@baez2020structured, §3; @fong2015] compose.
 *     @baez2020structured [Theorem 3.9] show that …
 *
 * A note that cites ends with its references. One with `bibliography: all` in its frontmatter lists
 * every work, each with the id of its key, and the notes that cite it, which pass 2 fills in.
 */
import type { Element, ElementContent, Root as Hast } from "hast"
import { SKIP, visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { shortNames, type Bibliography, type Entry } from "../bibliography"
import { pageHref } from "../path"
import { stringsFor } from "../strings"
import { useFeature } from "./data"

const text = (value: string): ElementContent => ({ type: "text", value })
const element = (
  tagName: string,
  properties: Element["properties"],
  children: ElementContent[],
): Element => ({ type: "element", tagName, properties, children })

const yearOf = ({ year = "n.d.", suffix = "" }: Entry) => year + suffix

const key = String.raw`[\p{L}\p{N}](?:[\p{L}\p{N}_]|[:.+/-](?=[\p{L}\p{N}]))*`
/** `[… @key …]`, or `@key` with a place in brackets */
const citation = new RegExp(
  String.raw`\[([^\[\]]*?@${key}[^\[\]]*)\]|(?<![\p{L}\p{N}@/._])@(${key})(?:\s\[([^\[\]@]+)\])?`,
  "gu",
)
const single = new RegExp(String.raw`^(.*?)(-?)@(${key})(?:\s*,?\s*(.*))?$`, "su")

/** a title or a note, with its formulas */
const withMath = (value: string): ElementContent[] =>
  value
    .split(/(\$[^$]+\$)/)
    .filter(Boolean)
    .map((part) =>
      /^\$.+\$$/s.test(part)
        ? element("code", { className: ["language-math", "math-inline"] }, [
            text(part.slice(1, -1)),
          ])
        : text(part),
    )

const outside = (href: string, label: string) =>
  element("a", { href, className: ["external"] }, [text(label)])

/** a work as the lists have it */
export function reference(entry: Entry): ElementContent[] {
  const { authors, edited, title, venue, volume, number, pages, doi, arxiv, url, note } = entry
  const names = authors.map(({ family, given }) => (given ? `${given} ${family}` : family))
  const last = names.pop()
  const who = names.length ? `${names.join(", ")} & ${last}` : last
  const place = [
    venue,
    volume && `vol. ${volume}`,
    number && `no. ${number}`,
    pages && `${/[–,-]/.test(pages) ? "pp." : "p."} ${pages}`,
  ].filter(Boolean)
  const links = [
    ...(arxiv ? [outside(`https://arxiv.org/abs/${arxiv}`, `arXiv:${arxiv}`)] : []),
    ...(doi ? [outside(`https://doi.org/${doi}`, `doi:${doi}`)] : []),
  ]
  if (!links.length && url) links.push(outside(url, url.replace(/^https?:\/\/(www\.)?|\/$/g, "")))
  return [
    ...(who ? [text(`${who}${edited ? " (eds.)" : ""} (${yearOf(entry)}). `)] : []),
    element("cite", {}, withMath(title)),
    text(who ? ". " : ` (${yearOf(entry)}). `),
    ...(place.length ? withMath(place.join(", ") + ". ") : []),
    ...(note ? withMath(note.replace(/\.?$/, ". ")) : []),
    ...links.flatMap((link, i) => (i ? [text(" · "), link] : [link])),
  ]
}

const list = (entries: Entry[], id: (entry: Entry) => string, more?: (entry: Entry) => Element) =>
  element(
    "ul",
    { className: ["references"] },
    entries.map((entry) =>
      element("li", { id: id(entry) }, [
        ...reference(entry),
        ...(more ? [text(" "), more(entry)] : []),
      ]),
    ),
  )

/** after the links are resolved, before anything reads the text */
export function rehypeCitations({
  bibliography,
  locale,
  base,
}: {
  bibliography: Bibliography
  locale: string
  base: string
}) {
  return () => (tree: Hast, file: VFile) => {
    if (!bibliography.size) return
    const { slug = "index", frontmatter } = file.data
    const cited = new Set<string>()
    const unknown = new Set<string>()
    // in full, since the note may be embedded in another
    const link = (entry: Entry, label: string) => {
      cited.add(entry.key)
      return element(
        "a",
        {
          href: `${pageHref(slug, base)}#ref-${entry.key}`,
          className: ["citation"],
          title: entry.title.replace(/\$/g, ""),
        },
        [text(label)],
      )
    }

    /** `see @a, §3; @b`, or nothing if a work is not known */
    const group = (inside: string): ElementContent[] | undefined => {
      const parts = inside.split(";").map((part) => part.trim().match(single))
      const entries = parts.map((part) => part && bibliography.get(part[3]))
      if (entries.some((entry) => !entry)) {
        // nothing known: not meant as a citation, unless it looks like nothing else
        if (parts.every(Boolean) && (entries.some(Boolean) || /^-?@\S+$/.test(inside)))
          parts.forEach((part, i) => entries[i] || unknown.add(part![3]))
        return undefined
      }
      return [
        text("("),
        ...parts.flatMap((part, i): ElementContent[] => {
          const [, before, bare, , place] = part!
          const entry = entries[i]!
          const label = bare ? yearOf(entry) : `${shortNames(entry)} ${yearOf(entry)}`
          return [
            text((i ? "; " : "") + (before && before.trimEnd() + " ")),
            link(entry, label),
            text(place ? `, ${place}` : ""),
          ]
        }),
        text(")"),
      ]
    }

    visit(tree, (node, index, parent) => {
      if (node.type === "element" && ["a", "code", "pre", "svg", "script"].includes(node.tagName))
        return SKIP
      if (node.type !== "text" || !parent || index === undefined) return
      const pieces: ElementContent[] = []
      let at = 0
      for (const found of node.value.matchAll(citation)) {
        const [all, inside, name, place] = found
        let put: ElementContent[] | undefined
        if (inside) put = group(inside)
        else {
          const entry = bibliography.get(name)
          if (entry)
            put = [
              link(entry, `${shortNames(entry)} (${yearOf(entry)}${place ? `, ${place}` : ""})`),
            ]
        }
        if (!put) continue
        pieces.push(text(node.value.slice(at, found.index)), ...put)
        at = found.index + all.length
      }
      if (!pieces.length) return
      pieces.push(text(node.value.slice(at)))
      const kept = pieces.filter((piece) => piece.type !== "text" || piece.value)
      parent.children.splice(index, 1, ...kept)
      return [SKIP, index + kept.length]
    })

    for (const name of unknown) file.message(`there is no ${name} in the bibliography`)
    if (cited.size) {
      file.data.citations = [...cited]
      const entries = [...bibliography.values()].filter(({ key }) => cited.has(key))
      tree.children.push(
        element("section", { className: ["references"] }, [
          element("h2", { id: "references" }, [text(stringsFor(locale).references)]),
          list(entries, ({ key }) => `ref-${key}`),
        ]),
      )
    }
    if (frontmatter?.bibliography === "all") {
      const all = list(
        [...bibliography.values()],
        ({ key }) => key,
        ({ key }) => element("span", { dataCited: key }, []),
      )
      file.data.blocks = {
        ...Object.fromEntries(all.children.map((li, i) => [[...bibliography.keys()][i], li])),
        ...file.data.blocks,
      } as Record<string, Element>
      tree.children.push(all)
    }
    if (cited.size || frontmatter?.bibliography === "all") useFeature(file.data, "references")
  }
}

/** the notes that cite each work, in the list of all (pass 2) */
export function fillCitedBy(
  tree: Hast,
  citedBy: ReadonlyMap<string, readonly { slug: string; title: string }[]>,
  base: string,
  locale: string,
) {
  visit(tree, "element", (node) => {
    const { dataCited } = node.properties
    if (typeof dataCited !== "string") return
    delete node.properties.dataCited
    const notes = citedBy.get(dataCited) ?? []
    if (!notes.length) return
    node.properties.className = ["cited-by"]
    node.children = [
      text(stringsFor(locale).citedIn + " "),
      ...notes.flatMap(({ slug, title }, i) => [
        ...(i ? [text(", ")] : []),
        element("a", { href: pageHref(slug, base), className: ["internal"] }, [text(title)]),
      ]),
    ]
  })
}
