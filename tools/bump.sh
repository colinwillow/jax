#!/bin/bash
# Raise the build number everywhere it lives: src/00_core.js BUILD (the badge + model URLs) and index.html's loader V (?v= on every part),
# so a phone that cached the last build fetches the new one instead of running stale code. Then the syntax gate.
set -e; cd "$(dirname "$0")/.."
n=$(( $(grep -o 'const BUILD = [0-9]*' src/00_core.js | grep -o '[0-9]*$') + 1 ))
sed -i "s/const BUILD = [0-9]*;/const BUILD = $n;/" src/00_core.js
sed -i "s#const V = 'v=[0-9]*'#const V = 'v=$n'#; s#>BUILD [0-9]*<#>BUILD $n<#" index.html
bash tools/check.sh
echo "build $n"
