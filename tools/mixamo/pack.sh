#!/bin/bash
# STEP 4 -- the downloaded Mixamo set INTO THE GAME as a character:
#   bash tools/mixamo/pack.sh <hero.glb> <id> [<download folder>]
# hero.glb: his model (mixamorig_* skeleton; weapon joints optional). id: the CHARS id -> models/<id>.glb + models/<id>_poses.glb.
# download folder: what mixamo_set.js fetched on this hero (the .fbx files + cyanide_manifest.json). Without it -- or for any clip it
# lacks (the 6 non-Mixamo ones always) -- the clip comes from the original CYANIDE's bake (models/characters/cybergirl.glb), retargeted.
#  1 resolve the files (Mixamo's names + the manifest's order), FBX -> clips, PICK by pose against the game's clip (look-alikes, slider
#    sweeps, the window) -- tools/mixamo/{resolve,pick}.mjs, fbx2clip.py
#  2 prep her: decompress, an A-pose rest turned into the T (to_tpose.py), scale her head to CYANIDE's (1.517 m) and APPLY it (bones at scale 1) -- hero_prep.py
#  3 bake every clip + his three C4D stance poses onto her (blender-addons/pipeline/bake.py: rest-delta retarget; with a Mixamo download
#    on her own skeleton it is exact)
#  4 the weapon joints: HIS, when his model has them (kept exactly as he placed them, scaled with her -- weaponframe.mjs --keep);
#    DERIVED from the original CYANIDE's hold only when it has none (weaponframe.mjs). Then WebP + Draco
#  5 checks: weapon joints vs the reference, every clip vs the game's by pose, the arms vs the torso, grip renders
# Needs blender-addons/pipeline/setup.sh once per container (bpy, gltf-transform).
set -eo pipefail
J=$(cd "$(dirname "$0")/../.." && pwd); T=$J/tools/mixamo; P=$J/../blender-addons/pipeline; PY=/home/user/arp/bl/bin/python; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform
HERO=$(realpath "$1"); ID=$2; DL=${3:+$(realpath "$3")}; W=$J/work/mixamo/$ID; mkdir -p $W/plain $W/clips $W/donors $W/check
[ -n "$ID" ] || { echo "usage: pack.sh <hero.glb> <id> [<download folder>]"; exit 1; }
cd $J; rm -f $W/prep.glb $W/baked.glb $W/poses_baked.glb $W/fixed.glb   # never reuse a stale step
for f in "$HERO:hero" "models/characters/cybergirl.glb:ref" "models/characters/cybergirl_poses.glb:refposes"; do $GT copy "${f%%:*}" "$W/plain/${f##*:}.glb" >/dev/null; done
# the clips the hero set needs (cyanide_motions.json, set "hero")
CLIPS=$(node -e "console.log(require('$T/cyanide_motions.json').filter(e=>e.set==='hero').map(e=>e.gameName).join(' '))")
declare -A USE
if [ -n "$DL" ]; then
  echo "== 1. the downloads"
  node $T/resolve.mjs "$DL" $W/resolved.json
  node -e "
    const R=require('$W/resolved.json'), safe=k=>k.replace(/[^A-Za-z0-9_.=,-]+/g,'_');
    require('fs').writeFileSync('$W/jobs_all.json', JSON.stringify(Object.entries(R).filter(([k,r])=>!r.skin).map(([k,r])=>({in:r.path,out:'$W/clips/'+safe(k)+'.glb'}))));"
  $PY $T/fbx2clip.py -- $W/jobs_all.json 2>&1 | grep -E "^CLIPS|FAILED"
  node $T/pick.mjs $W/resolved.json $W/clips models/characters/cybergirl.glb $W/picks.json
  node -e "
    const R=require('$W/resolved.json'), K=require('$W/picks.json'), jobs=[];
    for (const [g,p] of Object.entries(K)) { if (!p.best || p.best.err > 60) continue; const r=R[p.best.key];
      jobs.push(Object.assign({in:r.path,out:'$W/donors/'+g+'.glb'}, p.best.from!=null ? {from:p.best.from,to:p.best.to} : {})); }
    require('fs').writeFileSync('$W/jobs_pick.json', JSON.stringify(jobs));"
  $PY $T/fbx2clip.py -- $W/jobs_pick.json 2>&1 | grep -E "^CLIPS|FAILED"
