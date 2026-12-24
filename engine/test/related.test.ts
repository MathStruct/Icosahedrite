import assert from "node:assert/strict"
import { test } from "node:test"
import { relatedNotes } from "../src/lib/related"
import { formulaSvg, outlined, pictureOf, socialImage } from "../src/lib/socialImage"
import { renderMarkdown, slugIndex } from "../src/lib/markdown"

test("notes that share links and rare tags belong together, linked ones are left out", () => {
  const slugs = ["hub", "a", "b", "c", "d", "e"]
  const notes = slugs.map((slug) => ({
    slug,
    tags: slug === "d" || slug === "e" ? ["common", "rare"] : ["common"],
  }))
  const links = new Map([
    ["hub", ["a", "b"]],
    ["a", ["c"]],
  ])
  const related = relatedNotes(notes, { links }, 3)
  assert.deepEqual(related.get("a"), ["b"])
  assert.deepEqual(related.get("d"), ["e"])
  assert.ok(!related.get("hub")?.includes("a"))
  assert.equal(relatedNotes(notes, { links }, 0).size, 0)
})

test("the picture of a page: a formula that stands alone before one in the text", async () => {
  const { tree } = await renderMarkdown("a", "$x^2 + y^2 = 1$\n\n$$\n\\alpha\n$$", {
    index: slugIndex(["a"]),
    base: "",
  })
  assert.deepEqual(pictureOf(tree), { tex: "\\alpha" })
  assert.ok(formulaSvg("\\alpha")!.startsWith("<svg"))
  assert.equal(formulaSvg("\\nosuchmacro"), undefined)
  const png = await socialImage({ title: "Adjunction", site: "S", picture: { tex: "\\alpha" } })
  assert.equal(png!.toString("latin1", 1, 4), "PNG")
  assert.equal(await socialImage({ title: "范畴", site: "S" }), undefined)
})

test("a diagram's labels are outlines, in the font of their group too", async () => {
  const label = `<g font-family="cmsy10"><text x="1" y="2" transform="translate(3)">?</text></g>`
  const svg = await outlined(`<svg>${label}</svg>`)
  assert.match(
    svg!,
    /^<svg><g font-family="cmsy10"><path stroke="none" transform="translate\(3\)" d="M/,
  )
  assert.equal(await outlined("<svg><text>x</text></svg>"), undefined)
})
