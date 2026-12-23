# CYAN'S ULTRA SUIT

**Now (build 2765): the body under it.** `cyanbase` ("BASE", a skin of Cyan). Colin's `models/cyan_bare.glb` stays untouched; `tools/cyanbase/rig.mjs` makes `models/characters/cyan_base_game.glb`:
- 5,517 triangles, 1 mesh, 1 material, one 2K texture, 53 Mixamo bones + 4 weapon joints
- the thin painted coverings became a plain dark bodysuit (collar to mid-thigh), painted only: no extra triangles
- the ear pieces are their own closed shells, all on the Head bone.

## Sockets (empty nodes in the file, axes = hers: +Z front, +Y up in her rest pose)
| socket | bone |
|---|---|
| `socket_back` (on the skin, between the shoulder blades) | Spine2 |
| `socket_ear_L/R` (centre of the outer disc) | Head |
| `socket_shoulder_L/R` (the joint) | LeftArm / RightArm |
| `socket_forearm_L/R`, `socket_thigh_L/R`, `socket_shin_L/R` (half way down) | the bone of that name |

## Her size in game (cm, rest pose, about 172 tall). Pieces must be bigger than this
| part | length | width x depth, top / middle / bottom |
|---|---|---|
| upper arm | 23.8 | 6.7 x 11.2 / 6.5 x 9.3 / 5.2 x 7.1 |
| forearm | 22.8 | 7.5 x 7.1 / 5.5 x 7.3 / 3.6 x 5.7 |
| thigh | 41.2 | 17.9 x 23.7 / 18.0 x 20.3 / 9.9 x 12.9 |
| shin | 43.6 | 10.9 x 12.8 / 11.3 x 11.3 (13.4 at the calf) / 6.1 x 7.6 |
| waist | | 15.9 x 13.5 |
| chest | | 23.0 x 21.1 |

Room between her arms and torso, measured on the bare body (cm, the closer arm): idle 1.4, walk 4, runs 2.6 to 3.9, pistol 2.6, slide 1.3. A thick forearm or hip plate needs its own arm spread (`armOut`), like CYAN 03.

## Plan for the pieces
- About 22 rigid pieces. Each is 100 % on ONE helper bone that hangs under her body bone, so nothing bends. The unfold moves the helper bones only; at rest nothing is computed.
- All pieces are one mesh with one 1024 texture. Ribbed tubes: a chain of rings from `socket_back` to `socket_ear`, on the hair / sash chains (07), in the same mesh.
- Body hidden under closed plates is not drawn.

| (estimate) | triangles | draws |
|---|---|---|
| suit, full | 9-11k | +1, +1 in the shadow pass |
| suit on LOW (no small latches, no ink shells) | 5-6k | +1 |

## What can be reused
- `CUSTOMIZATION.md` g (plate timeline) and h (plates shot off): plans only, no code. Its prototype, `tools/segswap.mjs`, swaps a skinned limb: its region rule is useful for hiding covered body, the rest is not.
- `src/12zzm_herocar.js`: `hcShow` (waves), `hcHard` (hard stop), latches, pink seams, the sounds. This is the part to build on.
