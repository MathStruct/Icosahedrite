#design

> **Status: accepted (2026-12-17, Daniel, in conversation).** Related: [[Q-ADR-0003 Rebuild the engine on Astro]], [[QP-001 Every page downloads every feature]].

> Sources: Daniel, 2026-12-17: "please keep it a static website, that is performant and not too big (in terms of memory & download size) and suitable for the web"; "There is no need for it to be compatible to Obsidian"; "Moonkale is planned as the heavyweight editor for all things mathstruct"; "It is for all sites!"

## Context

The engine is being overhauled. The requirements below decide between options later on, so they
are recorded once.

## Decision

1. **Static.** The output is files served by GitHub Pages. No server and no runtime service is
   needed for a page to work; optional third-party embeds (giscus) degrade to nothing.
2. **Small and fast.** A page loads only the JavaScript, CSS and fonts its content uses. Heavy
   features (graph, Mermaid, the search index, comments) load on demand. Build memory stays within
   what a GitHub Actions runner gives. Sizes are measured against the budget of
   [[Q-SPEC-001 What a Site Relies On]].
3. **For all sites.** Every feature is part of the shared engine, switched by an option where a
   site needs to differ.
4. **Not bound to Obsidian.** The engine supports the markdown syntax the MathStruct vaults use
   (listed in [[Q-SPEC-001 What a Site Relies On]] §3) and does not chase Obsidian's behaviour
   beyond it. Rich editing is Moonkale's job, not the website's.

## Consequences

- Upstream Quartz features that exist only for Obsidian parity or other note tools (Roam,
  ox-hugo) can be dropped.
- A feature that would need a server (accounts, server-side search, live collaboration) is out
  of scope for the engine.
- Every feature row in the [[Feature Backlog]] states its cost in bytes or says it adds none.
