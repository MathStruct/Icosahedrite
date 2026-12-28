/** marks what beside the page belongs to a link in the text that is in view */
export function markInView(of: (link: HTMLAnchorElement) => readonly Element[]): () => void {
  const named = new Map<Element, Element[]>()
  for (const link of document.querySelectorAll<HTMLAnchorElement>(".center article a[href]")) {
    const marked = of(link)
    const block = marked.length && link.closest("p, li, .theorem, table")
    if (block) named.set(block, [...(named.get(block) ?? []), ...marked])
  }
  const all = new Set([...named.values()].flat())
  const inView = new Set<Element>()
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries)
      if (isIntersecting) inView.add(target)
      else inView.delete(target)
    const now = new Set([...inView].flatMap((block) => named.get(block)!))
    for (const element of all) element.classList.toggle("in-view", now.has(element))
  })
  for (const block of named.keys()) observer.observe(block)
  return () => observer.disconnect()
}
