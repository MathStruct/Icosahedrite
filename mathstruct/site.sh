#!/usr/bin/env bash
# Build one MathStruct site with this checkout.
#
#   mathstruct/site.sh SITE_DIR CONTENT_DIR [OUT_DIR] [--serve]
#
# SITE_DIR holds the site's own files:
#   site.config.ts   the site's options (engine/src/lib/site.ts documents them)
#   .tikz-cache/     rendered TikZ diagrams, committed (created if missing)
#   .example-cache/  what the notes' examples gave, committed (with the option `examples`)
#   static/          optional: files that replace those of the preset and the engine (icon.png, ...)
# Its options go over those that all MathStruct sites share (preset.ts).
# CONTENT_DIR is the vault. OUT_DIR defaults to SITE_DIR/public.
# --serve serves on http://localhost:8080 and shows a note again when it changes.
#
# Environment: SITE_BASEURL replaces the site's baseUrl (a preview build). SITE_BRANCHES, patterns such
# as "wip/*", builds previews of these branches into the site too (branches.sh).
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
if [[ ! -f "$CONFIG" ]]; then
  echo "!! $CONFIG does not exist." >&2
  if [[ -f "$SITE/quartz.config.ts" ]]; then
    echo "!! This engine no longer contains Quartz. To go on building with Quartz, set QUARTZ_REF in" >&2
    echo "!! the site's build.sh to 1da90080c158892e6e71d917b9ade8509632c44c, the last commit that has" >&2
    echo "!! it. To switch, see https://github.com/MathStruct/Icosahedrite/blob/main/MATHSTRUCT.md" >&2
  fi
  exit 1
fi
mkdir -p "$SITE/.tikz-cache"

# site.config.ts is TypeScript, which Node reads itself since 22.18
if ! node -e 'const [a, b] = process.versions.node.split("."); process.exit(a > 22 || (a == 22 && b >= 18) ? 0 : 1)'; then
  echo "!! Node 22.18 or newer is needed, this is $(node --version)" >&2
  exit 1
fi

cd "$ENGINE/engine"
# dependencies, reinstalled whenever the lockfile changes
hash="$(sha1sum package-lock.json | cut -d' ' -f1)"
if [[ "$(cat node_modules/.mathstruct-lock 2>/dev/null)" != "$hash" ]]; then
  echo ">> npm ci"
  # (esbuild and sharp get their native binaries from optional dependencies, so npm >= 12 blocking
  # install scripts by default does no harm)
  npm ci --no-audit --no-fund
  echo "$hash" > node_modules/.mathstruct-lock
fi

export ICOSAHEDRITE_SITE="$SITE" ICOSAHEDRITE_CONFIG="$CONFIG" ICOSAHEDRITE_VAULT="$CONTENT"
export ICOSAHEDRITE_PRESET="$ENGINE/mathstruct/preset.ts" ICOSAHEDRITE_OUT="$OUT" ASTRO_TELEMETRY_DISABLED=1
if [[ $SERVE -eq 1 ]]; then
  # (--ignore-lock keeps it in the foreground, also when a coding agent runs it)
  exec node_modules/.bin/astro dev --port 8080 --ignore-lock
fi
node_modules/.bin/astro build

# KaTeX renders a bad formula as red text rather than failing; say where
if grep -rlq 'class="katex-error"' "$OUT" --include='*.html'; then
  echo "!! KaTeX parse errors in:"
  grep -rl 'class="katex-error"' "$OUT" --include='*.html' | sed "s#^$OUT/#   #"
fi

if [[ -n "${SITE_BRANCHES:-}" ]]; then
  "$ENGINE/mathstruct/branches.sh" "$SITE" "$CONTENT" "$OUT"
fi
