/**
 * A flashcard that is a program (F5, Q-SPEC-003 §8): its question as the callout's title, and a
 * fenced block with the module's name and its parameters.
 *
 *   > [!flashcard] Write the composite of these arrows.
 *   > ```program compose-arrows
 *   > length: 3
 *   > ```
 *
 * The module is loaded when the card is opened (`../../client/programs.ts`).
 */
import yaml from "js-yaml"
import type { Blockquote, Root } from "mdast"
import { SKIP, visitParents } from "unist-util-visit-parents"
import type { VFile } from "vfile"
import type { Programs } from "../programs"
import { useFeature } from "./data"

const isCard = (node: { type: string; data?: object }) => {
  const { hName, hProperties } = ((node as Blockquote).data ?? {}) as {
    hName?: string
    hProperties?: Record<string, unknown>
  }
  return hName === "details" && hProperties?.dataKind === "flashcard"
}

/** after `remarkTheorems` */
export function remarkPrograms({ programs, base }: { programs: Programs; base: string }) {
  return () => (tree: Root, file: VFile) => {
    visitParents(tree, "code", (node, ancestors) => {
      if (node.lang !== "program") return
      const name = node.meta?.trim() ?? ""
      const program = programs.get(name)
      let parameters: unknown
      try {
        parameters = yaml.load(node.value, { schema: yaml.JSON_SCHEMA }) ?? {}
      } catch {
        parameters = undefined
      }
      const problem = !program
        ? "there is no such module in the site's flashcards/"
        : !ancestors.some(isCard)
          ? "it is not in a flashcard with a title"
          : typeof parameters !== "object" || Array.isArray(parameters)
            ? "its parameters are to be written as `name: value`"
            : undefined
      if (problem) return void file.message(`program ${name}: ${problem}`)
      useFeature(file.data, "programs")
      const parent = ancestors.at(-1)!
      const at = parent.children.indexOf(node as never)
      parent.children[at] = {
        type: "paragraph",
        children: [],
        data: {
          hName: "div",
          hProperties: {
            className: ["program"],
            dataName: name,
            dataProgram: `${base}/static/programs/${program!.file}.js`,
            dataParameters: JSON.stringify(parameters),
          },
        },
      } as never
      return SKIP
    })
  }
}
