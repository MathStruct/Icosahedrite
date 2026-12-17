#!/usr/bin/env bash
# A stand-in for mathstruct/site.sh that builds a site with the new engine (engine/) instead of
# Quartz, so that a site's own build script runs unchanged against it:
#
#   ICOSAHEDRITE=1 tools/baseline.sh ENGINE_DIR OUT_DIR SITE_REPO...
#
# baseline.sh puts this script at <shim>/mathstruct/site.sh and passes <shim> as QUARTZ_DIR.
# Only SITE_DIR CONTENT_DIR [OUT_DIR] are taken (no --serve). The site's quartz.config.ts gives
# baseUrl, pageTitle and ignorePatterns (tools/site-json.ts). Until A9 replaces it.
set -euo pipefail

SELF="$(readlink -f "${BASH_SOURCE[0]}")"
TOOLS="$(dirname "$SELF")"
REPO="$(dirname "$TOOLS")"
SITE_DIR="$(cd "${1:?usage: site.sh SITE_DIR CONTENT_DIR [OUT_DIR]}" && pwd)"
CONTENT="$(cd "${2:?usage: site.sh SITE_DIR CONTENT_DIR [OUT_DIR]}" && pwd)"
OUT="$(realpath -m "${3:-$SITE_DIR/public}")"

json="$(mktemp --suffix .json)"
trap 'rm -f "$json"' EXIT
"$REPO/node_modules/.bin/tsx" "$TOOLS/site-json.ts" "$SITE_DIR/quartz.config.ts" "$CONTENT" >"$json"
cd "$REPO/engine"
ICOSAHEDRITE_SITE="$json" ICOSAHEDRITE_OUT="$OUT" ASTRO_TELEMETRY_DISABLED=1 \
  node_modules/.bin/astro build
