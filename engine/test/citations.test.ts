import assert from "node:assert/strict"
import test from "node:test"
import {
  makeBibliography,
  parseBibtex,
  parseHayagriva,
  plainText,
  shortNames,
} from "../src/lib/bibliography"
import { renderMarkdown, slugIndex } from "../src/lib/markdown"

const bib = String.raw`
% a comment, with an @ in it
@string{tac = "Theory and Applications of Categories"}
@article{baez2020structured,
  author = {Baez, John C. and Courser, Kenny},
  title = {Structured {C}ospans and $\infty$-categories},
  journal = tac # {},
  volume = {35}, pages = "1771--1822", year = 2020,
  eprint = {1911.04630}, archivePrefix = {arXiv}
}
@book{fong2019, author = "Brendan Fong and David I. Spivak", title = {Seven Sketches}, year = {2019},
  publisher = {Cambridge University Press}, doi = {https://doi.org/10.1017/9781108668804}}
@misc{b, author = {{The Univalent Foundations Program}}, title = {HoTT}, year = {2013}, url={https://homotopytypetheory.org/}}
@article{s1, author = {Soboci{\'n}ski, Pawe{\l} and M{\"u}ller, A. and van Beethoven, L.}, title = {A}, year = {2018}}
@article{s2, author = {Pawe\l{} Soboci\'nski and A. M\"uller and Ludwig van Beethoven}, title = {B}, year = {2018}}
@misc{untitled, year = {2000}}
`
const { entries, problems } = parseBibtex(bib)
const bibliography = makeBibliography(entries)
const render = (body: string, frontmatter = {}) =>
  renderMarkdown(
    "a/Note",
    body,
    { index: slugIndex(["a/Note"]), base: "/S", bibliography },
    frontmatter,
  )
const words = (html: string) => html.replace(/<[^>]*>/g, "")

test("BibTeX is read", () => {
  assert.deepEqual(problems, ["untitled has no title"])
  assert.deepEqual(bibliography.get("baez2020structured"), {
    key: "baez2020structured",
    authors: [
      { family: "Baez", given: "John C." },
      { family: "Courser", given: "Kenny" },
    ],
    title: "Structured Cospans and $\\infty$-categories",
    venue: "Theory and Applications of Categories",
    ...{ year: "2020", volume: "35", pages: "1771–1822", arxiv: "1911.04630" },
  })
  assert.equal(bibliography.get("fong2019")!.doi, "10.1017/9781108668804")
  assert.deepEqual(bibliography.get("b")!.authors, [
    { family: "The Univalent Foundations Program" },
  ])
  const [one, two] = ["s1", "s2"].map((key) => bibliography.get(key)!)
  assert.deepEqual(
    one.authors.map(({ family }) => family),
    ["Sobociński", "Müller", "van Beethoven"],
  )
  assert.deepEqual(
    two.authors.map(({ family }) => family),
    ["Sobociński", "Müller", "van Beethoven"],
  )
  assert.equal(shortNames(one), "Sobociński et al.")
  assert.deepEqual([one.suffix, two.suffix].sort(), ["a", "b"])
  assert.equal(plainText("\\c{S}\\.I \\emph{x} \\& {\\o}re"), "Şİ x & øre")
})

test("Hayagriva is read into the same form", () => {
  const { entries } = parseHayagriva(`
baez:
  type: Article
  title: Structured Cospans
  author: ["Baez, John C.", "Courser, Kenny"]
  date: 2020-08
  page-range: 1771-1822
  serial-number: { arxiv: "1911.04630" }
  parent: { type: Periodical, title: TAC, volume: 35 }
`)
  assert.deepEqual(entries[0], {
    key: "baez",
    authors: [
      { family: "Baez", given: "John C." },
      { family: "Courser", given: "Kenny" },
    ],
    title: "Structured Cospans",
    ...{ year: "2020", venue: "TAC", volume: "35", pages: "1771–1822", arxiv: "1911.04630" },
  })
})

test("citations, and the references below", async () => {
  const { html, messages, citations, links } = await render(
    "Cospans [see @baez2020structured, §3; @fong2019] compose. @fong2019 [ch. 6] and [-@fong2019].\n\nBy @s1 and @b.",
  )
  const [body, list] = html.split('<section class="references">')
  assert.equal(
    words(body).replace(/\s+/g, " ").trim(),
    "Cospans (see Baez &#x26; Courser 2020, §3; Fong &#x26; Spivak 2019) compose. " +
      "Fong &#x26; Spivak (2019, ch. 6) and (2019). " +
      "By Sobociński et al. (2018a) and The Univalent Foundations Program (2013).",
  )
  assert.match(body, /<a href="\/S\/a\/Note#ref-fong2019" class="citation" title="Seven Sketches">/)
  assert.equal(list.match(/<li id="ref-/g)?.length, 4)
  assert.match(list, /class="katex"/)
  assert.match(
    words(list),
    /Brendan Fong &#x26; David I. Spivak \(2019\). Seven Sketches. Cambridge/,
  )
  assert.match(list, /href="https:\/\/arxiv.org\/abs\/1911.04630"/)
  assert.deepEqual([messages, links], [[], []])
  assert.deepEqual(citations.sort(), ["b", "baez2020structured", "fong2019", "s1"])
})

test("what is no citation stays, and an unknown work is reported", async () => {
  const { html, messages } = await render(
    "Mail x@fong2019 or @someone, `@fong2019`, [@nobody2000], [a @b.c thing] and @fong2019x.",
  )
  assert.doesNotMatch(html, /class="citation"/)
  assert.deepEqual(messages, ["there is no nobody2000 in the bibliography"])
  const none = await renderMarkdown("n", "[@x]", { index: new Map(), base: "" })
  assert.match(none.html, /\[@x\]/)
  assert.deepEqual(none.messages, [])
})

test("a note with all works has the key as each one's id", async () => {
  const { html, blocks, features } = await render("All.", { bibliography: "all" })
  assert.match(html, /<li id="fong2019">.*<span data-cited="fong2019"><\/span><\/li>/)
  assert.ok(blocks.fong2019)
  assert.ok(features.includes("references"))
})
