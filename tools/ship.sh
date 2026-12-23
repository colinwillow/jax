#!/bin/bash
# SAFE PUSH for every worker: git add your own files, then  bash tools/ship.sh "message"
# commits, merges origin/main, looks for merge markers, bumps, runs check.sh, pushes. Stops at the first thing that is wrong.
set -euo pipefail; cd "$(dirname "$0")/.."
[ -n "${1:-}" ] || { echo "a message, please"; exit 1; }
[ -z "$(git diff --name-only)" ] || { echo "CHANGED BUT NOT ADDED:"; git diff --name-only; exit 1; }
T="${TRAILER:-Co-Authored-By: Claude <noreply@anthropic.com>}"
git diff --cached --quiet || git commit -qm "$1" -m "$T"
for try in 1 2 3; do
  git fetch -q origin main
  git merge -q origin/main -m "Merge remote-tracking branch 'origin/main' into HEAD" || { echo "MERGE CONFLICT: fix each file by hand, git add it, git commit, then run this again"; exit 1; }
  if git grep -nE '^(<<<<<<< |>>>>>>> )' -- src index.html docs models/outfits; then echo "MERGE MARKERS: stop"; exit 1; fi
  if git diff --quiet origin/main HEAD -- src index.html; then echo "docs / pictures only: no bump"; n="-"; else
    bash tools/bump.sh; n=$(grep -o 'const BUILD = [0-9]*' src/00_core.js | grep -o '[0-9]*$')
    bash tools/check.sh || { echo "CHECK FAILED: not pushed"; exit 1; }
    git add index.html src/00_core.js; git diff --cached --quiet || git commit -qm "Build $n: $1" -m "$T"
  fi
  if git push -q origin HEAD:main; then echo "pushed, build $n"; exit 0; fi
  echo "somebody pushed first, again ($try)"
done
echo "NOT PUSHED after 3 tries"; exit 1
