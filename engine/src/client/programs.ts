/** Program cards (Q-SPEC-003 §8): a card's module is loaded and started when the card is opened. */
import { randomFrom, type Card } from "../card"

const again = document.querySelector<HTMLTemplateElement>("#program-again")!
const started = new WeakSet<HTMLElement>()

async function start(place: HTMLElement) {
  if (started.has(place)) return
  started.add(place)
  const { program, parameters } = place.dataset
  const { default: card } = (await import(/* @vite-ignore */ program!)) as { default: Card }
  const lang = document.documentElement.lang || "en"
  const ask = () => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]
    const element = document.createElement("div")
    place.replaceChildren(element)
    let answered = false
    const done = card(element, {
      ...{ seed, random: randomFrom(seed), parameters: JSON.parse(parameters!), lang },
      answer() {
        if (answered) return
        answered = true
        place.append(again.content.cloneNode(true))
        place.querySelector<HTMLButtonElement>(":scope > .program-again")!.onclick = () => {
          done?.()
          ask()
          place.querySelector<HTMLElement>("button, input, [tabindex]")?.focus()
        }
      },
    })
  }
  ask()
}

function startIn(fold: Element) {
  for (const place of fold.querySelectorAll<HTMLElement>(".program"))
    start(place).catch((error) => {
      started.delete(place)
      console.error(error)
    })
}

// a `toggle` does not bubble
document.addEventListener(
  "toggle",
  ({ target }) => target instanceof HTMLDetailsElement && target.open && startIn(target),
  true,
)
document.querySelectorAll("details.fold[open]").forEach(startIn)
