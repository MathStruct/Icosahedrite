/** what the example cards share: elements, numbers and an answer in words */
import type { CardContext } from "../../../engine/src/card"

const svgTags = new Set(["svg", "path", "circle", "text", "defs", "marker"])

export function make(tag: string, attributes: Record<string, string | number> = {}, text = "") {
  const element = svgTags.has(tag)
    ? document.createElementNS("http://www.w3.org/2000/svg", tag)
    : document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value))
  element.textContent = text
  return element as HTMLElement & SVGElement
}

export const button = (label: string, press: () => void) => {
  const element = make("button", {
    type: "button",
    style:
      "font:inherit;min-width:2.75rem;min-height:2.75rem;padding:0 .8rem;margin:.25rem .4rem .25rem 0;" +
      "color:inherit;background:none;border:1px solid currentColor;border-radius:.5rem;cursor:pointer",
  })
  element.textContent = label
  element.addEventListener("click", press)
  return element as unknown as HTMLButtonElement
}

export function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const left = [...list]
  return list.map(() => left.splice(Math.floor(random() * left.length), 1)[0])
}

/** a whole number from the parameters, within limits */
export const count = (value: unknown, usual: number, least: number, most: number) =>
  Math.max(least, Math.min(most, Math.round(Number(value ?? usual)) || usual))

const words: Record<string, [right: string, wrong: string, clear: string]> = {
  en: ["Right.", "No:", "Clear"],
  de: ["Richtig.", "Nein:", "Leeren"],
  zh: ["正确。", "不对：", "清除"],
}
export const wordsFor = (lang: string) => words[lang.split("-")[0]] ?? words.en

/** says whether the answer was right, and what is right, and reports it */
export function finish(place: Element, right: boolean, is: string, context: CardContext) {
  const [yes, no] = wordsFor(context.lang)
  for (const other of place.querySelectorAll("button")) other.disabled = true
  place.append(make("p", { role: "status" }, right ? `${yes} ${is}` : `${no} ${is}`))
  context.answer(right ? "good" : "again")
}
