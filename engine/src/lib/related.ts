/**
 * Notes that belong together without a link between them (C7), from the links and tags alone: two
 * notes that the same notes link to, that link to the same notes, or that share tags few have. What
 * many notes share says little, so each counts by how rare it is.
 */
import type { SiteIndex } from "./siteIndex"

interface RelatedNote {
  slug: string
  tags: readonly string[]
}

/** below this two notes share no more than chance */
const least = 0.12

export function relatedNotes(
  notes: readonly RelatedNote[],
  { links }: Pick<SiteIndex, "links">,
  limit: number,
): Map<string, string[]> {
  const result = new Map<string, string[]>()
  if (limit <= 0) return result
  const slugs = new Set(notes.map(({ slug }) => slug))
  // what a note has: `>x` it links to x, `<x` x links to it, `#t` its tag
  const traits = new Map<string, Set<string>>(notes.map(({ slug }) => [slug, new Set()]))
  const linked = new Map<string, Set<string>>(notes.map(({ slug }) => [slug, new Set([slug])]))
  for (const { slug, tags } of notes) {
    for (const tag of tags) traits.get(slug)!.add(`#${tag}`)
    for (const to of links.get(slug) ?? []) {
      if (!slugs.has(to) || to === slug) continue
      traits.get(slug)!.add(`>${to}`)
      traits.get(to)!.add(`<${slug}`)
      linked.get(slug)!.add(to)
      linked.get(to)!.add(slug)
    }
  }
  const holders = new Map<string, string[]>()
  for (const [slug, own] of traits)
    for (const trait of own) holders.set(trait, [...(holders.get(trait) ?? []), slug])
  const weight = (trait: string) => Math.log(notes.length / holders.get(trait)!.length) ** 2
  const size = new Map(
    Array.from(traits, ([slug, own]) => [
      slug,
      Math.sqrt([...own].reduce((sum, trait) => sum + weight(trait), 0)),
    ]),
  )
  for (const [slug, own] of traits) {
    const shared = new Map<string, number>()
    for (const trait of own)
      for (const other of holders.get(trait)!)
        if (!linked.get(slug)!.has(other))
          shared.set(other, (shared.get(other) ?? 0) + weight(trait))
    const best = [...shared]
      .map(([other, sum]) => [other, sum / (size.get(slug)! * size.get(other)!)] as const)
      .filter(([, score]) => score >= least)
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .slice(0, limit)
      .map(([other]) => other)
    if (best.length) result.set(slug, best)
  }
  return result
}