fi
echo "== 2. prep"
# REST = T: every clip assumes a T-pose rest; a model bound in an A-pose (arms ~45 deg down) would carry every clip's arms ~45 deg low, into the
# body. Measured; above 15 deg the pose goes through blender-addons/pipeline/to_tpose.py (pose -> bake into the mesh -> apply as rest, same weights)
ARMDOWN=$($PY $P/to_tpose.py -- $W/plain/hero.glb /dev/null --measure 2>/dev/null | grep "\[TP\] BEFORE" | sed 's/.*"Left": {"arm": \([-0-9.]*\).*/\1/')
echo "   rest pose: upper arms ${ARMDOWN:-?} deg below level"
if [ -n "$ARMDOWN" ] && awk "BEGIN{exit !($ARMDOWN > 15)}"; then
  echo "   -> an A-POSE rest: to_tpose.py (arms level, palms down, baked into the mesh as the new rest)"
  $PY $P/to_tpose.py -- $W/plain/hero.glb $W/plain/heroT.glb 2>&1 | grep -E "\[TP\] (AFTER|CHECK)" | sed 's/^/   /'
  mv $W/plain/heroT.glb $W/plain/hero.glb
fi
$PY $T/hero_prep.py -- $W/plain/hero.glb $W/prep.glb 2>&1 | grep -E "^PREP|Error"
echo "== 3. bake"
args=""; fb=""; nd=0
for c in $CLIPS; do if [ -f $W/donors/$c.glb ]; then args="$args --donor $W/donors/$c.glb *:$c"; nd=$((nd+1)); else fb="$fb $c"; fi; done
node $T/graft.mjs pick $W/plain/ref.glb $W/plain/fallback.glb "$(echo $fb | tr ' ' ',')" >/dev/null
echo "   $nd clips from the downloads, $(echo $fb | wc -w) from the original CYANIDE:$fb"
$PY $P/bake.py $W/prep.glb $W/baked.glb $args --donor $W/plain/fallback.glb $fb 2>&1 | grep -E "^\[BAKE\] (target|wrote|MISSING)|Error"
node $T/graft.mjs poses $W/plain/ref.glb $W/plain/refposes.glb $W/posedonor.glb >/dev/null
$PY $P/bake.py $W/prep.glb $W/poses_baked.glb --donor $W/posedonor.glb pose_pistol pose_rifle pose_rpg 2>&1 | grep -E "^\[BAKE\] wrote|Error"
echo "== 4. weapon joints + compress"
# his own joints win: never overwrite a placement he made by hand (build 341: the derived hold put her pistols through her wrists)
if node -e "const b=require('fs').readFileSync('$W/plain/hero.glb'),L=b.readUInt32LE(12);process.exit(JSON.parse(b.slice(20,20+L)).nodes.some(n=>/weapon_root_right$/.test(n.name||''))?0:1)"; then
  WREF=$W/plain/hero.glb; WMODE=--keep; echo "   weapon joints: KEEPING his (from $(basename "$HERO"), scaled with her)"
else
  WREF=models/characters/cybergirl.glb; WMODE=; echo "   weapon joints: his model has none -> DERIVED from the original CYANIDE's hold"
fi
node $T/weaponframe.mjs $WREF $W/baked.glb $WMODE --write $W/fixed.glb | grep -E "^(KEEP|set|wrote)"
node $T/graft.mjs slim $W/poses_baked.glb $W/poses_slim.glb >/dev/null
$GT webp $W/fixed.glb $W/t1.glb --quality 88 >/dev/null && $GT draco $W/t1.glb models/$ID.glb >/dev/null
$GT copy $W/poses_slim.glb models/${ID}_poses.glb >/dev/null
ls -la models/$ID.glb models/${ID}_poses.glb | awk '{print "   " $5, $9}'
echo "== 5. checks"
echo "   weapon joints vs $( [ -n "$WMODE" ] && echo 'HIS placement' || echo 'the original CYANIDE' ) (must be 0.0 / 0.0):"
node $T/weaponframe.mjs $WREF models/$ID.glb Right | grep "off by"
node $T/weaponframe.mjs $WREF models/$ID.glb Left | grep "off by"
node $T/check.mjs models/$ID.glb models/${ID}_poses.glb $W/check
