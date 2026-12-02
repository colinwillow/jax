#!/bin/bash
# (build 143) Her SUIT version (his models/characters/cyber_girl_outfit_02.glb: "the same girl with more of a suit on") -- NOT Mixamo-rigged, so first
# AUTO-RIG PRO (blender-addons/pipeline: orient.py 0 -> run_rig.sh -> arp2mix.py -> handrig.py: the finger AI found no fingers in the
# gloves, so mitt + thumb chains), then the SAME prep + clip bake as tools/rig_cyber2.sh (same donors) -> models/characters/cybergirl2.glb.
set -e
J=$(cd "$(dirname "$0")/.." && pwd); P=$J/../blender-addons/pipeline; W=$J/work; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform; PY=/home/user/arp/bl/bin/python
mkdir -p $W/cg3/r; cd $W
blender -b --factory-startup --python $P/orient.py -- $J/models/characters/cyber_girl_outfit_02.glb cg3/in.glb 0 | grep ORIENT
$P/run_rig.sh cg3/in.glb cg3/r/rig
blender -b --factory-startup --python $P/arp2mix.py -- cg3/r/rig.glb cg3/r/mix.glb | grep ARP2MIX
blender -b --factory-startup --python $P/handrig.py -- cg3/r/mix.glb cg3/r/hands.glb | grep -E '^HAND' || true
$PY $J/tools/cg2_prep.py -- cg3/r/hands.glb cg3/rig0.glb
$PY $J/tools/head_pin.py -- cg3/rig0.glb cg3/rig.glb   # (build 150) the head tubes ride the head
HER="legs_f:Fast_Run_2 jog:Running_1 walk:Walking_7 legs_b:Running_Backward_2 legs_l:Left_Strafe_2 legs_r:Right_Strafe_2 float:Floating_3
 float_back:Floating_5 float_belly:Floating_4 up_back:Getting_Up_1 up_belly:Standing_Up roll:Sprinting_Forward_Roll_2 slide:Running_Slide_1
 hitback:Getting_Hit_Backwards hithead1:Big_Hit_To_Head_1 hithead2:Big_Hit_To_Head_2 fallroll:Falling_To_Roll_1 calm:Idle_4 idle2:Idle_5"
# HER rifle pack (animations/Lite Rifle Pack.zip): the RPG upper body while aiming / running in all 8 directions
mkdir -p packs cg2/rif; unzip -oq "$J/animations/Lite Rifle Pack.zip" -d packs/Lite_Rifle_Pack
RIF="idle:idle aiming|run_f:run forward|run_fl:run forward left|run_fr:run forward right|run_l:run left|run_r:run right|run_b:run backward|run_bl:run backward left|run_br:run backward right"
IFS='|' read -ra RL <<< "$RIF"; for c in "${RL[@]}"; do [ -f "cg2/rif/${c%%:*}.glb" ] || $PY $J/tools/fbx2donor.py -- "packs/Lite_Rifle_Pack/${c#*:}.fbx" "cg2/rif/${c%%:*}.glb"; done
# HER pistol pack (animations/Pistol_Handgun Locomotion Pack.zip): the PISTOL upper body (idle, run, run backward, strafes; "pistol strafe" goes
# left, "(2)" right -- measured from the hips' travel)
mkdir -p cg2/pis; unzip -oq "$J/animations/Pistol_Handgun Locomotion Pack.zip" -d packs/Pistol_Handgun_Locomotion_Pack
PIS="p_idle:pistol idle|p_run:pistol run|p_runb:pistol run backward|p_strl:pistol strafe|p_strr:pistol strafe (2)"
IFS='|' read -ra PL <<< "$PIS"; for c in "${PL[@]}"; do [ -f "cg2/pis/${c%%:*}.glb" ] || $PY $J/tools/fbx2donor.py -- "packs/Pistol_Handgun_Locomotion_Pack/${c#*:}.fbx" "cg2/pis/${c%%:*}.glb"; done
YBOT="jump:Rifle_Jump fall:Falling_Idle flip:Running_Forward_Flip land:Fall_A_Land_To_Standing_Idle_01
 chop:Standing_Melee_Attack_Downward sweep:Standing_Melee_Attack_Horizontal throw:Throw swap:Grab_Rifle_From_Behind_Shoulder"
args=""; for pair in $HER; do a=${pair%%:*}; s=${pair#*:}; args="$args --donor cg2/don/$s.glb *:$a"; done
for c in "${RL[@]}"; do a=${c%%:*}; args="$args --donor cg2/rif/$a.glb *:$a"; done
for c in "${PL[@]}"; do a=${c%%:*}; args="$args --donor cg2/pis/$a.glb *:$a"; done
for pair in $YBOT; do a=${pair%%:*}; s=${pair#*:}; args="$args --donor donors/$s.glb *:$a"; done
# Korajin's TUCK + FLIP_POSE (his: "borrow the tuck pose from that game") -- held poses for the code-driven air flips, retargeted off his heroine
[ -f cg2/heroine.glb ] || $GT copy $J/../korajin/models/characters/heroine_game.glb cg2/heroine.glb
args="$args --donor cg2/heroine.glb tuck:tuck flip_pose:flip_open weapon_melee_finish:slam"
# (build 101) KORAJIN'S MELEE (his: "bring over the melee system... the sword ones and the unarmed handsprings / flying kicks"): the katana chains
# (KATANA.orig) + the unarmed pool (CLIPS.fist) + the air kicks, off the same heroine
for c in katana_spin katana_slash_1 katana_combo3 katana_360h katana_slash_3 katana_down katana_jump_attack katana_idle melee_01 melee_02 melee_03 melee_05 flying_kick hurricane_kick slide_kick; do args="$args --donor cg2/heroine.glb $c:$c"; done # + Korajin's AIR SLAM overhead (his weapon_melee_finish)
$PY $P/bake.py cg3/rig.glb cg3/baked.glb $args
$GT webp cg3/baked.glb cg3/t1.glb --quality 88 && $GT draco cg3/t1.glb $J/models/characters/cybergirl2.glb
