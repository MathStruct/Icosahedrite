/**
 * Maps between small sets drawn as arrows, one after the other: where does the composite send an
 * element? `maps`: how many (1 to 4, 2 if not said); `size`: of the sets (2 to 5, 3 if not said).
 */
import type { Card } from "../../engine/src/card"
import { button, count, finish, make } from "./lib/draw"

const card: Card = (element, context) => {
  const { parameters, random } = context
  const maps = count(parameters.maps, 2, 1, 4)
  const size = count(parameters.size, 3, 2, 5)
  const pick = () => Math.floor(random() * size)
  const functions = Array.from({ length: maps }, () => Array.from({ length: size }, pick))
  const names = ["f", "g", "h", "k"].slice(0, maps)
  const start = pick()
  const end = functions.reduce((x, map) => map[x], start)
  const composite = [...names].reverse().join(" ∘ ")

  const [wide, high] = [110, 44]
  const x = (set: number) => 30 + set * wide
  const y = (i: number) => 50 + i * high
  const width = x(maps) + 30
  const height = y(size - 1) + 25
  const svg = make("svg", {
    viewBox: `0 0 ${width} ${height}`,
    style: `display:block;width:100%;max-width:${width * 1.2}px;height:auto`,
    role: "img",
    // the arrows in words, for who does not see them
    "aria-label": functions
      .map(
        (map, i) => `${names[i]}: ${map.map((to, from) => `${from + 1} ↦ ${to + 1}`).join(", ")}`,
      )
      .join("; "),
    ...{ fill: "currentColor", "font-size": 15, "text-anchor": "middle" },
  })
  const label = (at: number, y: number, text: string) =>
    svg.append(make("text", { x: at, y, "dominant-baseline": "central" }, text))
  functions.forEach((map, set) => {
    label((x(set) + x(set + 1)) / 2, 16, names[set])
    map.forEach((to, from) => {
      const [x1, y1, x2, y2] = [x(set) + 15, y(from), x(set + 1) - 15, y(to)]
      const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
      svg.append(
        make("path", { d: `M${x1} ${y1}L${x2} ${y2}`, stroke: "currentColor", fill: "none" }),
        make("path", {
          d: "M0 0L-8 -4L-8 4Z",
          transform: `translate(${x2} ${y2}) rotate(${turn})`,
        }),
      )
    })
  })
  for (let set = 0; set <= maps; set++)
    for (let i = 0; i < size; i++) label(x(set), y(i), String(i + 1))
  svg.append(
    make("circle", { cx: x(0), cy: y(start), r: 13, fill: "none", stroke: "currentColor" }),
  )

  const choices = make("div")
  for (let i = 0; i < size; i++)
    choices.append(
      button(String(i + 1), () =>
        finish(element, i === end, `(${composite})(${start + 1}) = ${end + 1}`, context),
      ),
    )
  element.append(svg, make("p", {}, `(${composite})(${start + 1}) = ?`), choices)
}
export default card
