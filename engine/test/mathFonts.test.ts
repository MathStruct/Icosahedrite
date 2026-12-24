import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { renderMarkdown, slugIndex } from "../src/lib/markdown"
import { mathCharacters, subsetMathFonts, unicodeRange } from "../src/lib/mathFonts"

test("KaTeX's fonts are cut to the characters of the formulas", async () => {
  const { tree } = await renderMarkdown("a", "word $\\alpha + 1$", {
    index: slugIndex(["a"]),
    base: "",
  })
  const found = new Set<string>()
  mathCharacters(tree, found)
  for (const c of "α+1") assert.ok(found.has(c))
  assert.ok(!found.has("w"))

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fonts-"))
  const sheet = path.resolve("node_modules/katex/dist/katex.min.css")
  const css = await subsetMathFonts(
    "@font-face{src:url(fonts/KaTeX_Main-Regular.woff2) format('woff2')}",
    sheet,
    found,
    dir,
  )
  assert.match(css, /^@font-face\{unicode-range:U\+20,U\+2B/)
  assert.equal(unicodeRange("cabα+"), "U+2B,U+61-63,U+3B1")
  const file = path.join(dir, "KaTeX_Main-Regular.woff2")
  assert.ok(css.includes(path.relative(path.dirname(sheet), file)))
  const size = fs.statSync(file).size
  assert.ok(size > 200 && size < 5000, `${size} bytes`)
  fs.rmSync(dir, { recursive: true })
})
