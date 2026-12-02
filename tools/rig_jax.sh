#!/bin/bash
# Rebuild models/characters/jax.glb from his ARP export (jax_outfit_01_rigged_ARP.glb): finger names to ARP's c_ form + scale to 1.75 m
# (tools/arp_prep.py) -> bake the same 16 library clips as the Gillie suit (pipeline/bake.py renames bones to Mixamo) ->
# WebP textures + Draco mesh (gltf-transform). Needs blender-addons/pipeline/setup.sh once per container, and the donor GLBs
# that tools/rig_gillie.sh makes in work/donors.
set -e
J=$(cd "$(dirname "$0")/.." && pwd); P=$J/../blender-addons/pipeline; W=$J/work; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform
cd $W
/home/user/arp/bl/bin/python $J/tools/arp_prep.py $J/jax_outfit_01_rigged_ARP.glb jax_rig.glb 1.75
CLIPS="idle:Rifle_Aiming_Idle_1 run_f:Run_Forward run_fl:Run_Forward_Left run_fr:Run_Forward_Right run_l:Run_Left run_r:Run_Right
 run_b:Run_Backward_2 run_bl:Run_Backward_Left run_br:Run_Backward_Right jump:Rifle_Jump fall:Falling_Idle flip:Running_Forward_Flip
 roll:Running_Dive_Roll land:Fall_A_Land_To_Standing_Idle_01 chop:Standing_Melee_Attack_Downward sweep:Standing_Melee_Attack_Horizontal
 legs_f:Standard_Run legs_b:Running_Backward legs_l:Left_Strafe legs_r:Right_Strafe float:Floating throw:Throw calm:Neutral_Idle swap:Grab_Rifle_From_Behind_Shoulder up_back:Getting_Up_2 up_belly:Getting_Up_3"
args=""; for pair in $CLIPS; do a=${pair%%:*}; s=${pair#*:}; args="$args --donor donors/$s.glb *:$a"; done
/home/user/arp/bl/bin/python $P/bake.py jax_rig.glb jax_baked.glb $args
$GT webp jax_baked.glb t1.glb --quality 88 && $GT draco t1.glb $J/models/characters/jax.glb
