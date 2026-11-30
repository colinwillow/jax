#!/bin/bash
# The syntax gate for the split game (build 177): join src/ parts in PARTS.txt order and parse them as ONE module -- a duplicate declaration
# across two parts, or a part cut mid-statement, fails here instead of blanking the page.
set -e; cd "$(dirname "$0")/.."
for p in $(cat src/PARTS.txt); do cat "src/$p.js"; done | node --input-type=module --check && echo "check ok ($(cat src/PARTS.txt | wc -l) parts)"
