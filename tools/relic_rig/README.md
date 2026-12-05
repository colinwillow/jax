# RELIC: raw Tripo mesh -> game hero (models/characters/relic_unrigged.glb -> relic.glb)

Colin's pipeline (colinwillow/blender-addons, `pipeline/`), Auto-Rig Pro, plus the RELIC steps here. Run in order (Blender 4.0 + ARP from `pipeline/setup.sh`;
the .mjs steps from a folder whose node_modules has @gltf-transform/{core,extensions,cli} + draco3dgltf, e.g. /home/user/arp/gt).

    blender -b --factory-startup --python prep_relic.py -- relic_unrigged.glb in.glb 0      # WELD (merge 0.0001, UVs kept, sharp edges from split normals), 1.8 m, grounded
    pipeline/run_rig.sh in.glb r/rig                                                         # ARP Smart + AI landmarks, body + fingers (bound at voxel 6)
    blender -b --factory-startup --python pipeline/arp2mix.py -- r/rig.glb r/mix.glb          # mixamorig_X names
    blender -b --factory-startup --python relic_hair.py -- r/mix.glb r/hair.glb               # dreads -> material relic_hair, on the Head; back-pack -> relic_pack
    xvfb-run -a blender -b --factory-startup --python pipeline/to_tpose.py -- r/hair.glb r/mixT.glb --sheet r/tp   # A-pose rest -> T
    node noico.mjs r/mixT.glb r/mixT2.glb                                                     # (drop ARP's dummy mesh if any)
    KEEP_HEAD=1 node chains_relic.mjs r/mixT2.glb r/chains.glb                                # one spring chain per dread (hair_<k>_0..3); beard stays on the Head
    node headtop.mjs r/chains.glb r/final.glb                                                 # + mixamorig_HeadTop_End (the game's hair head collider needs it)
    node handorder.mjs r/final.glb r/final2.glb                                               # hand children in Mixamo order (Pinky .. Thumb)
    node thumbfix.mjs r/final2.glb r/final3.glb                                               # Thumb1 back onto the thumb base (ARP put it behind the wrist)
    node chaincheck_relic.mjs r/final3.glb                                                    # rest error ~0, 0 body verts move when every chain bends
    gltf-transform resize --width 2048 --height 2048 / webp / draco  -> models/characters/relic.glb

`chains_relic.mjs` / `chaincheck_relic.mjs` are the pipeline's chains.mjs / chaincheck.mjs with the three.js path pointed at this repo, the cape step skipped
when there is no cape material, and `KEEP_HEAD=1` skipping the Head -> spine move below the neck (his beard hangs on his chest and must follow his head).
