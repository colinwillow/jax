# tools/cloak -- adding dynamic chains to a cloak / cape that is welded into one mesh

Made for PINK II (`models/characters/pink_skin_02.glb` -> `pink_skin_02_game.glb`). Starting point: blender-addons `pipeline/chains.mjs` + `chaincheck.mjs`
(cape rows / hair strands, but those need the cape on its own material). Here cloak, straps and body were ONE welded mesh with ONE texture.

Run in a folder whose `node_modules` has `@gltf-transform/core`, `@gltf-transform/extensions` and `draco3dgltf` (three comes from `vendor/`).

| step | script | what it does |
|---|---|---|
| 1 | `layer.mjs in.glb` | LAYER TEST: for every vertex, a ray to its nearest body bone; if it crosses another triangle first the vertex is OUTER (cloak, straps, pads). Components of the outer set -> `layer.json`. The biggest outer sheet is the cloak + hood. |
| 2 | `cloakscan.mjs in.glb` | the cloak = the biggest outer sheet minus the hood (vertices nearest the Neck / Head bones keep the Head) -> `cloak.json`; prints its spread by angle round the body. |
| 3 | `straps.mjs in.glb .095 .09` | straps / buckles / D-rings that sit ON the cloak: near the cloak sheet, below the chest, off the torso + leg bones, not near a hand, on the cloak's side / back arc, not arm-weighted -> `ride.json`. |
| 3b | `grow.mjs in.glb .07` | grows the cloak set over the welded mesh into neighbours that are clearly not body (the inner lining / folded edges the layer test misses). |
| 4 | `cloak_rig.mjs in.glb out.glb cloak.json ride.json` | adds the chains (`cloak_<k>_<j>` on Spine2, `strap_L/R_<j>` for the two front buckle tails) + inverse binds; reweights ONLY the cloak + strap vertices: two neighbouring chains (smoothstep across) x two joints (linear down) = exactly 4 influences, nothing cut; no body share (the game feathers the top edge by turning each chain's root only part way, chainTune.rootTurn); verts above the chains' roots (hood back / collar) keep their own weights. Draco out. |
| 5 | `cloak_check.mjs in.glb out.glb` | rest pose error; no vertex off the chains moves when every chain bone bends 45 deg; every vertex off the chains keeps its exact original weights. |

Check the classification by painting it: `tools/heroview.html` (`HV.paint(cat)`), a standalone GLB viewer for headless renders.
PINK II's lists are kept here (`pink_skin_02.cloak.json`, `pink_skin_02.ride.json`), so step 4 + 5 re-run without redoing 1-3.

Weight evidence: `images/feedback/pink2_weights.jpg` (down-the-chain heat + band blend, five views).

**Panels welded into the body shell (RELIC's back skirt, Dec 14):** `skirt_sel.mjs in.glb sel.json y0 y1 zmax R` picks the panel's vertices by place + thigh-axis
distance + texel colour (paint-check them with `tools/heroview.html` `HV.paint`), then `SEL=sel.json BLEND=.25 HEM=.3 SPLITX=0 node panel_rig.mjs in.glb out.glb mixamorig_Hips
skirt_L:S:L,skirt_R:S:R 4` -- island `S` = that list; `HEM` fades the chain share out over the bottom as `BLEND` does at the top, so whatever is welded under the hem keeps its weights.
