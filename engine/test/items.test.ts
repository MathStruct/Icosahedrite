import assert from "node:assert/strict"
import { test } from "node:test"
import { ankiDeck } from "../src/lib/anki"
import {
  deckList,
  itemFile,
  itemList,
  itemPage,
  requirementsOf,
  resolveDecks,
  type ItemPage,
} from "../src/lib/items"
import { renderMarkdown, type RenderedNote } from "../src/lib/markdown"
import type { PageContext } from "../src/lib/pages"
import { slugIndex } from "../src/lib/path"
import { linkIndex } from "../src/lib/siteIndex"
import { digest } from "../src/lib/transformers/items"
import type { MathEngine } from "../src/lib/transformers/math"

/** the items of a small site at `example.org/S`, by page */
async function site(
  bodies: Record<string, string>,
  frontmatter: Record<string, unknown> = {},
  math?: MathEngine[],
) {
  const index = slugIndex([...Object.keys(bodies), "Old"])
  const notes = new Map<string, RenderedNote>()
  for (const [slug, body] of Object.entries(bodies))
    notes.set(slug, await renderMarkdown(slug, body, { index, base: "/S", math }, frontmatter))
  const redirects = new Map([["Old", "A"]])
  const inputs = [...notes].map(([slug, n]) => ({ ...n, slug, file: slug, aliases: [] }))
  const files = new Set([...index.values()].flat().map((slug) => `${slug}.html`))
  const ctx: PageContext = {
    index: { ...linkIndex(inputs, redirects, "/S"), files },
    notes,
    base: "/S",
    addedPaths: [],
    locale: "en-US",
    notFoundText: "",
    warn: () => {},
  }
  const pages = [...notes.keys()].flatMap(
    (slug) => itemPage(slug, ctx, { origin: "https://example.org" }) ?? [],
  )
  const problems = [...notes.values()].flatMap((note) => note.items?.problems ?? [])
  return { ctx, pages, problems, index, redirects, items: pages.flatMap((page) => page.items) }
}
const all = { items: ["exercise", "theorem", "definition"] }
const brief = ({ items }: { items: ItemPage["items"] }) =>
  items.map(({ id, kind, ask, title, hidden }) => [id, kind, ask, title, hidden].join(" | "))

test("flashcards are items without being asked for, others are not", async () => {
  const { pages, problems } = await site({
    A: "> [!flashcard] What is $x$?\n> An *unknown*.\n>\n> > [!hint]\n> > Look.\n\n^c\n\n> [!flashcard] No id\n> x\n\n> [!theorem] T\n> t\n\n^t",
    B: "nothing",
  })
  assert.equal(pages.length, 1)
  const [page] = pages
  assert.deepEqual([page.page, page.lang], ["A", "en"])
  assert.deepEqual(brief(page), ["c | flashcard | recall | What is x? | false"])
  const [{ front, back, hints, gaps, needs, offline }] = page.items
  assert.match(front, /^<p>What is <span class="katex">.*\?<\/p>$/)
  assert.equal(back, "<p>An <em>unknown</em>.</p>")
  assert.deepEqual(hints, ["<p>Look.</p>"])
  assert.deepEqual([gaps, needs, offline], [0, ["katex"], true])
  assert.deepEqual(problems, ["No id (no id)"])
})

test("gaps are numbered in the order of the text, those in formulas too", async () => {
  const body =
    "> [!flashcard]\n> A ==b== and $\\frac{\\cloze{c_{1}}}{2}$ and ==$d$==.\n\n^g\n\n> [!flashcard] F\n> A ==mark==.\n\n^f"
  const { items } = await site({ A: body })
  const [card, titled] = items
  const gaps = (html: string) => [...html.matchAll(/data-gap="(\d+)"/g)].map((m) => m[1])
  assert.deepEqual(gaps(card.front), ["1", "2", "3"])
  assert.deepEqual([card.gaps, card.ask, card.back], [3, "fill", ""])
  assert.equal(card.title, "A … and \\frac{…}{2} and ….")
  // no gap: the card has a front
  assert.deepEqual([gaps(titled.back), titled.gaps], [[], 0])
  const [mathjax] = (await site({ A: body }, {}, ["mathjax"])).items
  assert.deepEqual([gaps(mathjax.front), mathjax.gaps], [["1", "2", "3"], 3])
})

