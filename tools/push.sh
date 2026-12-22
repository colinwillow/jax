#!/bin/bash
# PUSH A BUILD without ever pushing a half-merged tree (2650 did): commit your work first, then: bash tools/push.sh "what changed". Pull, bump, check, commit, push; it stops at the first failure. EXTRA="paths" = evidence to add
set -euo pipefail; cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "STOP: commit your changes first"; exit 1; }
git pull -q --rebase || { echo "STOP: merge conflict. Resolve it, git rebase --continue, run this again"; exit 1; }
[ ! -d .git/rebase-merge ] && [ "$(git branch --show-current)" = main ] || { echo "STOP: still in a rebase"; exit 1; }
bash tools/bump.sh; ! grep -lE '^(<<<<<<<|>>>>>>>)' index.html look.js src/*.js src/PARTS.txt || { echo "STOP: conflict markers"; exit 1; }
B=$(grep -o "const V = 'v=[0-9]*'" index.html | head -1 | grep -o "[0-9]*"); git add index.html src/00_core.js ${EXTRA:-}
git commit -qm "Build $B: $1" ${TRAILER:+-m "$TRAILER"}; git push -q origin main:main; git fetch -q; [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] && echo "pushed build $B"
