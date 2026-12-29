/**
 * Keeps the language a reader chooses (`components/LanguageSwitch.astro`). A page that has a
 * translation into it goes there before the first paint (`layouts/Page.astro`); on one that has
 * none, this says so.
 */
import { languageKey } from "../lib/languageKey"

const nav = document.querySelector<HTMLElement>(".language-switch")!
const note = nav.querySelector<HTMLElement>("small")!

function tell() {
  const chosen = localStorage.getItem(languageKey)
  const link = [...nav.querySelectorAll<HTMLElement>("a.missing")].find((a) => a.lang === chosen)
  note.lang = chosen ?? ""
  note.textContent = link?.title ?? ""
}

for (const type of ["click", "auxclick"] as const)
  nav.addEventListener(type, (event) => {
    const link = event.target instanceof Element && event.target.closest("a")
    if (!link) return
    localStorage.setItem(languageKey, link.lang)
    // the original is this page already
    if (link.pathname === location.pathname && type === "click") event.preventDefault()
    tell()
  })
// also on a page the browser kept, on the way back
addEventListener("pageshow", tell)
