#!/usr/bin/env bash
# Build one MathStruct site with this checkout.
#
#   mathstruct/site.sh SITE_DIR CONTENT_DIR [OUT_DIR] [--serve]
#
# SITE_DIR holds the site's own files:
#   site.config.ts                       the site's options; a site that has this file is built
#                                        with the new engine (engine/)
#   quartz.config.ts, quartz.layout.ts   otherwise: the site's configuration for Quartz
#   .tikz-cache/                         rendered TikZ diagrams, committed (created if missing)
#   static/                              optional: files that replace the engine's (icon.png, ...)
# CONTENT_DIR is the vault. OUT_DIR defaults to SITE_DIR/public.
# --serve serves on http://localhost:8080 and shows a note again when it changes.
#
# Environment: SITE_BASEURL replaces the site's baseUrl (a preview build). SITE_CONFIG names a
# site.config.ts elsewhere, to try the new engine on a site that has not switched.
#
# Sites do not call this directly but through their own site/build.sh, which first fetches
# this repository (see MATHSTRUCT.md).
set -euo pipefail

ENGINE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SITE="$(cd "${1:?usage: site.sh SITE_DIR CONTENT_DIR [OUT_DIR] [--serve]}" && pwd)"
CONTENT="$(cd "${2:?usage: site.sh SITE_DIR CONTENT_DIR [OUT_DIR] [--serve]}" && pwd)"
shift 2
OUT="$SITE/public"
SERVE=0
for arg in "$@"; do
  case "$arg" in
    --serve) SERVE=1 ;;
    *) mkdir -p "$arg" && OUT="$(cd "$arg" && pwd)" ;;
  esac
done
CONFIG="$SITE/site.config.ts"
if [[ -n "${SITE_CONFIG:-}" ]]; then
  [[ -f "$SITE_CONFIG" ]] || { echo "!! SITE_CONFIG: $SITE_CONFIG does not exist" >&2; exit 1; }
  CONFIG="$(cd "$(dirname "$SITE_CONFIG")" && pwd)/$(basename "$SITE_CONFIG")"
fi
mkdir -p "$SITE/.tikz-cache"

# dependencies, reinstalled whenever the lockfile changes
install() {
  local dir="$1" hash
  hash="$(sha1sum "$dir/package-lock.json" | cut -d' ' -f1)"
  if [[ "$(cat "$dir/node_modules/.mathstruct-lock" 2>/dev/null)" != "$hash" ]]; then
    echo ">> npm ci"
    # (esbuild, sharp and @parcel/watcher get their native binaries from optional dependencies,
    # so npm >= 12 blocking install scripts by default does no harm)
    (cd "$dir" && npm ci --no-audit --no-fund)
    echo "$hash" > "$dir/node_modules/.mathstruct-lock"
  fi
}

# KaTeX renders a bad formula as red text rather than failing; say where
report_math() {
  if grep -rlq 'class="katex-error"' "$OUT" --include='*.html'; then
    echo "!! KaTeX parse errors in:"
    grep -rl 'class="katex-error"' "$OUT" --include='*.html' | sed "s#^$OUT/#   #"
  fi
}

# --- the new engine ------------------------------------------------------------------
if [[ -f "$CONFIG" ]]; then
  # site.config.ts is TypeScript, which Node reads itself since 22.18
  if ! node -e 'const [a, b] = process.versions.node.split("."); process.exit(a > 22 || (a == 22 && b >= 18) ? 0 : 1)'; then
    echo "!! Node 22.18 or newer is needed, this is $(node --version)" >&2
    exit 1
  fi
  install "$ENGINE/engine"
  export ICOSAHEDRITE_SITE="$SITE" ICOSAHEDRITE_CONFIG="$CONFIG" ICOSAHEDRITE_VAULT="$CONTENT"
  export ICOSAHEDRITE_OUT="$OUT" ASTRO_TELEMETRY_DISABLED=1
  cd "$ENGINE/engine"
  if [[ $SERVE -eq 1 ]]; then
    # (--ignore-lock keeps it in the foreground, also when a coding agent runs it)
    exec node_modules/.bin/astro dev --port 8080 --ignore-lock
  fi
  node_modules/.bin/astro build
  report_math
  exit 0
fi

# --- Quartz ----------------------------------------------------------------------------
install "$ENGINE"
# The site's files go over the engine's. The checkout's own config, layout and static files are
# put back afterwards, so a checkout used for developing the engine stays clean.
restore() {
  git -C "$ENGINE" checkout -q -- quartz.config.ts quartz.layout.ts quartz/static 2>/dev/null || true
  git -C "$ENGINE" clean -q -f -- quartz/static 2>/dev/null || true
}
trap restore EXIT
cp "$SITE/quartz.config.ts" "$ENGINE/quartz.config.ts"
cp "$SITE/quartz.layout.ts" "$ENGINE/quartz.layout.ts"
if [[ -d "$SITE/static" ]]; then cp -r "$SITE/static/." "$ENGINE/quartz/static/"; fi
rm -rf "$ENGINE/.tikz-cache" && ln -s "$SITE/.tikz-cache" "$ENGINE/.tikz-cache"

cd "$ENGINE"
if [[ $SERVE -eq 1 ]]; then
  npx quartz build --serve -d "$CONTENT" -o "$OUT"
else
  npx quartz build -d "$CONTENT" -o "$OUT"
  report_math
fi
