#!/bin/bash
# Rebuild models/cybergirl.glb from his ARP .blend (Blender 5.0): tools/cg_convert.py (bpy 5.x: twist weights folded, ribbon chains, a clean
# body hierarchy, root.x turned up) -> tools/arp_prep.py (finger names, 1.75 m, weapon bones) -> pipeline/bake.py (the shared 26 clips) -> Draco.
# NOTE: the .blend's texture is NOT packed (it points at his Downloads); once the texture is in the repo, pack / apply it before the export.
set -e
J=$(cd "$(dirname "$0")/.." && pwd); P=$J/../blender-addons/pipeline; W=$J/work; cd $W
/home/user/arp/bl/bin/python $J/tools/cg_convert.py -- $J/models/blender/cyber_girl_rigged_ARP.blend cg_raw.glb
/home/user/arp/bl/bin/python $J/tools/arp_prep.py cg_raw.glb cg_rig.glb 1.75
CLIPS=$(grep -o 'CLIPS="[^"]*"' $J/tools/rig_jax.sh | head -1 | cut -d'"' -f2)
args=""; for pair in $CLIPS; do a=${pair%%:*}; s=${pair#*:}; args="$args --donor donors/$s.glb *:$a"; done
/home/user/arp/bl/bin/python $P/bake.py cg_rig.glb cg_baked.glb $args
/home/user/arp/gt/node_modules/.bin/gltf-transform draco cg_baked.glb $J/models/cybergirl.glb
