/**
 * The search: a window over the page, opened by its button or Ctrl+K. Each site has a Pagefind
 * index (`src/lib/files.ts`) with its own reader, `pagefind/pagefind.js`; this site's results come
 * first, then those of the others, whose indices are asked for with the first search. `#tag words`
 * searches the notes with a tag.
 */
import { statusLabel, stringsFor } from "../lib/strings"
import searchCss from "../styles/search.css?url"
import { addStylesheet, base, element, modal } from "./dom"
import { pageContent } from "./pageContent"

/** how many results have each value of `tag`, `status`, `kind` */
type Facets = Record<string, Record<string, number>>

/** what is used of Pagefind's reader */
interface Index {
  search(
    words: string | null,
    options: { filters?: Record<string, { any: string[] } | string> },
  ): Promise<{ results: { data(): Promise<Page> }[]; filters: Facets }>
  filters(): Promise<Facets>
}
interface Page {
  url: string
  /** as HTML, the words found in <mark> */
  excerpt: string
  meta: { title: string }
  filters: { tag?: string[] }
}
interface Hit extends Page {
  site?: string
}

const ownResults = 12
const otherResults = 8
const resultsPerOther = 3

const strings = stringsFor(document.documentElement.lang)
const input = element("input", {
  type: "text",
  enterkeyhint: "search",
  placeholder: strings.searchPlaceholder,
  "aria-label": strings.searchPlaceholder,
  autocomplete: "off",
  spellcheck: "false",
  role: "combobox",
  "aria-expanded": "true",
  "aria-controls": "results",
})
const list = element("div", { class: "results", id: "results", role: "listbox" })
const page = element("div", { class: "result-page" })
const choices = element("div", { class: "facets", role: "group" })
const dialog = modal(
  "search",
  strings.close,
  input,
  choices,
  element("div", { class: "found" }, list, page),
)

/** what the results are narrowed to, and what there is to choose from */
const chosen: Record<string, string> = {}
let facets: Facets = {}
let total = 0
const mostTags = 6

/** a button for each status, kind and frequent tag of the results found, if it tells them apart */
function showFacets(found: number) {
  const button = (name: string, value: string, text: string, n: number) => {
    const node = element("button", { type: "button" }, `${text} `, element("small", {}, String(n)))
    node.setAttribute("aria-pressed", String(chosen[name] === value))
    node.onclick = () => {
      if (chosen[name] === value) delete chosen[name]
      else chosen[name] = value
      run()
    }
    return node
  }
  const values = (name: string) =>
    Object.entries(facets[name] ?? {})
      .filter(([value, n]) => chosen[name] === value || (n > 0 && n < found))
      .sort((a, b) => b[1] - a[1])
  choices.replaceChildren(
    ...values("kind").map(([value, n]) => button("kind", value, strings.cards, n)),
    ...values("status").map(([value, n]) =>
      button("status", value, statusLabel(strings, value), n),
    ),
    ...values("tag")
      .slice(0, mostTags)
      .map(([value, n]) => button("tag", value, `#${value}`, n)),
  )
}

const indices = new Map<string, Promise<Index | undefined>>()
/** a site's index; none if it cannot be fetched (offline, or a site without one) */
function indexAt(url: string): Promise<Index | undefined> {
  let index = indices.get(url)
  if (!index) {
    index = import(/* @vite-ignore */ `${url}pagefind/pagefind.js`).catch(() => undefined)
    indices.set(url, index!)
  }
  return index!
}

/** `#tag words` → the tags meant and the words; a tag being typed stands for all that have it in them */
async function tagsOf(index: Index, tag: string, words: string): Promise<string[]> {
  const known = Object.keys((await index.filters()).tag ?? {})
  const wanted = tag.toLowerCase()
  const exact = known.filter(
    (t) => t.toLowerCase() === wanted || t.toLowerCase().startsWith(wanted + "/"),
  )
  return exact.length && words ? exact : known.filter((t) => t.toLowerCase().includes(wanted))
}

