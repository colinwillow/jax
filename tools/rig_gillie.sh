#!/bin/bash
# Rebuild models/characters/gillie.glb from gillie_suit.glb: scale to 1.75 m -> Auto-Rig Pro (Smart + AI, voxel bind) -> bake
# library clips (retarget-anims, Mixamo on Y Bot) with blender-addons/pipeline/bake.py (rest-corrected FK + foot pass).
# Needs: bash blender-addons/pipeline/setup.sh once per container; retarget-anims + blender-addons cloned beside jax.
set -e
J=$(cd "$(dirname "$0")/.." && pwd); P=$J/../blender-addons/pipeline; LIB=$J/../retarget-anims/library/clips
W=$J/work; mkdir -p $W/donors; cd $W
blender -b --factory-startup --python $P/orient.py -- $J/gillie_suit.glb o0.glb 0      # already faces -Y: no turn, grounded, centred on the legs
blender -b --factory-startup --python $J/tools/prep.py -- o0.glb in.glb                # 1.75 m tall
bash $P/run_rig.sh in.glb rig
# cut the RPG off his back AFTER rigging (the voxel bind fails on the cut mesh; cutting the rigged one keeps its weights):
# loose parts, largest first, as tools/parts.py lists them -- 1 = the launcher, 3/5/7 its sight + grip bits, 162-165 four bolts
# (tools/cut.py does the same on a bare mesh and renders back/side views to check a cut)
/home/user/arp/bl/bin/python $J/tools/cut_rigged.py rig.glb rig_cut.glb 1,3,5,7,162,163,164,165
# weapon bones in both hands (weapon_root_left/right + weapon_tip/_2); already 1.75 m, so the scale is x1
/home/user/arp/bl/bin/python $J/tools/arp_prep.py rig_cut.glb gillie_rig.glb 1.75
CLIPS="idle:Rifle_Aiming_Idle_1 run_f:Run_Forward run_fl:Run_Forward_Left run_fr:Run_Forward_Right run_l:Run_Left run_r:Run_Right
 run_b:Run_Backward_2 run_bl:Run_Backward_Left run_br:Run_Backward_Right jump:Rifle_Jump fall:Falling_Idle flip:Running_Forward_Flip
 roll:Running_Dive_Roll land:Fall_A_Land_To_Standing_Idle_01 chop:Standing_Melee_Attack_Downward sweep:Standing_Melee_Attack_Horizontal
 legs_f:Standard_Run legs_b:Running_Backward legs_l:Left_Strafe legs_r:Right_Strafe float:Floating throw:Throw calm:Neutral_Idle swap:Grab_Rifle_From_Behind_Shoulder up_back:Getting_Up_2 up_belly:Getting_Up_3"
cp $J/tools/skinify.mjs /home/user/arp/gt/; args=""
for pair in $CLIPS; do a=${pair%%:*}; s=${pair#*:}
  (cd /home/user/arp/gt && node skinify.mjs $LIB/$s.glb $W/donors/$s.glb)   # library clips have no skin: add a stub so Blender makes an armature
  args="$args --donor donors/$s.glb *:$a"; done
/home/user/arp/bl/bin/python $P/bake.py gillie_rig.glb gillie.glb $args
cp gillie.glb $J/models/characters/gillie.glb
# compress like every character: WebP textures + Draco (the game loads with DRACOLoader)
GT=/home/user/arp/gt/node_modules/.bin/gltf-transform
$GT webp gillie.glb t1.glb --quality 88 && $GT draco t1.glb $J/models/characters/gillie.glb
