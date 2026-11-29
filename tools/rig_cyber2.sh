#!/bin/bash
# Rebuild models/cybergirl.glb from his Mixamo-rigged GLB (models/cyber_girl.glb) + his Mixamo clips fitted to her body (animations/*.fbx):
#   decompress -> tools/cg2_prep.py (dummy out, 1.75 m, weapon bones, RIBBON chains) -> each FBX to a donor GLB (tools/fbx2donor.py)
#   -> pipeline/bake.py: HER clips for locomotion / air / knockdown / hits / slide / idles, the Y Bot library for what she lacks (the RPG upper
#   body, pickaxe, throw, swap, flip, jump) -> WebP + Draco. Clip roles measured with tools/floatscan.py (which Floating is which, which get-up).
set -e
J=$(cd "$(dirname "$0")/.." && pwd); P=$J/../blender-addons/pipeline; W=$J/work; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform; PY=/home/user/arp/bl/bin/python
mkdir -p $W/cg2/don; cd $W
$GT copy $J/models/cyber_girl.glb cg2/plain.glb
$PY $J/tools/cg2_prep.py -- cg2/plain.glb cg2/rig.glb
for f in $J/animations/*.fbx; do b=$(basename "$f" .fbx | tr ' ()' '___' | sed 's/__*/_/g;s/_$//'); $PY $J/tools/fbx2donor.py -- "$f" "cg2/don/$b.glb"; done
HER="legs_f:Fast_Run_2 jog:Running_1 walk:Walking_7 legs_b:Running_Backward_2 legs_l:Left_Strafe_2 legs_r:Right_Strafe_2 float:Floating_3
 float_back:Floating_5 float_belly:Floating_4 up_back:Getting_Up_1 up_belly:Standing_Up roll:Sprinting_Forward_Roll_2 slide:Running_Slide_1
 hitback:Getting_Hit_Backwards hithead1:Big_Hit_To_Head_1 hithead2:Big_Hit_To_Head_2 fallroll:Falling_To_Roll_1 calm:Idle_4 idle2:Idle_5"
YBOT="idle:Rifle_Aiming_Idle_1 run_f:Run_Forward run_fl:Run_Forward_Left run_fr:Run_Forward_Right run_l:Run_Left run_r:Run_Right run_b:Run_Backward_2
 run_bl:Run_Backward_Left run_br:Run_Backward_Right jump:Rifle_Jump fall:Falling_Idle flip:Running_Forward_Flip land:Fall_A_Land_To_Standing_Idle_01
 chop:Standing_Melee_Attack_Downward sweep:Standing_Melee_Attack_Horizontal throw:Throw swap:Grab_Rifle_From_Behind_Shoulder"
args=""; for pair in $HER; do a=${pair%%:*}; s=${pair#*:}; args="$args --donor cg2/don/$s.glb *:$a"; done
for pair in $YBOT; do a=${pair%%:*}; s=${pair#*:}; args="$args --donor donors/$s.glb *:$a"; done
$PY $P/bake.py cg2/rig.glb cg2/baked.glb $args
$GT webp cg2/baked.glb cg2/t1.glb --quality 88 && $GT draco cg2/t1.glb $J/models/cybergirl.glb
