/**
 * What of a note a learner can be asked (F2, Q-SPEC-003 §2): its flashcards, and the exercises,
 * theorems and definitions if its frontmatter asks for them (`items: [exercise, theorem]`).
 *
 * An item is found before math is rendered, when a formula is still its source, for the text its
 * hash is made of. What it shows is kept as places in the note's tree (`Part`) and read once the
 * page is made (`../items.ts`), so that it is what the page shows.
 */
import { createHash } from "node:crypto"
import type { Element, ElementContent, Root as Hast, RootContent } from "hast"
import { toString } from "hast-util-to-string"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import type { TheoremKind } from "./theorems"

export type ItemKind = "flashcard" | "exercise" | "theorem" | "definition" | "program"
export type Ask = "recall" | "fill" | "solve" | "prove" | "state" | "play"

/** a theorem or the like as `rehypeTheorems` leaves it */
export interface Statement {
  kind: TheoremKind
  node: Element
  /** what holds its text: `node`, or the part that folds */
  content: Element
  /** "Theorem 3 (Yoneda).", which is in the text or the summary */
  label: Element
  /** the same as text */
  title: string
  named: boolean
  id?: string
}

type Node = RootContent | ElementContent
/** the children of an element, or what stands between two of its children */
type Part = { of: Element | Hast; from?: Node; to?: Node; name?: boolean }

export interface ItemSource {
  id: string
  kind: ItemKind
  ask: Ask
  title: string
  front: Part[]
  back: Part[]
  hints: Part[]
  hidden: boolean
  hash: string
  /** a program card's module, by its root-relative address (`programs.ts`) */
  program?: { name: string; address: string; parameters: string }
}

/** what belongs to no part: labels, hints, and proofs and solutions, which are parts of their own */
type Left = ReadonlySet<Node>

export interface NoteItems {
  items: ItemSource[]
  left: Left
  /** what the note asks for and cannot be an item, and why */
  problems: string[]
}

const theoremKinds = ["theorem", "lemma", "proposition", "corollary"]
const askable = ["flashcard", "exercise", "theorem", "definition"]
const isHeading = (node: Node) => node.type === "element" && /^h[1-6]$/.test(node.tagName)

/** a copy of a part's nodes */
export function nodesOf(part: Part, left: Left): ElementContent[] {
  const { of, from, to, name } = part
  let nodes = of.children as Node[]
  // "Theorem 3 (", the name, ")", "."
  if (name) nodes = nodes.slice(1, -2)
  if (to) nodes = nodes.slice(from ? nodes.indexOf(from) + 1 : 0, nodes.indexOf(to))
  const copy = (nodes: readonly Node[]): ElementContent[] =>
    nodes.flatMap((node) => {
      if (left.has(node)) return []
      if (node.type !== "element") return [structuredClone(node) as ElementContent]
      const children = copy(node.children)
      const [first] = children
      if (left.has(node.children[0]) && first?.type === "text")
        first.value = first.value.trimStart()
      // the paragraph of a label alone
      const emptied = node.children.length > 0 && !children.some(says)
      if (node.tagName === "p" && emptied) return []
      return [{ ...node, properties: structuredClone(node.properties), children }]
    })
  return copy(nodes)
}
const says = (node: Node) => node.type !== "text" || node.value.trim() !== ""

export const digest = (text: string): string =>
  createHash("sha256").update(text).digest("hex").slice(0, 16)

const reduced = (text: string) => text.replace(/\s+/g, " ").trim()

/** the text of a part, with formulas as written and images by their address */
function textOf(part: Part, left: Left): string {
  const tree: Hast = { type: "root", children: nodesOf(part, left) }
  visit(tree, "element", (node, index, parent) => {
    if (typeof node.properties.src === "string")
      parent!.children[index!] = { type: "text", value: ` ${node.properties.src} ` }
  })
  return reduced(toString(tree))
}

/** a frontmatter's `items`: a list, or names with commas */
function asked(value: unknown): string[] {
  const list = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : []
  return list.map((name) => String(name).trim().toLowerCase()).filter(Boolean)
}

const shortened = (text: string, most = 80) => {
  const letters = [...text]
  return letters.length <= most
    ? text
    : letters
        .slice(0, most - 1)
        .join("")
        .trimEnd() + "…"
}

