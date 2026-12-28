/** The movable line of a split page, and which cards belong to the text in view. */
import { movable } from "./divider"
import { markInView } from "./inView"

movable(document.querySelector<HTMLElement>(".divider.of-rail")!, {
  ...{ side: "right", name: "rail", key: `split:${location.pathname}`, range: [20, 60] },
})

const cards = new Map(
  [...document.querySelectorAll<HTMLElement>(".rail .card[data-of]")].map((c) => [
    c.dataset.of!,
    [c],
  ]),
)
markInView(({ dataset }) => cards.get(dataset.slug!) ?? [])
