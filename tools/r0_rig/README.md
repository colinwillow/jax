# R0-H4 V2 (Dec 2026): his new models/characters/R0-H4.glb has NO skull front flap -- r0h4.glb is now his file copied as is
# (cp models/characters/R0-H4.glb models/characters/r0h4.glb; already Draco + 2048 webp). The flap chain below was V1 only.

# R0-H4: his rigged file -> game hero (models/characters/R0-H4.glb -> r0h4.glb)

His file is already rigged (Auto-Rig Pro + Mixamo names, 53 joints, fingers, A-pose bind, MOUSSA-style 'mixamo' root at 0.01). 'muscular male warrior 3d model.glb'
(R0-H2) is the same mesh unrigged. Nothing re-rigged; one chain added:

    gltf-transform copy R0-H4.glb r0.glb                 # un-Draco
    node flapchain.mjs r0.glb flap.glb                   # the skull FRONT FLAP (a loose 62-vert piece) on flap_0..3 under the Hips
    node chaincheck_r0.mjs flap.glb                      # rest error 1.6e-4 m (= his file), only the flap's verts move when the chain bends
    gltf-transform draco flap.glb r0h4.glb               # (his texture is already 2048 webp)

Game row: sashChains ['flap_0'] (MOUSSA's sash path: bodyCaps + ground), heft 1.6, headY 1.52, leanFix 2. Checks: node tools/herocheck.mjs r0h4 (CLIPS=1: every clip).
