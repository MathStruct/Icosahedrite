#!/usr/bin/env bash
# Build previews of a site's branches into a built site (C20). Called by site.sh, after it has built
# the site itself, if SITE_BRANCHES is set.
#
#   SITE_BRANCHES="wip/* draft/*" mathstruct/branches.sh SITE_DIR CONTENT_DIR OUT_DIR
#
# Each branch of `origin` that one of the patterns fits, and that has commits HEAD does not, is
# checked out beside the repository and built with its own notes and configuration to
# OUT_DIR/b/<branch>/, a "/" in its name written "-". OUT_DIR/b/branches.json lists them. A branch
# that does not build is left out and named; the site is published without it.
#
# Only branches of the repository itself are built, never a fork's: a site's configuration is a
# program, and runs with the rights of the job that deploys the site.
set -euo pipefail

TOOLS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SITE="$(cd "$1" && pwd)"
CONTENT="$(cd "$2" && pwd)"
OUT="$(cd "$3" && pwd)"
REPO="$(git -C "$SITE" rev-parse --show-toplevel)"
if [[ -e "$OUT/b" ]]; then
  echo "!! no previews of branches: the site has a page or folder named b" >&2
  exit 0
fi
WORK="$(mktemp -d)"
clean() {
  git -C "$REPO" worktree remove --force "$WORK/repo" 2>/dev/null || true
  rm -rf "$WORK"
}
trap clean EXIT

declare -A taken
list=""
while read -r ref; do
  branch="${ref#refs/remotes/origin/}"
  fits=0
  set -f # the patterns are for branches, not for files
  for pattern in $SITE_BRANCHES; do
    # shellcheck disable=SC2053
    [[ "$branch" == $pattern ]] && fits=1
  done
  set +f
  [[ $fits -eq 1 && "$branch" != HEAD ]] || continue
  git -C "$REPO" merge-base --is-ancestor "$ref" HEAD && continue
  name="$(printf %s "$branch" | tr -c 'A-Za-z0-9._-' '-')"
  if [[ -n "${taken[$name]:-}" ]]; then
    echo "!! $branch is not built: its address is that of ${taken[$name]}" >&2
    continue
  fi
  taken[$name]="$branch"
  echo ">> branch $branch"
  git -C "$REPO" worktree add -q --force --detach "$WORK/repo" "$ref"
  if [[ -d "$WORK/repo/${SITE#"$REPO"/}" && -d "$WORK/repo/${CONTENT#"$REPO"/}" ]] &&
    SITE_BRANCHES="" SITE_BRANCH="$branch" GITHUB_STEP_SUMMARY="" "$TOOLS/site.sh" \
      "$WORK/repo/${SITE#"$REPO"/}" "$WORK/repo/${CONTENT#"$REPO"/}" "$WORK/public" \
      >"$WORK/log" 2>&1; then
    mkdir -p "$OUT/b"
    mv "$WORK/public" "$OUT/b/$name"
    list+="$branch"$'\t'"$name"$'\t'"$(git -C "$REPO" log -1 --format=%cI "$ref")"$'\n'
  else
    echo "!! $branch does not build and is left out:" >&2
    tail -15 "$WORK/log" >&2 || true
    rm -rf "$WORK/public"
  fi
  git -C "$REPO" worktree remove --force "$WORK/repo"
done < <(git -C "$REPO" for-each-ref --format='%(refname)' refs/remotes/origin)

[[ -n "$list" ]] || exit 0
printf %s "$list" | node -e '
  const rows = require("fs").readFileSync(0, "utf8").trimEnd().split("\n")
  const branches = rows.map((row) => row.split("\t")).map(([branch, path, date]) => ({ branch, path, date }))
  console.log(JSON.stringify(branches))' >"$OUT/b/branches.json"
