import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { authorsOf } from "../src/lib/people"
import { engineRoot, readSite, siteOptions } from "../src/lib/site"
import { isTitle, wordmarkCss, wordmarkOf } from "../src/lib/wordmark"

const dir = mkdtempSync(path.join(tmpdir(), "preset-"))
const write = (file: string, options: unknown) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
  writeFileSync(path.join(dir, file), `export default ${JSON.stringify(options)}`)
  return path.join(dir, file)
}
const site = { baseUrl: "example.org", pageTitle: "Mine" }
const read = (options: object, preset?: string) => {
  const config = write("site/site.config.mjs", { ...site, ...options })
  return readSite({ dir: path.dirname(config), vault: dir, config, preset })
}

test("without a preset nothing names MathStruct", () => {
  const { baseUrl: _, pageTitle: __, ...options } = siteOptions(site)
  assert.doesNotMatch(JSON.stringify(options), /mathstruct/i)
  assert.deepEqual(authorsOf({ author: "Ada Lovelace" }, options.peoplePages, ""), [
    { name: "Ada Lovelace" },
  ])
})

test("a site's options go over those it extends, and these over the preset's", async () => {
  const preset = write("all/preset.mjs", { rss: false, related: 1, locale: "de-DE" })
  write("group/options.mjs", { related: 2, locale: "fr-FR" })
  const result = await read({ extends: ["../group/options.mjs"], locale: "en-GB" }, preset)
  assert.deepEqual([result.rss, result.related, result.locale], [false, 2, "en-GB"])
  // the site's files come last, over the others'
  assert.deepEqual(
    result.static.map((folder) => path.relative(dir, folder)),
    ["all/static", "group/static", "site/static"],
  )
})

test("what cannot be extended is named", async () => {
  await assert.rejects(read({ extends: ["none.mjs"] }), /none\.mjs does not exist/)
  const preset = write("chain/preset.mjs", { extends: ["x.ts"] })
  await assert.rejects(read({}, preset), /cannot itself extend/)
  await assert.rejects(read({ wordmark: "none" }), /there is no wordmark none/)
  await assert.rejects(read({ wordmarks: { a: { label: "A" } } }), /wordmarks is not/)
})

test("a wordmark's image is found from the file that names it", async () => {
  const preset = path.join(engineRoot, "../mathstruct/preset.ts")
  const result = await read({}, preset)
  const mark = wordmarkOf(result)!
  assert.equal(mark.image, path.join(engineRoot, "../mathstruct/wordmark.svg"))
  assert.match(wordmarkCss(mark), /\.wordmark\{width:71px;height:17px;.*data:image\/svg\+xml/)
  assert.ok(isTitle(mark, " MathStruct") && !isTitle(mark, "Mine"))
  assert.equal(wordmarkCss(wordmarkOf(await read({ wordmark: false }, preset))), "")
})
