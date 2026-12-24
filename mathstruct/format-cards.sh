#!/usr/bin/env bash
# Give the cards of a vault their ids, and write the edges between them by id.
#
#   mathstruct/format-cards.sh CONTENT_DIR
#
# A `.card` without an id gets one; `to: "[[Monad]]"` becomes the id of that card, with its title as
# a comment. Files change in place: look at the diff before a commit.
set -euo pipefail

CONTENT="$(cd "${1:?usage: format-cards.sh CONTENT_DIR}" && pwd)"
cd "$(dirname "${BASH_SOURCE[0]}")/../engine"
[[ -d node_modules ]] || npm ci --no-audit --no-fund
exec node_modules/.bin/tsx scripts/formatCards.ts "$CONTENT"
