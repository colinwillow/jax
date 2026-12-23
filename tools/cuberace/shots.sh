#!/bin/bash
# one round of looks: bash tools/cuberace/shots.sh <outdir> <sheet.jpg> <l1,l2,...>  (hot.mjs first; the page of tools/live/page.mjs on 9811)
cd "$(dirname "$0")/../.."; rm -rf "$1"; TM=${TM:-NIGHT} bash tools/cuberace/live.sh "$1" ${V:-34} "$3" | sed -E 's/"f".*"err"/err/'; F=; for l in ${3//,/ }; do F="$F $1/l$l.png"; done; python3 tools/cuberace/sheet.py "$2" ${H:-800} ${C:-4} $F