test("exercises: a heading with its solution, or a callout", async () => {
  const { items, problems } = await site(
    {
      A: `## Exercise 1

Show $x$.

> [!hint]
> Try.

> [!solution] 1
> Shown.

^sol-1

## Prove it

> [!solution]
> Done.

^sol-2

> [!exercise] 3 Cups
> Count.
>
> > [!hint]
> > Two.
>
> > [!solution]
> > Five.

^ex-3

> [!exercise] 4
> After.

> [!solution] a
> One.

^sol-4

> [!solution] b
> Two.

> [!exercise] 5
> Open.

^ex-5
`,
    },
    all,
  )
  assert.deepEqual(brief({ items }), [
    "sol-1 | exercise | solve | Exercise 1 | true",
    "sol-2 | exercise | solve | Prove it | true",
    "ex-3 | exercise | solve | Exercise 3 (Cups) | true",
    "sol-4 | exercise | solve | Exercise 4 | true",
  ])
  const [one, two, three, four] = items
  assert.match(one.front, /^<p>Show <span class="katex">(?!.*(Try|Shown))/s)
  assert.deepEqual([one.back, one.hints], ["<p>Shown.</p>", ["<p>Try.</p>"]])
  assert.equal(two.front, "<p>Prove it</p>")
  assert.deepEqual(
    [three.front, three.back, three.hints],
    ["<p>Count.</p>", "<p>Five.</p>", ["<p>Two.</p>"]],
  )
  assert.match(four.back, /One\..*Two\./s)
  assert.deepEqual(problems, ["Exercise 5 (no solution)"])
})

test("theorems ask for the proof, or for the statement by the name", async () => {
  const { items, problems } = await site(
    {
      A: "> [!lemma] Zorn\n> z\n\n^z\n\n> [!remark]\n> r\n\n> [!proof]\n> p\n\n> [!theorem] On $y$\n> s\n\n^y\n\n# H\n\n> [!proof]\n> not of it\n\n> [!theorem]\n> u\n\n^u\n\n> [!definition] Set\n> d\n\n^s",
    },
    all,
  )
  assert.deepEqual(brief({ items }), [
    "z | theorem | prove | Lemma 1 (Zorn) | true",
    "y | theorem | state | Theorem 2 (On y) | false",
    "s | definition | state | Definition (Set) | false",
  ])
  assert.deepEqual([items[0].front, items[0].back], ["<p>z</p>", "<p>p</p>"])
  assert.match(items[1].front, /^<p>On <span class="katex">.*<\/span><\/p>$/)
  assert.deepEqual([items[2].front, items[2].back], ["<p>Set</p>", "<p>d</p>"])
  assert.deepEqual(problems, ["Theorem 3 (neither a proof nor a name)"])
})

test("`hidden` in the frontmatter decides for the note; an unknown kind is reported", async () => {
  const body = "> [!lemma] Zorn\n> z\n\n^z\n\n> [!proof]\n> p"
  const { items } = await site({ A: body }, { items: "theorem", hidden: false })
  assert.equal(items[0].hidden, false)
  const { problems } = await site({ A: body }, { items: ["lemmas"] })
  assert.deepEqual(problems, ["`items: lemmas` (no such kind)"])
})

test("on another host: full addresses, nothing that runs, links to theorems named", async () => {
  const { items } = await site({
    A: '> [!flashcard] F\n> [[B]], [[B#^t]], [[Gone]], [x](#here) ![](p.png)\n> <b id="i" onclick="x()">b</b><script>x()</script>\n\n^c\n\n> [!flashcard] G\n> ![](https://other.org/q.png)\n\n^d',
    B: "> [!theorem] T\n> t\n\n^t",
  })
  const [{ back, files, offline }, other] = items
  assert.match(back, /href="https:\/\/example\.org\/S\/B"/)
  assert.match(back, /href="https:\/\/example\.org\/S\/B#t"[^>]*>Theorem \(T\) in <em>B<\/em>/)
  assert.match(back, /<span class="broken-link"/)
  assert.match(back, /href="https:\/\/example\.org\/S\/A#here"/)
  assert.doesNotMatch(back, /script|onclick| id=|data-slug|data-ref/)
  assert.deepEqual([files, offline], [["https://example.org/S/p.png"], true])
  assert.equal(other.offline, false)
})

test("the hash is of what is written, not of how it is shown", async () => {
  const card = (back: string) => `> [!flashcard] F\n> ${back}\n\n^c`
  const hash = async (body: string, math?: MathEngine[]) =>
    (await site({ A: body }, {}, math)).items[0].hash
  const first = await hash(card("$x$ and   y"))
  assert.match(first, /^[0-9a-f]{16}$/)
  assert.equal(await hash("before\n\n" + card("$x$ and\n> y")), first)
  assert.equal(await hash(card("$x$ and y"), ["mathjax"]), first)
  assert.notEqual(await hash(card("$x$ and z")), first)
})

