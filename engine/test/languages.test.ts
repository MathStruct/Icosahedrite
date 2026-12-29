import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { languageChoices } from "../src/lib/languages"
import { slugifyFilePath, translationOf } from "../src/lib/path"
import { siteOptions } from "../src/lib/site"

const english = { locale: "en-GB", languages: [] as string[] }
const three = { locale: "en-GB", languages: ["en", "de", "zh"] }
const brief = (choices: ReturnType<typeof languageChoices>) =>
  choices.map(({ lang, slug, current, missing }) =>
    [lang, slug, current && "current", missing && "missing"].filter(Boolean).join(" "),
  )

describe("the languages of a page", () => {
  test("German is a language of translations as Chinese is", () => {
    assert.equal(slugifyFilePath("a/A Note.de.md"), "a/A-Note-de")
    assert.equal(translationOf("a/A Note.de"), "de")
    assert.equal(translationOf("a/A Note.fr"), undefined)
  })

  test("a note without translations has a choice only where the site offers languages", () => {
    assert.deepEqual(languageChoices({ slug: "N" }, english), [])
    assert.deepEqual(brief(languageChoices({ slug: "N" }, three)), [
      "en N current",
      "de N missing",
      "zh N missing",
    ])
  })

  test("what is not translated leads to the original, from a translation too", () => {
    const translations = { zh: "N-zh" }
    assert.deepEqual(brief(languageChoices({ slug: "N", translations }, three)), [
      "en N current",
      "de N missing",
      "zh N-zh",
    ])
    const translation = { lang: "zh", original: "N" }
    const choices = languageChoices({ slug: "N-zh", translation, translations }, three)
    assert.deepEqual(brief(choices), ["en N", "de N missing", "zh N-zh current"])
    assert.equal(choices[1].missing, "Diese Seite gibt es noch nicht auf Deutsch.")
    assert.deepEqual(
      choices.map(({ label }) => label),
      ["English", "Deutsch", "中文"],
    )
  })

  test("the original is in the site's language", () => {
    const german = { locale: "de-DE", languages: [] }
    assert.deepEqual(brief(languageChoices({ slug: "N", translations: { en: "N-en" } }, german)), [
      "de N current",
      "en N-en",
    ])
  })

  test("a translation without its original has no choice", () => {
    const page = { slug: "N-zh", translation: { lang: "zh" }, translations: { zh: "N-zh" } }
    assert.deepEqual(languageChoices(page, three), [])
  })

  test("a site offers the languages the engine has", () => {
    const site = { pageTitle: "S", baseUrl: "x.org" }
    assert.deepEqual(siteOptions({ ...site, languages: ["en", "zh"] }).languages, ["en", "zh"])
    assert.throws(() => siteOptions({ ...site, languages: ["fr"] }), /languages is not a list/)
  })
})
