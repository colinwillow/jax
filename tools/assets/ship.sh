#!/bin/bash
# Merge main, raise the build past it, check, push (up to 3 tries when somebody else pushes in between). Commit your own work first. bash tools/assets/ship.sh "what it is"
set -e; cd "$(dirname "$0")/../.."
for i in 1 2 3; do git fetch -q origin main
  if ! git merge --no-edit -q origin/main; then U=$(git diff --name-only --diff-filter=U); echo "conflicts: $U"
    for f in $U; do case $f in src/PARTS.txt) ;; index.html) ;; src/00_core.js) git checkout --theirs src/00_core.js;; *) echo "BY HAND: $f"; exit 1;; esac; done
    grep -q '<<<<<<<' index.html src/PARTS.txt && python3 tools/assets/mergeparts.py; if grep -qE '^(<<<<<<<|>>>>>>>)' index.html src/PARTS.txt src/00_core.js; then echo "markers left"; exit 1; fi; git add $U; git commit -q --no-edit; fi
  bash tools/bump.sh | tail -1; git add index.html src/00_core.js; git commit -q -m "$1 (build $(grep -o 'const BUILD = [0-9]*' src/00_core.js | grep -o '[0-9]*$'))"
  if git push -q origin HEAD:main; then echo PUSHED; git log -1 --oneline; exit 0; fi; done; exit 1