/** a gap card's text with "…" for its gaps */
function gapTitle(part: Part, left: Left): string {
  const tree: Hast = { type: "root", children: nodesOf(part, left) }
  visit(tree, (node) => {
    if (node.type === "text") node.value = withoutClozes(node.value)
    if (node.type === "element" && [node.properties.className].flat().includes("text-highlight"))
      node.children = [{ type: "text", value: "…" }]
  })
  return shortened(reduced(toString(tree)))
}

/** `\cloze{x_{1}}` → `…` */
function withoutClozes(text: string): string {
  const start = text.search(/\\cloze\s*\{/)
  if (start < 0) return text
  let depth = 0
  for (let i = text.indexOf("{", start); i < text.length; i++) {
    if (text[i] === "\\") i++
    else if (text[i] === "{") depth++
    else if (text[i] === "}" && --depth === 0)
      return text.slice(0, start) + "…" + withoutClozes(text.slice(i + 1))
  }
  return text
}

/** after `rehypeTheorems`, before math */
export function rehypeItems() {
  return (tree: Hast, file: VFile) => {
    const { frontmatter, statements = [], translation } = file.data
    if (translation) return
    const wanted = new Set(asked(frontmatter?.items))
    const problems = [...wanted]
      .filter((kind) => !askable.includes(kind))
      .map((kind) => `\`items: ${kind}\` (no such kind)`)
    const items: ItemSource[] = []
    const left = new Set<Node>()
    for (const { kind, node, label } of statements) {
      left.add(label)
      if (["hint", "proof", "solution"].includes(kind)) left.add(node)
    }

    const parents = new Map<Node, Element | Hast>()
    const byNode = new Map(statements.map((statement) => [statement.node as Node, statement]))
    if (statements.length)
      visit(tree, "element", (node, _index, parent) => {
        if (byNode.has(node) || isHeading(node)) parents.set(node, parent as Element | Hast)
      })
    const within = ({ node }: Statement, kind: TheoremKind) =>
      statements.filter((s) => s.kind === kind && s.node !== node && contains(node, s.node))

    /** the statements after one, up to a heading or the next that can be an item */
    const after = (statement: Statement): Statement[] => {
      const siblings: readonly Node[] = parents.get(statement.node)?.children ?? []
      const found: Statement[] = []
      for (const node of siblings.slice(siblings.indexOf(statement.node) + 1)) {
        if (isHeading(node)) break
        const next = byNode.get(node)
        if (next && kindOf(next.kind)) break
        if (next) found.push(next)
      }
      return found
    }

    const add = (
      item: Omit<ItemSource, "id" | "hidden" | "hash" | "hints"> & {
        id?: string
        hints: Statement[]
      },
    ) => {
      const { id, title } = item
      if (id === undefined) return void problems.push(`${title} (no id)`)
      // an id used twice is reported by who gives it
      if (items.some((other) => other.id === id)) return
      const hints = item.hints.map(({ content }) => ({ of: content }))
      const text = (parts: Part[]) => parts.map((part) => textOf(part, left)).join("\n")
      const hidden = frontmatter?.hidden ?? (item.ask === "solve" || item.ask === "prove")
      items.push({
        ...item,
        id,
        hints,
        hidden: hidden === true || hidden === "true",
        hash: digest(
          [
            ...[text(item.front), text(item.back), text(hints)],
            ...(item.program ? [item.program.name, item.program.parameters] : []),
          ].join("\n"),
        ),
      })
    }

    const claimed = new Set<Statement>()
    for (const statement of statements) {
      const { node, content, label, title, id, named } = statement
      const kind = kindOf(statement.kind)
      if (kind === "flashcard") {
        const hints = within(statement, "hint")
        const fold = content !== node
        const front = [{ of: fold ? label : content }]
        const program = programIn(content)
        if (fold && program) {
          left.add(program.node)
          front.push({ of: content })
          const name = shortened(reduced(title))
          const { node: _, ...module } = program
          add({
            ...{ id, kind: "program", ask: "play", title: name, front, back: [], hints },
            program: module,
          })
          continue
        }
        // without a back, or without a gap: reported by `rehypeTheorems`
        if (fold ? !textOf({ of: content }, left) : !hasGap(content)) continue
        if (fold) {
          const back = [{ of: content }]
          add({ id, kind, ask: "recall", title: shortened(reduced(title)), front, back, hints })
        } else
          add({ id, kind, ask: "fill", title: gapTitle(front[0], left), front, back: [], hints })
      } else if (kind === "exercise" || kind === "theorem") {
        const reply = kind === "exercise" ? "solution" : "proof"
        const next = after(statement)
        const replies = [...within(statement, reply), ...next.filter((s) => s.kind === reply)]
        for (const s of replies) claimed.add(s)
        if (!wanted.has(kind)) continue
        const last = next.findIndex((s) => s === replies.at(-1))
        const hints = [
          ...within(statement, "hint"),
          ...next.slice(0, Math.max(last, 0)).filter((s) => s.kind === "hint"),
        ]
        const text = [{ of: content }]
        const back = replies.map((s) => ({ of: s.content }))
        if (replies.length) {
          const own = kind === "exercise" ? (id ?? replies.find((s) => s.id)?.id) : id
          const ask = kind === "exercise" ? "solve" : "prove"
          add({ id: own, kind, ask, title, front: text, back, hints })
        } else if (kind === "exercise") problems.push(`${title} (no solution)`)
        else if (!named) problems.push(`${title} (neither a proof nor a name)`)
        else
          add({
            id,
            kind,
            ask: "state",
            title,
            front: [{ of: label, name: true }],
            back: text,
            hints,
          })
      } else if (kind === "definition" && wanted.has(kind)) {
        const [front, back] = [[{ of: label, name: true }], [{ of: content }]]
        const hints = within(statement, "hint")
        if (named) add({ id, kind, ask: "state", title, front, back, hints })
        else problems.push(`${title} (no name)`)
      }
    }

    // exercises that are a heading, a text and a solution
    const headed = new Map<Node, Statement[]>()
    for (const statement of wanted.has("exercise") ? statements : []) {
      if (statement.kind !== "solution" || claimed.has(statement)) continue
      const parent = parents.get(statement.node)
      const siblings: readonly Node[] = parent?.children ?? []
      const heading = siblings.slice(0, siblings.indexOf(statement.node)).findLast(isHeading)
      if (!heading) problems.push(`${statement.title} (no exercise)`)
      else headed.set(heading, [...(headed.get(heading) ?? []), statement])
    }
    for (const [heading, solutions] of headed) {
      const parent = parents.get(heading)!
      const [from, to] = [heading, solutions[0].node]
      const siblings = parent.children as Node[]
      const last = siblings.indexOf(solutions.at(-1)!.node)
      const hints = siblings
        .slice(siblings.indexOf(heading), last)
        .flatMap((node) => byNode.get(node) ?? [])
        .filter(({ kind }) => kind === "hint")
      const title = reduced(toString(heading as Element))
      const text = { of: parent, from, to }
      // what is asked may be all in the heading
      const front = textOf(text, left) ? [text] : [{ of: heading as Element }]
      const back = solutions.map(({ content }) => ({ of: content }))
      const id = solutions.find((s) => s.id)?.id
      add({ id, kind: "exercise", ask: "solve", title, front, back, hints })
    }

    // in the order of the text
    const at = new Map<string, number>()
    visit(tree, "element", ({ properties: { id } }) => {
      if (typeof id === "string" && !at.has(id)) at.set(id, at.size)
    })
    items.sort((a, b) => at.get(a.id)! - at.get(b.id)!)
    file.data.items = { items, left, problems }
  }
}

const kindOf = (kind: TheoremKind): ItemKind | undefined =>
  theoremKinds.includes(kind) ? "theorem" : askable.includes(kind) ? (kind as ItemKind) : undefined

function contains(outer: Element, inner: Element): boolean {
  return outer.children.some(
    (child) => child === inner || (child.type === "element" && contains(child, inner)),
  )
}

/** the first program in a card */
function programIn(card: Element) {
  let node: Element | undefined
  visit(card, "element", (inner) => {
    if (!node && inner.properties.dataProgram !== undefined) node = inner
  })
  if (!node) return undefined
  const { dataName, dataProgram, dataParameters } = node.properties
  const [name, address, parameters] = [dataName, dataProgram, dataParameters].map(String)
  return { node, name, address, parameters }
}

/** before math is rendered */
export function hasGap(card: Element): boolean {
  let found = false
  visit(card, (node) => {
    if (node.type === "text") found ||= /\\cloze\s*\{/.test(node.value)
    if (node.type === "element")
      found ||= [node.properties.className].flat().includes("text-highlight")
  })
  return found
}
