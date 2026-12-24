/** `mathstruct/format-cards.sh <vault>`: the formatter of `src/lib/formatCards.ts` on every card */
import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { withId, withIdsInEdges } from "../src/lib/formatCards"
import { slugifyFilePath } from "../src/lib/path"
import { listFiles, parseNote } from "../src/lib/vault"

const vault = path.resolve(process.argv[2] ?? ".")
const files = (await listFiles(vault, [])).filter((file) => /\.(card|md)$/.test(file))
const cards = new Map<string, string>()
const names = new Map<string, string>()
const titles = new Map<string, string>()
for (const file of files) {
  const source = await readFile(path.join(vault, file), "utf8")
  const isCard = file.endsWith(".card")
  const text = isCard ? withId(source) : source
  cards.set(file, text)
  if (!isCard) continue
  const { title, frontmatter } = parseNote(file, text)
  const id = String(frontmatter.id).toLowerCase()
  titles.set(id, title)
  for (const name of [title, path.basename(file, ".card"), file.slice(0, -".card".length)])
    names.set(slugifyFilePath(`${name}.md`), id)
}
const known = {
  idOf: (name: string) => names.get(slugifyFilePath(`${name}.md`)),
  titleOf: (id: string) => titles.get(id),
}
let changed = 0
for (const [file, text] of cards) {
  const result = withIdsInEdges(text, known)
  if (result === (await readFile(path.join(vault, file), "utf8"))) continue
  await writeFile(path.join(vault, file), result)
  console.log(file)
  changed++
}
console.log(`${changed} of ${cards.size} files changed, ${titles.size} cards`)
