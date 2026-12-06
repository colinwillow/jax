# R0-H4 V2 (Dec 2026): his new models/characters/R0-H4.glb has NO skull front flap -- r0h4.glb is now his file copied as is
# (no flap chain: the flap chain below was V1 only) + his JOINTS RE-SEATED on the mesh's bend points. His V2 bones were moved after skinning
# (bind == rest, but shoulder / elbow / knee / ankle sat 4-7% of the head height off where the skin weights bend: arms squashed, shoulders pinched):
#   gltf-transform copy R0-H4.glb r0.glb
#   node bindrest.mjs r0.glb        # bind vs rest per bone (0 = consistent)
#   node jointfit.mjs r0.glb        # each joint vs the centre of its parent/child weight-blend ring (V1: <2.5%; hip + wrist carry a fixed bias, leave them)
#   node rebind.mjs r0.glb rb.glb '*Shoulder>*Arm' '*Arm>*ForeArm' '*UpLeg>*Leg' '*Leg>*Foot'   # joints onto the blend centres, rotations + weights kept
#   (1235) + the WRISTS and every FINGER joint ('*ForeArm>*Hand', '*Hand>*Hand<F>1', '<F>1>2', '<F>2>3'; CARRY=1 moves the finger tips with their parent):
#     his whole hand skeleton sat ~5% of the head height above the mesh's hand (the 'alien hands' + wrist kink); node jf2.mjs r0.glb 'A>B' ... measures any pair
#   node liftroot.mjs rb.glb rb2.glb 0.045   # his soles sit 4.5% below the rig origin at rest: the 'root' joint lifts rig + skin (the game plants by the Hips height)
#   gltf-transform draco rb2.glb r0h4.glb

# R0-H4: his rigged file -> game hero (models/characters/R0-H4.glb -> r0h4.glb)

His file is already rigged (Auto-Rig Pro + Mixamo names, 53 joints, fingers, A-pose bind, MOUSSA-style 'mixamo' root at 0.01). 'muscular male warrior 3d model.glb'
(R0-H2) is the same mesh unrigged. Nothing re-rigged; one chain added:

    gltf-transform copy R0-H4.glb r0.glb                 # un-Draco
    node flapchain.mjs r0.glb flap.glb                   # the skull FRONT FLAP (a loose 62-vert piece) on flap_0..3 under the Hips
    node chaincheck_r0.mjs flap.glb                      # rest error 1.6e-4 m (= his file), only the flap's verts move when the chain bends
    gltf-transform draco flap.glb r0h4.glb               # (his texture is already 2048 webp)

Game row: sashChains ['flap_0'] (MOUSSA's sash path: bodyCaps + ground), heft 1.6, headY 1.52, leanFix 2. Checks: node tools/herocheck.mjs r0h4 (CLIPS=1: every clip).
