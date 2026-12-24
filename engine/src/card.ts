/**
 * What a program card is (F5, Q-SPEC-003 §8): a module of a site, `site/flashcards/<name>.ts`,
 * whose default export is a `Card`. It may import this file, for the types:
 *
 *   import type { Card } from "../.quartz/engine/src/card"
 */
export type Grade = "again" | "hard" | "good" | "easy"

export interface CardContext {
  /** which of the questions the card can ask: the same seed and parameters, the same question */
  seed: number
  /** numbers from 0 to 1 (exclusive), the same ones for the same seed; in place of `Math.random` */
  random(): number
  /** what the note says below the module's name */
  parameters: Readonly<Record<string, unknown>>
  /** the note's language, e.g. `en` */
  lang: string
  /** once, when the learner is done; the card stays and may show what was right */
  answer(grade: Grade): void
}

/** draws the question into an empty element; may return what is to be done before it is removed */
export type Card = (element: HTMLElement, context: CardContext) => void | (() => void)

/** mulberry32: every program that shows cards draws the same numbers from a seed */
export function randomFrom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
