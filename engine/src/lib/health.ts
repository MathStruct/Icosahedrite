/**
 * How the site's links fare (C12): in CI a table in the job's summary, elsewhere a line in the log.
 * Built from what pass 1 and 2 know; it never stops a build.
 */
import type { SiteIndex } from "./siteIndex"
import { isPublished } from "./brokenLinks"

export interface Health {
  notes: number
  /** what each note's links lead to that is not published, as the build lists it */
  broken: readonly string[]
  /** notes that no other links to */
  orphans: string[]
  /** notes without a link to another page */
  deadEnds: string[]
}

export function healthOf(
  {
    links,
    backlinks,
    files,
    cards = new Map(),
  }: Pick<SiteIndex, "links" | "backlinks" | "files"> & Partial<Pick<SiteIndex, "cards">>,
  broken: readonly string[],
  /** translations stand where their originals do, and are reached from there; symbols of the code
   * have a page because a note names them, and need not name another */
  leftOut: (slug: string) => boolean,
): Health {
  const notes = [...links.keys()].filter((slug) => !leftOut(slug)).sort()
  // the landing page and those of folders are reached by the explorer and the breadcrumbs
  const reached = (slug: string) => slug === "index" || slug.endsWith("/index")
  return {
    notes: notes.length,
    broken,
    orphans: notes.filter(
      (slug) => !reached(slug) && !(backlinks.get(slug) ?? []).some(({ from }) => from !== slug),
    ),
    deadEnds: notes.filter(
      (slug) =>
        !links.get(slug)!.some((to) => to !== slug && (cards.has(to) || isPublished(to, files))),
    ),
  }
}

/** how many rows a table has at most */
export const mostRows = 200

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ")

function table(heads: string[], rows: string[][]): string {
  const shown = rows.slice(0, mostRows)
  const line = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |`
  const more = rows.length - shown.length
  return (
    [line(heads), line(heads.map(() => "---")), ...shown.map(line)].join("\n") +
    (more ? `\n\n… and ${more} more` : "")
  )
}

/** as Markdown, for `$GITHUB_STEP_SUMMARY` */
export function healthReport({ notes, broken, orphans, deadEnds }: Health, title: string): string {
  const fold = (summary: string, slugs: string[]) =>
    slugs.length
      ? `<details><summary>${summary}</summary>\n\n${table(
          ["note"],
          slugs.map((slug) => [slug]),
        )}\n\n</details>\n`
      : ""
  return [
    `## Links of ${title}\n`,
    table(
      ["notes", "with links to nothing published", "that no note links to", "without a link"],
      [[notes, broken.length, orphans.length, deadEnds.length].map(String)],
    ) + "\n",
    broken.length
      ? table(
          ["note", "leads to nothing published"],
          broken.map((line) => {
            const at = line.indexOf(": ")
            return [line.slice(0, at), line.slice(at + 2)]
          }),
        ) + "\n"
      : "",
    fold("Notes that no note links to", orphans),
    fold("Notes without a link to another page", deadEnds),
  ]
    .filter(Boolean)
    .join("\n")
}
