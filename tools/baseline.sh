#!/usr/bin/env bash
# Build MathStruct sites with one engine checkout, then survey their vaults (A1) and weigh their
# output (A2).
#
#   tools/baseline.sh ENGINE_DIR OUT_DIR SITE_REPO...
#
# ENGINE_DIR  a checkout of this repository to build with (ICOSAHEDRITE_DIR; QUARTZ_DIR in a site
#             that has not switched, which is set too); for a baseline with Quartz, a
#             worktree of main, so the checkout being worked on stays clean
# OUT_DIR     receives, per site: <name>/public/ (the built site), <name>.survey.json,
#             <name>.weight.json and <name>.log
# SITE_REPO   checkouts of the site repositories; the build script is site/build.sh or
#             docs/site/build.sh (the sites that stage their notes into ENGINE_DIR/content)
#
# Environment: BROWSER_PAGES (default 5) pages per site loaded in Chromium; 0 for none, `kinds`
# for one of each kind (parity.ts).
# ICOSAHEDRITE=1 builds the sites that have not switched with the new engine too, configured by
# tools/sites/<repo>.config.ts of this checkout.
# Then: npx tsx tools/survey.ts table OUT_DIR/*.survey.json
#       npx tsx tools/parity.ts summary OUT_DIR/*.weight.json
set -euo pipefail

TOOLS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENGINE="$(cd "${1:?usage: baseline.sh ENGINE_DIR OUT_DIR SITE_REPO...}" && pwd)"
mkdir -p "${2:?usage: baseline.sh ENGINE_DIR OUT_DIR SITE_REPO...}"
OUT="$(cd "$2" && pwd)"
shift 2
BROWSER_PAGES="${BROWSER_PAGES:-5}"
TSX="$TOOLS/../node_modules/.bin/tsx"
if [[ "${ICOSAHEDRITE:-0}" == 1 ]]; then
  # two sites stage their notes into <engine>/content; a stand-in keeps them out of the checkout
  shim="$(mktemp -d)"
  trap 'rm -rf "$shim"' EXIT
  mkdir -p "$shim/mathstruct"
  printf '#!/bin/sh\nexec "%s" "$@"\n' "$ENGINE/mathstruct/site.sh" >"$shim/mathstruct/site.sh"
  chmod +x "$shim/mathstruct/site.sh"
  ENGINE="$shim"
fi

export ICOSAHEDRITE_DIR="$ENGINE" QUARTZ_DIR="$ENGINE"

# the config file a site is built with, and the site's path on the domain from its baseUrl
# ("mathstruct.org/Sophia" -> /Sophia/)
config_of() {
  local site="$1/site"
  [[ -x "$site/build.sh" ]] || site="$1/docs/site"
  if [[ -f "$site/site.config.ts" ]]; then echo "$site/site.config.ts"
  elif [[ "${ICOSAHEDRITE:-0}" == 1 ]]; then echo "$TOOLS/sites/$(basename "$(cd "$1" && pwd)").config.ts"
  else echo "$site/quartz.config.ts"; fi
}
base_of() {
  local url
  url="$(grep -m1 'baseUrl' "$(config_of "$1")" | grep -o '"[^"]*"' | tail -1 | tr -d '"')"
  if [[ "$url" == */* ]]; then echo "/${url#*/}/"; else echo "/"; fi
}
# the other sites' paths, so that links from one site to another are not reported as broken
declare -A BASES
for repo in "$@"; do BASES["$repo"]="$(base_of "$repo")"; done

for repo in "$@"; do
  name="$(basename "$(cd "$repo" && pwd)")"
  log="$OUT/$name.log"
  public="$OUT/$name/public"
  rm -rf "$public" && mkdir -p "$public"
  echo ">> $name"
  config="$(config_of "$repo")"
  if [[ "$config" != */quartz.config.ts ]]; then export SITE_CONFIG="$config"; else unset SITE_CONFIG; fi
  start=$(date +%s)
  if [[ -x "$repo/site/build.sh" ]]; then
    site="$repo/site"
    content="$(sed -n 's/^CONTENT="\$HERE\/\(.*\)"$/\1/p' "$site/build.sh")"
    content="$(cd "$site/$content" && pwd)"
    "$site/build.sh" "$public" >"$log" 2>&1 || { echo "   build failed, see $log"; continue; }
  elif [[ -x "$repo/docs/site/build.sh" ]]; then
    site="$repo/docs/site"
    content="$ENGINE/content" # staged there by the site's build script
    VAULT_OUT="$public" VAULT_COMMENTS=1 "$site/build.sh" >"$log" 2>&1 || { echo "   build failed, see $log"; continue; }
  else
    echo "   no site/build.sh or docs/site/build.sh in $repo"
    continue
  fi
  echo "   built in $(($(date +%s) - start)) s"

  "$TSX" "$TOOLS/survey.ts" scan "$content" --name "$name" --config "$config" \
    --out "$OUT/$name.survey.json" || echo "   survey failed"
  roots=(--base "${BASES[$repo]}")
  for other in "$@"; do
    [[ "$other" != "$repo" && "${BASES[$other]}" != "/" ]] && roots+=(--external "${BASES[$other]}")
  done
  "$TSX" "$TOOLS/parity.ts" weigh "$public" --name "$name" "${roots[@]}" --browser "$BROWSER_PAGES" \
    --out "$OUT/$name.weight.json" >/dev/null || echo "   weighing failed"
done
