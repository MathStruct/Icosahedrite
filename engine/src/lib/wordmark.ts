import { readFileSync } from "node:fs"
import type { SiteConfig, Wordmark } from "./site"

/** the wordmark a site shows, if any */
export const wordmarkOf = (site: Pick<SiteConfig, "wordmark" | "wordmarks">) =>
  site.wordmark === false ? undefined : site.wordmarks[site.wordmark]

/** is it the site's title itself: the site of the organisation whose name it is */
export const isTitle = ({ label }: Wordmark, pageTitle: string) =>
  pageTitle.trim().toLowerCase() === label.toLowerCase()

/** the image in the stylesheet, as a mask, so that it has the text's colour in both themes */
export function wordmarkCss(mark: Wordmark | undefined): string {
  if (!mark) return ""
  const svg = readFileSync(mark.image, "utf8").replace(/\s+/g, " ").trim()
  const image = `data:image/svg+xml,${svg.replace(/"/g, "'").replace(/[%#<>]/g, encodeURIComponent)}`
  const size = ([width, height]: readonly [number, number]) => `width:${width}px;height:${height}px`
  return `.wordmark{${size(mark.size)};background:currentcolor;mask:url("${image}") center/contain no-repeat}
.wordmark.large{${size(mark.titleSize ?? mark.size)}}`
}
