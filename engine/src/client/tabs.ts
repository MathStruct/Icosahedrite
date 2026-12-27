/** the buttons of ```tabs blocks */
document.addEventListener("click", ({ target }) => {
  const button = target instanceof Element && target.closest<HTMLElement>(".tab-button")
  if (!button) return
  const block = button.closest(".obsidian-tabs")!
  for (const part of block.querySelectorAll<HTMLElement>(
    ":scope > .tab-panel, :scope > .tab-nav > .tab-button",
  )) {
    const active = part.dataset.tab === button.dataset.tab
    part.classList.toggle("active", active)
    if (part.role === "tab") part.ariaSelected = String(active)
  }
})
export {}
