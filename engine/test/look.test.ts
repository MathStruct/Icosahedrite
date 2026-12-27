import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { colorOf, lookCss, withoutFonts } from "../src/lib/look"
import { engineRoot, readSite, siteOptions } from "../src/lib/site"

const site = { baseUrl: "example.org", pageTitle: "Mine" }
const base = readFileSync(path.join(engineRoot, "src/styles/base.css"), "utf8")

test("a site that sets nothing has the engine's look alone", () => {
  assert.equal(lookCss(siteOptions(site)), "")
  assert.equal(withoutFonts(base, {}), base)
})

test("colours for one theme or both, and fonts, become the stylesheet's variables", () => {
  const css = lookCss({
    colors: { background: ["#fff", "#123456"], accent: "#c30" },
    fonts: { body: "Georgia, serif", title: '"My Font"' },
  })
  assert.match(css, /--light:light-dark\(#fff,#123456\);--secondary:#c30;--bodyFont:Georgia, serif/)
  assert.match(css, /article a\{color:var\(--secondary\)\}/)
  // every variable is one of base.css
  for (const [, name] of css.matchAll(/(--\w+):/g)) assert.ok(base.includes(`${name}:`), name)
})

test("the stylesheet and the pictures drawn at build time agree on the engine's colours", () => {
  const names = { background: "light", strong: "dark", quiet: "tertiary" } as const
  for (const [name, variable] of Object.entries(names)) {
    const both = (["light", "dark"] as const).map((t) => colorOf({}, name as keyof typeof names, t))
    assert.ok(base.includes(`--${variable}: light-dark(${both.join(", ")});`), name)
  }
  assert.equal(colorOf({ strong: ["#111", "#eee"] }, "strong", "dark"), "#eee")
})

test("a font that the site replaces is not in the stylesheet", () => {
  const css = withoutFonts(base, { body: "Georgia" })
  assert.doesNotMatch(css, /variable\/inter\//)
  assert.match(css, /variable\/inter-tight\//)
  assert.match(css, /jetbrains-mono/)
  // nor what stands in for it
  assert.doesNotMatch(css, /@font-face \{\s*font-family: "Inter Fallback"/)
  assert.match(css, /@font-face \{\s*font-family: "Inter Tight Fallback"/)
})

test("what is no colour, font or stylesheet is named", async () => {
  for (const [wrong, message] of [
    [{ colors: { background: "white" } }, /colors is not/],
    [{ colors: { paper: "#fff" } }, /colors is not/],
    [{ colors: { text: ["#fff"] } }, /colors is not/],
    [{ fonts: { body: "a;}" } }, /fonts is not/],
  ] as const)
    assert.throws(() => siteOptions({ ...site, ...wrong }), message)
  const dir = mkdtempSync(path.join(tmpdir(), "look-"))
  const config = path.join(dir, "site.config.mjs")
  const read = () => readSite({ dir, vault: dir, config })
  writeFileSync(config, `export default ${JSON.stringify({ ...site, stylesheet: "my.css" })}`)
  await assert.rejects(read(), /there is no stylesheet .*my\.css/)
  writeFileSync(path.join(dir, "my.css"), "")
  assert.equal((await read()).stylesheet, path.join(dir, "my.css"))
})
