import assert from "node:assert/strict"
import { test } from "node:test"
import { addCode, codeIndex, excerpt, linkCode, rustMeanings } from "../src/lib/code"
import { slugIndex } from "../src/lib/path"
import { maskRust, rustDefinitions, rustMarkdown } from "../src/lib/rust"
import { parseNote, type Vault } from "../src/lib/vault"

const lib = `//! Lenses, see \`lens.md\`.
#![deny(missing_docs)]
//! And more.

mod lens;
#[path = "odd/place.rs"]
pub mod other;
pub use lens::{Lens, Shape as Form};

/// Not \`fn hidden()\`.
macro_rules! make { ($x:expr) => { fn made() {} }; }

/* fn no() { /* nested */ } */
pub const NAMES: [&str; 2] = ["fn a() {", r#"struct B; ""#];

pub mod inner {
    //! Within.
    use super::*;
    pub fn helper<'a>(c: char) -> bool { c == '{' || c == '\\'' }
    impl Lens { pub fn from_inner(&self) {} }
}

#[cfg(test)]
mod tests {
    #[test]
    fn keeps_its_order() { fn nested() {} }
    struct Op;
}
`
const lens = `use std::fmt;
use crate::other::Error;

/// A lens, see [\`Shape::area\`], [the error](Error::Io) and [\`nothing\`].
///
/// \`\`\`
/// # let hidden = 1;
/// let l = Lens::new(1);
/// \`\`\`
#[derive(Debug, Clone)]
pub struct Lens<T: Fn(u8) -> u8 = fn(u8) -> u8> where T: Clone {
    /// Its focus.
    pub focus: Vec<(T, u8)>,
    size: u8,
}

impl<T: Fn(u8) -> u8> Lens<T>
where
    T: Clone,
{
    pub const MAX: usize = { 3 };
    /// Makes one.
    pub const fn new(x: u8) -> Self { todo!() }
    pub async unsafe fn size(&self) -> u8 { self.size }
}
impl<T> fmt::Display for Lens<T> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result { Ok(()) }
}
impl From<Error> for String { fn from(e: Error) -> String { "".into() } }
pub trait Shape { const N: u8; fn area(&self) -> f64; fn twice(&self) -> f64 { 2.0 } }
impl dyn Shape { fn name(&self) {} }
`
const files = new Map([
  ["crates/my-lens/src/my_lens.rs", lib],
  ["crates/my-lens/src/lens.rs", lens],
  [
    "crates/my-lens/src/odd/place.rs",
    "/// What fails.\npub enum Error { /** Reading */ Io(u8), Other { x: u8 }, }\nmod deep;\npub fn open() {}\n",
  ],
  ["crates/my-lens/src/odd/deep.rs", "pub fn grow() {}\n"],
  ["crates/my-lens/src/main.rs", "fn main() {}\n"],
  ["crates/my-lens/tests/order.rs", "fn check_all() {}\n"],
  ["plain/src/lib.rs", "pub enum Error { Io }\npub fn open() {}\npub type Result = u8;\n"],
])
const manifests = new Map([
  [
    "crates/my-lens/Cargo.toml",
    '[package]\nname = "my-lens"\n\n[lib]\npath = "src/my_lens.rs"\n[dependencies]\n',
  ],
])
const place = { repo: "https://github.com/o/r", commit: "abc", dir: "/r" }

