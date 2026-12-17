#!/bin/bash
# FRACTURE SANDBOX houses: fracture offline (houses.py under the pipeline's headless Blender python) + Draco (gltf-transform).
# Needs blender-addons/pipeline/setup.sh's bpy venv + gltf-transform (/home/user/arp). Writes models/fracture/house_{a,b,c}.{glb,json}.
set -e
J=$(cd "$(dirname "$0")/../.." && pwd); A=/home/user/arp; GT=$A/gt/node_modules/.bin/gltf-transform
PY=$A/bl/bin/python; [ -x $PY ] || PY=python3
$PY $J/tools/fracture/houses.py "$@"
for f in $J/work/fracture/house_*.glb; do
  n=$(basename $f)
  # positions are chunk-relative (small ranges): 14 bits is sub-millimetre; the ids (_CHUNK) must survive exactly: generic at 16 bits
  $GT draco $f $J/models/fracture/$n --quantize-position 14 --quantize-normal 8 --quantize-texcoord 12 --quantize-color 8 --quantize-generic 16 >/dev/null
  echo "$n $(du -k $f | cut -f1) KB -> $(du -k $J/models/fracture/$n | cut -f1) KB"
done
