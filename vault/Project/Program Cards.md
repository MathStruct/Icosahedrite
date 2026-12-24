#overview

> Flashcards that are a small program (F5): how one is written, with two that run on this page.

> Sources: original to this repository; [[Q-ADR-0013 Flashcards are callouts and decks are lists]] §5, [[Q-SPEC-003 Items, Decks and Events]] §8.

A card can ask what a text cannot: with other numbers each time, or by something the learner does. Its program is a module of the site; the card names it and gives it parameters. Open one:

> [!flashcard] Put the arrows together to the one asked for. The one applied last is written first.
> ```program compose-arrows
> length: 3
> ```

^card-compose

> [!flashcard] Where does the composite send the element with the ring?
> ```program follow-element
> maps: 2
> size: 4
> ```

^card-follow

## How one is written

The first card above is this:

````markdown
> [!flashcard] Put the arrows together to the one asked for. The one applied last is written first.
> ```program compose-arrows
> length: 3
> ```

^card-compose
````

The module is `site/flashcards/compose-arrows.ts`. Its default export draws into an element it is given, and says once how it went:

```ts
import type { Card } from "../.quartz/engine/src/card"

const card: Card = (element, { random, parameters, lang, answer }) => {
  const a = Math.floor(random() * 10)
  const button = document.createElement("button")
  button.textContent = `${a} is even`
  button.onclick = () => answer(a % 2 === 0 ? "good" : "again")
  element.append(button)
}
export default card
```

- Every choice by chance comes from `random()`, so that the same `seed` asks the same question again. The engine's build does not check it.
- `answer` takes `again`, `hard`, `good` or `easy`. What was right is for the module to show.
- It is made into one file with all it imports. It has to do without files and addresses of other hosts, or it could not be asked without a network.
- It has its own styles: only the page's font and colours are there, by `inherit` and `currentColor`.
- The page loads the module when the card is opened, not before.

The learning app runs them in a frame of their own, without its data and without the network ([[Q-ADR-0018 Program cards run in a frame made by the app]]). A link to `#…` ends a card there in Chromium.