test("Rust's items by module, with their docs and ends", () => {
  const { definitions, packages } = rustDefinitions(files, manifests)
  assert.deepEqual(
    [...packages],
    [
      ["my-lens", "my_lens"],
      ["plain", "plain"],
    ],
  )
  assert.deepEqual(
    definitions
      .filter(({ partOf }) => !partOf)
      .map(
        ({ name, kind, line, end, test }) => `${name} ${kind} ${line}-${end}${test ? " t" : ""}`,
      ),
    [
      "my_lens module 1-28",
      "my_lens.lens module 1-31",
      "my_lens.lens.Lens struct 11-15",
      "my_lens.lens.Lens.MAX const 21-21",
      "my_lens.lens.Lens.new method 23-23",
      "my_lens.lens.Lens.size method 24-24",
      "my_lens.lens.Lens.fmt method 27-27",
      "my_lens.lens.Shape trait 30-30",
      "my_lens.lens.Shape.N const 30-30",
      "my_lens.lens.Shape.area method 30-30",
      "my_lens.lens.Shape.twice method 30-30",
      "my_lens.lens.Shape.name method 31-31",
      "my_lens.other module 1-4",
      "my_lens.other.Error enum 2-2",
      "my_lens.other.deep module 1-1",
      "my_lens.other.deep.grow function 1-1",
      "my_lens.other.open function 4-4",
      "my_lens.make! macro 11-11",
      "my_lens.NAMES const 14-14",
      "my_lens.inner module 16-21",
      "my_lens.inner.helper function 19-19",
      "my_lens.lens.Lens.from_inner method 20-20",
      "my_lens.tests module 24-28 t",
      "my_lens.tests.keeps_its_order function 26-26 t",
      "my_lens.tests.Op struct 27-27 t",
      "plain module 1-3",
      "plain.Error enum 1-1",
      "plain.open function 2-2",
      "plain.Result type 3-3",
      "my_lens.bin.my_lens module 1-1",
      "my_lens.bin.my_lens.main function 1-1",
      "my_lens.test.order module 1-1 t",
      "my_lens.test.order.check_all function 1-1 t",
    ],
  )
  const of = (name: string) => definitions.find((d) => d.name === name)!
  assert.equal(of("my_lens").doc, "Lenses, see `lens.md`.\nAnd more.")
  assert.equal(of("my_lens.inner").doc, "Within.")
  assert.equal(of("my_lens.lens.Lens.new").signature, "pub const fn new(x: u8) -> Self")
  assert.match(of("my_lens.lens.Lens").signature, /^pub struct Lens<.*[^]*Its focus[^]*\}$/)
  assert.deepEqual(
    definitions.filter(({ partOf }) => partOf).map(({ name }) => name.replace("my_lens.", "")),
    ["lens.Lens.focus", "lens.Lens.size", "other.Error.Io", "other.Error.Other", "plain.Error.Io"],
  )
})

test("what only looks like code is blank, a lifetime is no character", () => {
  const source = `r##"a"# {"## b'{' 'a: '\\u{7b}' "\\"{" /* { /* */ { */ // {\n<'a, 'b>`
  const { code } = maskRust(source)
  assert.equal(code.length, source.length)
  assert.ok(!code.includes("{") && code.includes("'a:") && code.endsWith("<'a, 'b>"))
})

test("names in notes lead to Rust's items as they are written there", () => {
  const code = codeIndex(files, place, manifests)
  const seen = (from?: string) => (name: string) => rustMeanings(name, code, { from }).join(" ")
  const name = seen()
  assert.equal(name("my_lens::Lens::new"), "my_lens.lens.Lens.new", "given on by the crate")
  assert.equal(name("Lens::new"), "my_lens.lens.Lens.new")
  assert.equal(name("deep::grow"), "my_lens.other.deep.grow")
  assert.equal(name("Error::Io"), "my_lens.other.Error.Io plain.Error.Io")
  assert.equal(seen("plain")("Error::Io"), "plain.Error.Io", "the crate's own first")
  assert.equal(seen("plain")("crate::Error"), "plain.Error")
  assert.equal(name("std::Lens"), "")
  assert.equal(name("Lens::missing"), "")
  const linked = (body: string, more = {}) =>
    linkCode(body, code, {
      ...{ hrefOf: (n: string) => `/${n}`, listOf: (n: string) => `/list/${n}` },
      ...{ isNote: () => false, warn: () => {}, ...more },
    })
  assert.equal(linked("`Lens::new(1)`"), "[`Lens::new(1)`](/my_lens.lens.Lens.new)")
  assert.equal(linked("`Error::Io`"), "[`Error::Io`](/list/Error::Io)")
  assert.equal(linked("`Lens`"), "[`Lens`](/my_lens.lens.Lens)")
  assert.equal(linked("`my-lens`"), "[`my-lens`](/my_lens)")
  assert.equal(linked("`keeps_its_order`"), "[`keeps_its_order`](/my_lens.tests.keeps_its_order)")
  assert.equal(linked("[[other::Error]]"), "[`other::Error`](/my_lens.other.Error)")
  assert.equal(linked("`make!(1)`"), "[`make!(1)`](/my_lens.make!)")
  assert.equal(linked("`open()`"), "[`open()`](/list/open)")
  assert.equal(
    linked("`Lens::size`, `size(a)`"),
    "[`Lens::size`](/my_lens.lens.Lens.size), `size(a)`",
  )
  // a word, a field, a trait's method, a module, a test's type, Julia's types
  for (const none of [
    "`open`",
    "`focus`",
    "`fmt()`",
    "`lens`",
    "`Op`",
    "`Result`",
    "`x::T`",
    "`f(x::Int)`",
  ])
    assert.equal(linked(none), none)
  // in a note beside the file that defines it
  assert.match(linked("`open`", { file: "plain/src/lib.rs" }), /\/plain\.open/)
  assert.deepEqual(
    [excerpt(code, "crates/my-lens/src/lens.rs#Lens::new")].map(
      (e) => typeof e === "object" && e.line,
    ),
    [23],
  )
})

