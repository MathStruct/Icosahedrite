#design

> **Status: accepted (2026-12-24, Daniel; proposed by Claude).** Related: [[Backlog D Cards and the Split Layout]] (D1–D3), [[Q-SPEC-002 The Two Passes and the Index]].

## Context

Section D of the backlog asks for cards beside the pages: short texts that can be renamed and moved without breaking a reference, with edges that say how they relate. The specification left open where a card is shown, what a link to one leads to, and which types an edge can have.

## Options

1. **Where a card is:** a page each; only in lists; only where a note embeds it.
2. **How an edge names its target:** by id; by name as a link; both.
3. **Types of edges:** a fixed list, checked; any word; any word, with a list of those that have a name in each language.

## Decision

Built this way:

1. A `.card` file has `id` (a UUID), `title`, `tags`, `edges` in its frontmatter and Markdown after it. `cards/<tag>` lists the cards with a tag, `cards/` all of them. A link to a card, `[[its title]]` or `[[its file's name]]`, leads to its place in the list of its first tag. With `page: true` it is a page like a note.
2. An edge is `to`, `type` and an optional `note`. `to` is a card's id, or a link to a card or a page. `mathstruct/format-cards.sh <vault>` gives cards their ids and writes links to cards as ids with the title behind them; it does so for edges written over several lines, not for `{ to: … }`. Pages can have `edges` too.
3. Any type is allowed. These have names in English, German and Chinese, read from both ends: `generalizes`, `specializes`, `contrasts`, `equivalent`, `example`, `requires`, `proves`, `implements`, `formalizes`, `defined-by`, `related` (the default). A type outside the list is shown as written.
4. A ```` ```card ```` fence shows a card in a note; with two names, both and the edge between them.

## Consequences

- A card has one address. It changes if its first tag does; links within the site follow, links from elsewhere lead to the list without the place.
- A file without an id is left out and reported, so that no address is made up by a build.
- An edge counts as a link: in the graph, in the backlinks (under its type), in the report on links.
- Items for learners (Q-ADR-0013) are taken from pages, not from cards.
