#!/bin/bash
# SAFE PUSH: bash tools/vehicles/ship.sh "message" : merges origin/main, checks, bumps, checks again, commits, pushes. Stops at the first thing that is wrong (nothing with merge markers can leave)
set -euo pipefail; cd "$(dirname "$0")/../.."
[ -n "${1:-}" ] || { echo "a message, please"; exit 1; }
[ -z "$(git diff --name-only)" ] || { echo "NOT ADDED YET:"; git diff --name-only; exit 1; }
git diff --cached --quiet || git commit -qm "$1" -m "${TRAILER:-Co-Authored-By: Claude <noreply@anthropic.com>}"
git fetch -q origin main; git merge -q origin/main -m "Merge remote-tracking branch 'origin/main' into HEAD" || { echo "MERGE CONFLICT: fix it by hand"; exit 1; }
if grep -rn '^<<<<<<< \|^>>>>>>> ' index.html src docs; then echo MARKERS; exit 1; fi
bash tools/bump.sh; n=$(grep -o 'const BUILD = [0-9]*' src/00_core.js | grep -o '[0-9]*$')
git add index.html src/00_core.js; git commit -qm "Build $n: $1" -m "${TRAILER:-Co-Authored-By: Claude <noreply@anthropic.com>}"; git push origin HEAD:main; echo "pushed build $n"
