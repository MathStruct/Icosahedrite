/** The movable line of a split page, and which cards belong to the text in view. */
export {}

const page = document.querySelector<HTMLElement>(".page.split")!
const divider = document.querySelector<HTMLElement>(".divider")!
const key = `split:${location.pathname}`

/** the cards' part of the window, in percent */
export {}

function place(share: number) {
  const now = Math.round(Math.max(20, Math.min(60, share)))
  page.style.setProperty("--rail", `${now}vw`)
  divider.setAttribute("aria-valuenow", String(now))
  return now
}
const keep = (share: number) => localStorage.setItem(key, String(place(share)))
const kept = Number(localStorage.getItem(key))
if (kept) place(kept)

divider.addEventListener("pointerdown", (event) => {
  event.preventDefault()
  divider.setPointerCapture(event.pointerId)
})
divider.addEventListener("pointermove", ({ clientX, pointerId }) => {
  if (!divider.hasPointerCapture(pointerId)) return
  const edge = page.getBoundingClientRect().right
  keep(((edge - clientX) / innerWidth) * 100)
})
divider.addEventListener("keydown", ({ key }) => {
  const step = { ArrowLeft: 2, ArrowRight: -2 }[key]
  if (step) keep(Number(divider.getAttribute("aria-valuenow")) + step)
})

const cards = new Map(
  [...document.querySelectorAll<HTMLElement>(".rail .card[data-of]")].map((c) => [
    c.dataset.of!,
    c,
  ]),
)
const seen = new Map<Element, string[]>()
for (const link of document.querySelectorAll<HTMLElement>(".center article a[data-slug]")) {
  const card = link.dataset.slug!
  const block = cards.has(card) && link.closest("p, li, .theorem, table")
  if (block) seen.set(block, [...(seen.get(block) ?? []), card])
}
const inView = new Set<Element>()
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries)
    if (isIntersecting) inView.add(target)
    else inView.delete(target)
  const named = new Set([...inView].flatMap((block) => seen.get(block)!))
  for (const [slug, card] of cards) card.classList.toggle("in-view", named.has(slug))
})
for (const block of seen.keys()) observer.observe(block)
