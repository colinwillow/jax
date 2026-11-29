#!/bin/bash
# Raise the build number everywhere it lives: main.js BUILD (the badge + model URLs) and index.html's ?v= on main.js,
# so a phone that cached the last build fetches the new one instead of running stale code.
set -e; cd "$(dirname "$0")/.."
n=$(( $(grep -o 'const BUILD = [0-9]*' main.js | grep -o '[0-9]*$') + 1 ))
sed -i "s/const BUILD = [0-9]*;/const BUILD = $n;/" main.js
sed -i "s#main.js?v=[0-9]*#main.js?v=$n#; s#>BUILD [0-9]*<#>BUILD $n<#" index.html
node --input-type=module --check < main.js
echo "build $n"
