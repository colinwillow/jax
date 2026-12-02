#!/bin/bash
# Rebuild models/characters/cybergirl.glb from his ARP .blend (Blender 5.0): tools/cg_convert.py (bpy 5.x: twist weights folded, ribbon chains, a clean
# body hierarchy, root.x turned up) -> tools/arp_prep.py (finger names, 1.75 m, weapon bones) -> pipeline/bake.py (the shared 26 clips) -> Draco.
# NOTE: the .blend's texture is NOT packed (it points at his Downloads); once the texture is in the repo, pack / apply it before the export.
set -e
J=$(cd "$(dirname "$0")/.." && pwd); P=$J/../blender-addons/pipeline; W=$J/work; cd $W
/home/user/arp/bl/bin/python $J/tools/cg_convert.py -- $J/models/blender/cyber_girl_rigged_ARP.blend cg_raw.glb
/home/user/arp/bl/bin/python $J/tools/arp_prep.py cg_raw.glb cg_rig.glb 1.75
CLIPS="idle:Rifle_Aiming_Idle_1 run_f:Run_Forward run_fl:Run_Forward_Left run_fr:Run_Forward_Right run_l:Run_Left run_r:Run_Right
 run_b:Run_Backward_2 run_bl:Run_Backward_Left run_br:Run_Backward_Right jump:Rifle_Jump fall:Falling_Idle flip:Running_Forward_Flip
 roll:Running_Dive_Roll land:Fall_A_Land_To_Standing_Idle_01 chop:Standing_Melee_Attack_Downward sweep:Standing_Melee_Attack_Horizontal
 legs_f:Standard_Run legs_b:Running_Backward legs_l:Left_Strafe legs_r:Right_Strafe float:Floating throw:Throw calm:Neutral_Idle
 swap:Grab_Rifle_From_Behind_Shoulder up_back:Getting_Up_2 up_belly:Getting_Up_3"
args=""; for pair in $CLIPS; do a=${pair%%:*}; s=${pair#*:}; args="$args --donor donors/$s.glb *:$a"; done
/home/user/arp/bl/bin/python $P/bake.py cg_rig.glb cg_baked.glb $args
/home/user/arp/gt/node_modules/.bin/gltf-transform draco cg_baked.glb $J/models/characters/cybergirl.glb