test("the list names the pages with the hash of their file, and the styles in use", async () => {
  const { pages } = await site({ A: "> [!flashcard] $x$\n> y\n\n^c" })
  const list = itemList(
    { pages, requires: {}, moved: { Old: "A" } },
    { siteUrl: "example.org/S", pageTitle: "S" },
    { katex: ["https://example.org/k.css"], tikz: ["t.css"] },
  )
  assert.deepEqual(list.styles, { katex: ["https://example.org/k.css"] })
  const file = itemFile(pages[0])
  assert.deepEqual(list.pages, [
    {
      page: "A",
      title: "A",
      hash: digest(file),
      bytes: Buffer.byteLength(file),
      items: [{ id: "c", kind: "flashcard", title: "x" }],
    },
  ])
})

test("decks: a card, a page, an old name, another site; what is not there is reported", async () => {
  const card = (id: string) => `> [!flashcard] F\n> b\n\n^${id}\n\n`
  const { pages, index, redirects } = await site({
    A: card("Card-1") + card("c2"),
    "f/B": card("b"),
  })
  const warnings: string[] = []
  const decks = resolveDecks(
    new Map([
      [
        "decks/first.yaml",
        "title: First\ndescription: d\nitems:\n  - B#^b\n  - A   # all\n  - A#^card-1\n  - Old#^c2\n  - https://example.org/S/f/B#b\n  - https://example.org/T/X#y\n  - https://example.org/T/Z\n  - Gone\n  - A#^c3",
      ],
      ["decks/Bad Name.yaml", "title: x"],
      ["decks/none.yaml", "title: x"],
      ["decks/broken.yaml", "title: [x"],
    ]),
    pages,
    { siteUrl: "example.org/S", index, redirects },
    (m) => warnings.push(m),
  )
  assert.deepEqual(deckList({ decks }), {
    format: 1,
    decks: [
      {
        id: "example.org/S/decks/first",
        title: "First",
        description: "d",
        items: [
          "example.org/S/f/B#b",
          "example.org/S/A#Card-1",
          "example.org/S/A#c2",
          "example.org/T/X#y",
          "example.org/T/Z",
        ],
      },
    ],
  })
  assert.equal(warnings.length, 4)
  assert.equal(warnings[0], "decks/first.yaml: no items at Gone, A#^c3")
})

test("a deck for Anki has formulas for its MathJax and gaps as clozes", async () => {
  const { ctx } = await site({
    A:
      "> [!flashcard] What is $x^{y^{2}}$?\n> $$\n> a :: b\n> $$\n>\n> > [!hint]\n> > Look.\n\n^c\n\n" +
      "> [!flashcard]\n> A ==b== and $\\frac{\\cloze{c_{1}}}{2^{x_{1}}}$ and ==$d$==.\n\n^g",
  })
  const items = ["example.org/S/A#c", "example.org/S/A#g", "other.org/B#x"]
  const { file, elsewhere } = await ankiDeck(
    { id: "example.org/S/decks/d", title: "D", items },
    ctx,
    {
      siteUrl: "example.org/S",
      origin: "https://example.org",
    },
  )
  assert.equal(elsewhere, 1)
  assert.ok(file.includes("#deck:D\n"))
  assert.ok(file.includes("What is \\(x^{y^{2}}\\)?<details><summary>Hint</summary>"))
  assert.ok(file.includes("\\[a :: b\\]"))
  const gapped = "A {{c1::b}} and \\(\\frac{{{c2::c_{1} }} }{2^{x_{1} } }\\) and {{c3::\\(d\\)}}."
  assert.ok(file.includes(gapped), file)
})

test("what pages require: step by step, through a page without items, in a circle", () => {
  const titles = ["A", "B", "C", "D", "cards/x"].map((slug) => [slug, { title: `The ${slug}` }])
  const needs = (...to: string[]) => to.map((to) => ({ to, type: "requires" }))
  const index = {
    targets: new Map(titles as [string, never][]),
    cards: new Map([["cards/x", "cards/sets#x"]]),
    edges: new Map([
      ["A", [...needs("B", "cards/x", "gone", "A"), { to: "D", type: "related" }]],
      ["B", needs("C")],
      ["C", needs("A")],
      ["D", needs("A")],
    ]),
  }
  assert.deepEqual(requirementsOf(["A"], index), {
    A: [
      { page: "B", title: "The B" },
      { page: "cards/sets#x", title: "The cards/x" },
    ],
    B: [{ page: "C", title: "The C" }],
    C: [{ page: "A", title: "The A" }],
  })
  assert.deepEqual(requirementsOf(["X"], index), {})
})
