#!/usr/bin/env bash
# The ranked matches read whole (pipeline/gather.ts) live in a branch of their own, `matches`, always with one single commit.
#   bash scripts/pile.sh bring    puts that branch in cache/parsed
#   bash scripts/pile.sh keep     saves cache/parsed as that branch
set -euo pipefail
cd "$(dirname "$0")/.."; dir=cache/parsed; mkdir -p "$dir"
now() { git ls-remote --heads origin matches | cut -f1; }
if [ "$1" = bring ]; then
  # A failed connection stops here with an error. It must never look like an empty branch, or the next save would replace it.
  at=$(now); if [ -z "$at" ]; then echo "There is no matches branch yet"; exit 0; fi
  git fetch -q --depth 1 origin "$at"; git archive "$at" | tar -x -C "$dir"; echo "$at" > cache/pile-at
elif [ "$1" = keep ]; then
  export GIT_INDEX_FILE="$PWD/cache/pile-index"; rm -f "$GIT_INDEX_FILE"; git="$(git rev-parse --absolute-git-dir)"
  (cd "$dir" && git --git-dir="$git" --work-tree=. add -A .); n=$(node -p "require('./$dir/reach.json').n")
  new=$(git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" commit-tree "$(git write-tree)" -m "$n ranked matches read whole, $(date -u '+%F %H:%M') UTC")
  # Only over the version that was brought: if somebody else saved in between, this one fails instead of losing theirs.
  git push -q --force-with-lease="refs/heads/matches:$(cat cache/pile-at 2>/dev/null || true)" origin "$new:refs/heads/matches"; echo "$new" > cache/pile-at; echo "Saved $n matches"
else echo "bring or keep"; exit 1; fi