test("a doc comment as markdown", () => {
  const doc = [
    ...[
      "# Head",
      "A [`Lens`], [it](crate::Lens::new), [x][y], [no](https://a.b) and Vec<T>, `<T>`.",
    ],
    ...[
      "[y]: Shape",
      "```no_run",
      "# hidden",
      "## shown",
      "a::<T>()",
      "```",
      "```text",
      "# kept",
      "```",
    ],
  ].join("\n")
  assert.equal(
    rustMarkdown(doc),
    [
      "### Head",
      "A [`Lens`](@ref Lens), [it](@ref crate::Lens::new), [x](@ref Shape), [no](https://a.b) and Vec&lt;T>, `<T>`.",
      ...["```rust", "# shown", "a::<T>()", "```", "```text", "# kept", "```"],
    ].join("\n"),
  )
})

test("a Rust item's page; a variant's is that of its enum", () => {
  const notes = [
    parseNote("a.md", "`my_lens::Lens`, `my_lens::other::Error::Io`, [[Error::Other]]"),
    parseNote("crates/my-lens/src/odd/place.md", "`open` and `my-lens`, `Io::x`, `Error::Io`"),
    parseNote("crates/my-lens/src/lens.md", ""),
  ]
  // links to files, in the text of a crate
  files.set(
    "crates/my-lens/src/my_lens.rs",
    `//! [a](lens.md), [b](struct.B.html), [c][d]\n//!\n//! [d]: ../../../a.md\n${lib}`,
  )
  const index = slugIndex(notes.map(({ slug }) => slug))
  const vault = { dir: "/r", notes, cards: [], index } as unknown as Vault
  const warnings: string[] = []
  addCode(vault, codeIndex(files, place, manifests), "en", (w) => warnings.push(w))
  assert.deepEqual(warnings, [])
  assert.match(notes[0].body, /\/code\/my_lens\/other\/Error\).*\/code\/my_lens\/other\/Error\)$/)
  assert.match(notes[1].body, /\/code\/my_lens\/other\/open\)/)
  assert.deepEqual(
    vault.notes.slice(3).map(({ slug, title }) => `${slug} ${title}`),
    [
      "code/my_lens/index my_lens",
      "code/my_lens/lens/Lens my_lens::lens::Lens",
      "code/my_lens/other/Error my_lens::other::Error",
      "code/my_lens/other/open my_lens::other::open",
    ],
  )
  assert.match(vault.notes[3].body, /\[a\]\(\/crates\/my-lens\/src\/lens\), b, \[c\]\[d\]/)
  assert.match(vault.notes[3].body, /^\[d\]: \/a$/m)
  assert.match(vault.notes[3].body, /see \[`lens\.md`\]\(\/crates\/my-lens\/src\/lens\)/)
  const { body } = vault.notes[4]
  assert.match(body, /```rust\npub struct Lens</)
  assert.match(body, /\[the error\]\(\/code\/my_lens\/other\/Error\)/)
  assert.ok(!body.includes("hidden") && body.includes("[`Shape::area`]("))
})