async function searchIndex(
  url: string,
  query: string,
  limit: number,
  site?: string,
): Promise<Hit[]> {
  const index = await indexAt(url)
  if (!index) return []
  const [, tag, words] = query.match(/^#(\S*)\s*(.*)$/) ?? [, undefined, query]
  const any = tag === undefined ? undefined : await tagsOf(index, tag, words)
  if (any && !any.length) return []
  const filters: Record<string, { any: string[] } | string> = { ...chosen }
  // Pagefind counts the results by filter only once it has read the filters
  if (!site) await index.filters()
  // a tag that is typed and one that is chosen: the one chosen
  if (any && !chosen.tag) filters.tag = { any }
  const { results, filters: counts } = await index.search(words || null, { filters })
  if (!site) facets = counts
  if (!site) total = results.length
  const pages = await Promise.all(results.slice(0, limit).map((result) => result.data()))
  // the note that is called what was typed comes first
  const isNamed = ({ meta }: Page) => meta.title.toLowerCase() === words.trim().toLowerCase()
  return [...pages.filter(isNamed), ...pages.filter((p) => !isNamed(p))].map((p) => ({
    ...p,
    site,
  }))
}

/** the best of each site, then the second best, … */
async function searchOthers(query: string): Promise<Hit[]> {
  const found = await Promise.all(
    __SEARCH_SITES__.map(async ({ name, url }) => {
      const hits = await searchIndex(`https://${url}/`, query, resultsPerOther, name).catch(
        () => [],
      )
      return hits
    }),
  )
  return Array.from({ length: resultsPerOther }, (_, rank) => found.map((hits) => hits[rank]))
    .flat()
    .filter((hit) => hit !== undefined)
    .slice(0, otherResults)
}

let selected: HTMLAnchorElement | undefined

/** shows the selected result's page beside the list, at the first place with one of the words */
async function select(card: HTMLAnchorElement | undefined) {
  selected?.setAttribute("aria-selected", "false")
  selected = card
  if (!card) {
    page.replaceChildren()
    input.removeAttribute("aria-activedescendant")
    return
  }
  card.setAttribute("aria-selected", "true")
  input.setAttribute("aria-activedescendant", card.id)
  card.scrollIntoView({ block: "nearest" })
  if (!page.checkVisibility()) return
  const shown = await pageContent(card.href).catch(() => undefined)
  if (selected !== card) return
  page.replaceChildren(shown?.content ?? "")
  page.scrollTop = 0
  highlight(input.value.replace(/^#\S*/, ""))
}

function highlight(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length || !("highlights" in CSS)) return
  const ranges: Range[] = []
  const texts = document.createTreeWalker(page, NodeFilter.SHOW_TEXT)
  while (texts.nextNode()) {
    const text = texts.currentNode as Text
    const lower = text.data.toLowerCase()
    // lower case may be longer in a few languages
    if (lower.length !== text.data.length) continue
    for (const word of words) {
      for (let at = lower.indexOf(word); at >= 0; at = lower.indexOf(word, at + word.length)) {
        const range = new Range()
        range.setStart(text, at)
        range.setEnd(text, at + word.length)
        ranges.push(range)
      }
    }
  }
  CSS.highlights.set("found", new Highlight(...ranges))
  const first = ranges.find((r) => r.getClientRects().length)?.getBoundingClientRect()
  if (first) page.scrollTop = first.top - page.getBoundingClientRect().top - 60
}

function card({ url, site, meta, excerpt, filters }: Hit, i: number, inTags: boolean) {
  const title = element("strong", {}, meta.title)
  if (site) title.prepend(element("span", { class: "result-site" }, site))
  const text = element("p")
  text.innerHTML = excerpt
  const link = element(
    "a",
    { href: url, id: `result-${i}`, role: "option", class: "result" },
    title,
    text,
  )
  if (inTags)
    text.before(
      element("p", { class: "result-tags" }, (filters.tag ?? []).map((t) => `#${t}`).join(" ")),
    )
  link.addEventListener("pointermove", () => link !== selected && select(link))
  return link
}

function show(own: Hit[], others: Hit[], inTags: boolean) {
  const kept = selected?.href
  const cards = [...own, ...others].map((hit, i) => card(hit, i, inTags))
  list.replaceChildren(...cards)
  if (others.length)
    cards[own.length].before(element("p", { class: "panel-title" }, strings.otherSites))
  if (!cards.length) list.append(element("p", { class: "nothing" }, strings.noResults))
  select(cards.find((c) => c.href === kept) ?? cards[0])
}

let latest = 0
async function run() {
  const query = input.value.trim()
  const turn = ++latest
  dialog.classList.toggle("has-query", query !== "")
  if (!query) {
    for (const name of Object.keys(chosen)) delete chosen[name]
    choices.replaceChildren()
    return show([], [], false)
  }
  // other sites may not have what is chosen
  const others = Object.keys(chosen).length ? Promise.resolve([]) : searchOthers(query)
  const own = await searchIndex(base, query, ownResults)
  if (turn !== latest) return
  selected = undefined
  showFacets(total)
  show(own, [], query.startsWith("#"))
  const further = await others
  if (turn === latest && further.length) show(own, further, query.startsWith("#"))
}

let typing = 0
input.addEventListener("input", () => {
  clearTimeout(typing)
  typing = window.setTimeout(run, 80)
})
dialog.addEventListener("keydown", (event) => {
  if (event.isComposing) return
  const cards = [...list.querySelectorAll<HTMLAnchorElement>("a.result")]
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
  if (step) select(cards[Math.max(0, Math.min(cards.length - 1, cards.indexOf(selected!) + step))])
  else if (event.key === "Enter" && event.target === input) selected?.click()
  else return
  event.preventDefault()
})
// a result on this page itself (`#…`) or a page kept for the way back
list.addEventListener("click", (event) => {
  if (!(event.ctrlKey || event.metaKey || event.shiftKey)) dialog.close()
})

export async function open(start: string) {
  if (dialog.open) return dialog.close()
  await addStylesheet(searchCss)
  dialog.showModal()
  if (start) input.value = start
  else input.select()
  indexAt(base)
  if (start) run()
}
