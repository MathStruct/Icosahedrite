import assert from "node:assert/strict"
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { renderMarkdown, slugIndex } from "../src/lib/markdown"
import { exampleName, shown } from "../src/lib/transformers/examples"

const fence = (code: string, meta = "@example a") => `\`\`\`julia ${meta}\n${code}\n\`\`\`\n`

/** a site whose Julia is `script`, a Node program that gets the runner and the folder of the blocks */
function site(script: string) {
  const dir = mkdtempSync(path.join(tmpdir(), "examples-"))
  const program = path.join(dir, "julia.cjs")
  writeFileSync(
    program,
    `const fs = require("fs"); const dir = process.argv.at(-1) + "/";
     fs.appendFileSync(${JSON.stringify(path.join(dir, "ran"))}, "x"); ${script}`,
  )
  writeFileSync(path.join(dir, "lib.jl"), "one")
  const render = (body: string) =>
    renderMarkdown("Notes/A", body, {
      index: slugIndex(["Notes/A"]),
      base: "",
      examples: {
        cacheDir: path.join(dir, ".example-cache"),
        languages: { julia: { command: [process.execPath, program], dir, depends: ["*.jl"] } },
      },
    })
  const ran = () =>
    existsSync(path.join(dir, "ran")) ? readFileSync(path.join(dir, "ran"), "utf8").length : 0
  return { dir, render, ran }
}
const number = `for (let n = 1; fs.existsSync(dir + n + ".jl"); n++) fs.writeFileSync(dir + n + ".txt", "gave <" + n + ">")`

test("the name of an example, and its hidden lines", () => {
  assert.equal(exampleName("@example chain"), "chain")
  assert.equal(exampleName("{1} @example"), "")
  assert.equal(exampleName("title=x"), undefined)
  assert.equal(exampleName(null), undefined)
  assert.equal(shown("using X # hide\n\ny = 1\n  z #hide\n"), "y = 1")
})

test("blocks of one name are one session, whose results are shown and kept", async () => {
  const { dir, render, ran } = site(number)
  const body = `${fence("x = 1")}\ntext\n\n${fence("x + 1 # hide")}\n${fence("y", "@example")}\n${fence("z", "")}`
  const { html, messages, features } = await render(body)
  assert.deepEqual(messages, [])
  assert.equal(ran(), 2)
  assert.equal(html.match(/example-output/g)!.length, 3)
  assert.match(html, /gave &#x3C;2>/)
  assert.doesNotMatch(html, /hide|@example/)
  assert.ok(features.includes("code"))
  assert.ok(existsSync(path.join(dir, ".example-cache/Notes/A/julia-a.json")))
  assert.equal((await render(body)).html, html)
  assert.equal(ran(), 2)
  // another block, or a file they depend on
  await render(body.replace("x = 1", "x = 2"))
  assert.equal(ran(), 3)
  writeFileSync(path.join(dir, "lib.jl"), "two")
  await render(body)
  assert.equal(ran(), 5)
})

test("a picture stands alone, and output with blank lines is one block", async () => {
  const { render } = site(
    `fs.writeFileSync(dir + "1.svg", '<svg id="a"/>'); fs.writeFileSync(dir + "1.out", "a\\n\\n**b** $x$ [[c]]\\n")`,
  )
  const { html, links } = await render(fence("plot()", '@example alt="A <b>"'))
  assert.match(
    html,
    /<img class="example-picture" alt="A (?:<|&#x3C;)b>" src="data:image\/svg\+xml,%3Csvg%20id/,
  )
  assert.match(html, /<code>a\n\n\*\*b\*\* \$x\$ \[\[c\]\]<\/code>/)
  assert.deepEqual(links, [])
})

test("what fails is named and not kept", async () => {
  const failing = site(`fs.writeFileSync(dir + "1.err", "no x\\nat 1")`)
  const { html, messages } = await failing.render(fence("x"))
  assert.match(html, /example-error"><code>no x/)
  assert.deepEqual(messages, ["the example julia-a fails: no x"])
  assert.equal(existsSync(path.join(failing.dir, ".example-cache")), false)

  const broken = await site(`console.error("no project"); process.exit(3)`).render(fence("x"))
  assert.match(broken.messages[0], /is not run: .* ended with 3: no project/)
  assert.doesNotMatch(broken.html, /example-output/)
})

test("without the option the block is code like any other", async () => {
  const { html, messages } = await renderMarkdown("A", fence("x # hide"), {
    index: slugIndex(["A"]),
    base: "",
  })
  assert.match(html, /hide/)
  assert.deepEqual(messages, [])
})
