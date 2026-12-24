/**
 * Arrows in a row, on tiles in any order, and one that does not belong: they are to be put together
 * to the arrow from the first object to the last. `length`: how many (2 to 5, 3 if not said).
 */
import type { Card } from "../../engine/src/card"
import { button, count, finish, make, shuffled, wordsFor } from "./lib/draw"

const card: Card = (element, context) => {
  const { parameters, random, lang } = context
  const length = count(parameters.length, 3, 2, 5)
  const objects = shuffled(["A", "B", "C", "D", "E", "X", "Y", "Z"], random).slice(0, length + 1)
  const names = shuffled(["f", "g", "h", "k", "p", "q", "r"], random)
  const arrows = objects.slice(1).map((to, i) => ({ name: names[i], from: objects[i], to }))
  // it ends where another begins, and begins nowhere of use
  const stray = { name: names[length], from: objects[length], to: objects[1] }
  const composite = arrows.map(({ name }) => name).reverse()
  const wanted = `${objects[0]} → ${objects[length]}`

  const written: string[] = []
  const line = make("p", { "aria-live": "polite", style: "font-size:1.2em;min-height:1.6em" })
  const show = () => (line.textContent = `${wanted}:  ${written.join(" ∘ ") || "…"}`)
  const tiles = make("div")
  for (const { name, from, to } of shuffled([...arrows, stray], random))
    tiles.append(
      button(`${name}: ${from} → ${to}`, () => {
        written.push(name)
        show()
        if (written.length < length) return
        const right = written.join() === composite.join()
        finish(element, right, `${wanted} = ${composite.join(" ∘ ")}`, context)
      }),
    )
  tiles.append(
    button(wordsFor(lang)[2], () => {
      written.length = 0
      show()
    }),
  )
  show()
  element.append(line, tiles)
}
export default card
