#!/usr/bin/env bash
# Check the size budget (Q-SPEC-001 §6, A10) of the new engine: build Quartz's docs and the given
# sites with this checkout, weigh them, and fail if a page is over the budget. CI runs it with one
# real site.
#
#   tools/budget.sh OUT_DIR [SITE_REPO...]
#
# OUT_DIR and SITE_REPO are those of tools/baseline.sh. Needs Playwright with Chromium, installed
# globally (NODE_PATH). A site need not have switched: tools/sites/<repo>.config.ts is used then.
set -euo pipefail

TOOLS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENGINE="$(cd "$TOOLS/.." && pwd)"
mkdir -p "${1:?usage: budget.sh OUT_DIR [SITE_REPO...]}"
OUT="$(cd "$1" && pwd)"
shift
TSX="$ENGINE/node_modules/.bin/tsx"

# baseline.sh goes on after a site that fails, so a result of an earlier run must not stand in
weights=("$OUT/docs.weight.json")
for repo in "$@"; do weights+=("$OUT/$(basename "$(cd "$repo" && pwd)").weight.json"); done
rm -f "${weights[@]}"

echo ">> docs"
rm -rf "$OUT/docs" && mkdir -p "$OUT/docs/site"
SITE_CONFIG="$TOOLS/docs.config.ts" "$ENGINE/mathstruct/site.sh" "$OUT/docs/site" "$ENGINE/docs" \
  "$OUT/docs/public" >"$OUT/docs.log" 2>&1 || { tail -30 "$OUT/docs.log"; exit 1; }
"$TSX" "$TOOLS/parity.ts" weigh "$OUT/docs/public" --name docs --base /docs/ --browser kinds \
  --out "$OUT/docs.weight.json" >/dev/null &
docs=$!
if [[ $# -gt 0 ]]; then
  ICOSAHEDRITE=1 BROWSER_PAGES=kinds "$TOOLS/baseline.sh" "$ENGINE" "$OUT" "$@"
  for repo in "$@"; do
    name="$(basename "$(cd "$repo" && pwd)")"
    [[ -f "$OUT/$name.weight.json" ]] || { tail -30 "$OUT/$name.log"; exit 1; }
  done
fi
wait $docs

"$TSX" "$TOOLS/budget.ts" "${weights[@]}"
