#!/usr/bin/env bash
# Check the size budget (Q-SPEC-001 §6, A10) of the pages: build this repository's site and the given
# sites with this checkout, weigh them, and fail if a page is over the budget. CI runs it with one
# real site.
#
#   tools/budget.sh OUT_DIR [SITE_REPO...]
#
# OUT_DIR and SITE_REPO are those of tools/baseline.sh. Needs Playwright with Chromium, installed
# globally (NODE_PATH).
set -euo pipefail

TOOLS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENGINE="$(cd "$TOOLS/.." && pwd)"
mkdir -p "${1:?usage: budget.sh OUT_DIR [SITE_REPO...]}"
OUT="$(cd "$1" && pwd)"
shift
TSX="$ENGINE/node_modules/.bin/tsx"

# baseline.sh goes on after a site that fails, so a result of an earlier run must not stand in
weights=("$OUT/vault.weight.json")
for repo in "$@"; do weights+=("$OUT/$(basename "$(cd "$repo" && pwd)").weight.json"); done
rm -f "${weights[@]}"

echo ">> vault"
rm -rf "$OUT/vault" && mkdir -p "$OUT/vault"
"$ENGINE/mathstruct/site.sh" "$ENGINE/site" "$ENGINE/vault" "$OUT/vault/public" >"$OUT/vault.log" 2>&1 ||
  { tail -30 "$OUT/vault.log"; exit 1; }
"$TSX" "$TOOLS/parity.ts" weigh "$OUT/vault/public" --name vault --base /Icosahedrite/ \
  --browser kinds --out "$OUT/vault.weight.json" >/dev/null &
vault=$!
if [[ $# -gt 0 ]]; then
  BROWSER_PAGES=kinds "$TOOLS/baseline.sh" "$ENGINE" "$OUT" "$@"
  for repo in "$@"; do
    name="$(basename "$(cd "$repo" && pwd)")"
    [[ -f "$OUT/$name.weight.json" ]] || { tail -30 "$OUT/$name.log"; exit 1; }
  done
fi
wait $vault

"$TSX" "$TOOLS/budget.ts" "${weights[@]}"
