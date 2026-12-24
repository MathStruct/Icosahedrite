import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import test from "node:test"
import { tikzFontsOf, usedTikzFonts } from "../src/lib/transformers/tikz"

const folder = new URL("../src/styles/tikz-fonts/", import.meta.url)
const css = await readFile(new URL("fonts.css", folder), "utf8")
const named = (text: string) => [...text.matchAll(/url\("(.+?)"\)/g)].map(([, file]) => file)

test("every TikZ font has a rule and a file", async () => {
  const files = (await readdir(folder)).filter((name) => name.endsWith(".woff2"))
  assert.deepEqual(named(css).sort(), files.sort())
  assert.equal(files.length, 140)
})

test("a site gets the fonts its diagrams name", () => {
  const html = '<p>font-family="cmr7"</p><text x="1" font-family="cmmi10" font-size="10">x</text>'
  assert.deepEqual(tikzFontsOf(html), ["cmmi10"])
  const used = usedTikzFonts(css, new Set(["cmmi10", "cmr5"]))
  assert.deepEqual(named(used), ["cmmi10.woff2", "cmr5.woff2"])
  assert.equal(named(usedTikzFonts(css, new Set())).length, 0)
})
