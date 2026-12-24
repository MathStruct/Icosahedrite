#design

> **Status: accepted (2026-12-24, Daniel; proposed by Claude).** Related: [[Q-ADR-0012 The learning app stands apart from the websites]] §6, [[Q-SPEC-003 Items, Decks and Events]] §8, [[Program Cards]], [[Backlog F Flashcards]] (F11).

> Sources: original to this repository; the measurements below.

## Context

- A program card is a module of a website. [[Q-ADR-0012 The learning app stands apart from the websites]] decided that the app runs it in a sandboxed frame without access to the history. How was left open (Q-SPEC-003 §8.7).
- The app's repository has a rule against it: its content policy allows no script but its own, "do not loosen it". Whichever way is chosen, that rule needs an exception that Daniel makes.
- The app has to work without a network.
- Two such cards exist, both on this project's site (1.8 and 2.3 KB). No other site has any.

### Measured

A prototype with the app's policy, and a card that tries what it can: read the storage, reach the app's page, open windows, and send something out in some thirty ways to a server that writes down what arrives. Chromium 158, Firefox 162 and WebKitGTK 2.52, on Linux, 2026-12-24. The same card without a policy was the control: most of the ways did reach the server.

| | Chromium | Firefox | WebKitGTK |
|---|---|---|---|
| storage, cookies, databases, caches, the app's page, a channel to it | refused | refused | refused |
| moving the app to another address, opening a window | refused | refused | refused |
| requests, sockets, images, styles, scripts, frames, forms, leaving the frame | nothing arrives | nothing arrives | nothing arrives |
| `<link rel=preconnect>` | **connects** | **connects** | **connects** |
| `<link rel=prerender>` | **arrives** | – | – |
| WebRTC to a server of the card's choice | **arrives**, also with `webrtc 'block'` | not seen | not there |
| a frame from a file of the app, without a network | **does not load** | **does not load** | **does not load** |
| a frame whose text the app writes (`srcdoc`), without a network | runs | runs | runs |
| the app while a card computes for 3 s | goes on | **stands still** | **stands still** |

So the history is out of a card's reach in all three, and "without the network" holds but for these ways out. The service worker does not serve a sandboxed frame, which rules out the obvious way to build it.

## Options

1. **A file of the app's, `play.html`, with a policy of its own.** The app's own policy gets `frame-src 'self'` only. It does not work without a network. And opened by itself, outside the frame, the file has the app's rights: it would have to refuse to run there, or any page could have it run code that reads the history.
2. **`srcdoc`: the app writes the frame's text.** Works without a network, and there is no address to misuse. The frame inherits the app's policy, so that one has to allow what the frame needs: `blob:`, for the module, and the hash of the few lines that start it.
3. **A frame on another host**, e.g. `cards.mathstruct.org`: separate in every browser even without the sandbox. A second host and repository, a second service worker to be offline; for two cards.
4. **Not a module but a description** that the app interprets, so that no code of a site runs. Every new kind of card is then a change to the app; what F5 was for is lost.
5. **Leave program cards out of the app.** They stay on the sites' pages, unscheduled.

## Decision

The second.

1. **The frame**: `sandbox="allow-scripts"` and nothing more, its text from the app, with a policy that takes everything away but the module, inline styles, and `data:` images and fonts.
2. **The app's policy** gets `blob:` and one hash in `script-src`. A `blob:` address can only be made by script that already runs in the app, so text put into the page still runs nothing (tried in the three browsers: a handler, a nested frame, a `javascript:` link and an inline script). The rule in the app's `AGENTS.md` then reads: no script but the app's own, and a site's modules only in this frame.
3. **In**: the module's code, `seed`, `parameters`, `lang`. The colours are the frame's own, and follow light and dark as the app does. Never the history, dates or other cards.
4. **Out**: one of the four grades, once, and the height wanted, within limits. The app accepts them only from this frame, checks each, and ignores all else. A card can only misgrade itself.
5. **The learner starts it** with a button. A card that hangs stops the app in Firefox and WebKit until the tab is closed; started by a button it cannot do so again at each start, and the answers given before are stored already.
6. **The module comes from the item's site**, over the app's own download, and is kept with the collection's other files.
7. **The three ways out stay open**, and are named in the app's notes. What a card could send is its own question, what the learner does in it, and that they are online, as the site's page can today.

## Consequences

- F11 is built so in `MathStruct/Learning`: the frame, the item's `ask: play`, `seed` in the event; the hostile card is a browser test there, in Chromium.
- Q-SPEC-003 §8.7 is made exact: "without the network" becomes "without the network as far as the browser allows", with the list above. A card must not lead to `#…` in its own frame: in Chromium the click leaves the card, and it is gone.
- A browser may change any of this. The test would show it for Chromium only.
- Moonkale leaves program cards out. Its frame would be in a window that can write files, a decision of its own.

Not checked: Safari itself and iPhones (WebKitGTK is a relative, not the same program), Firefox and Chrome on Android, `dns-prefetch` (the server could not see it), an installed app, screen readers in the frame.
