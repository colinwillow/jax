# ASSET REGEN LIST (Tripo)

Every `.glb` the game loads at runtime, measured, with a verdict. Colin works down the REMAKE / FAR rows; everything else is OK as is.

**Verdicts**
- **OK** - keep.
- **REMAKE SMALLER** - regenerate at lower poly (target in the prompt).
- **NEEDS FAR VERSION** - keep the near model, add a cheap far/LOD copy.
- **NEEDS SEGMENTED VERSION** - one mesh that needs separable parts (destructible / animated).
- **CUT** - stop loading it.

**How measured** (Dec 7, HEAD `d8957f9`): a Node script parses each GLB's JSON chunk. Tris = index count / 3 per triangle primitive (POSITION count / 3 when unindexed), summed over every node that draws a mesh (Draco files carry the same counts in their accessors). Textures = the `images` array: mime, byte length of the bufferView, pixel size read from the PNG / JPEG / WebP header. "Loaded" = reached from `src/*.js` / `index.html`, including paths built from tables (`CHARS` in 07_player, `SKYLIFE.rows` in 00d, `libLoad()` in 00c, `MTN.file` + `MTN.rows/hrows` in 00_core, `ARR.files` in 03d, `gunModel()` + `ROBOANIM.names` in 09 / 04). Hidden roster heroes (`hidden: 1`, filtered out of `CHARS`) count as not loaded. Decimated = git log + code comments. Git history is no help here: most files share one bulk commit (`8aeb0f8`). Phones also shrink GLB textures when they load (07 `TEXCAP`), so texture MB is download size, not GPU size.

## Summary

| | |
|---|---|
| GLBs on disk | 79 |
| GLBs loaded at runtime | 47 (38 meshes + 2 pose-clip files + 7 robot anim-clip files) |
| Tris, all loaded files summed | ~253k (no single model is over 17k) |
| File MB, all loaded | 33.0 MB (textures 18.4 MB of it) |
| Loaded at boot (default) | hero `cyanide_base` + clip source `cybergirl` + `cybergirl_poses`, guns, sabers, jetpack, all enemies (pre-warmed in 10_update), barrel, green powerup, mech, `platform_02`, `cyber_ring`, squid |
| Loaded on pick / switch | the other 13 heroes (title roster), `ring_platform` (ARRIVAL PIECE: RING), mountains + bluffs (SKYLINE: MOUNTAINS only) |
| Over 30k tris | none |
| Rows to act on | mountains (REMAKE / CUT), rock bluffs (CUT), mech (NEEDS FAR VERSION), barrel far LOD (in progress) |

**Top 10 heaviest (tris)**

| # | File | Tris | Seen |
|---|---|---|---|
| 1 | characters/pink.glb | 16,374 | hero close-up |
| 2 | characters/relic.glb | 13,751 | hero close-up |
| 3 | characters/cyber_suit.glb | 12,928 | hero close-up |
| 4 | characters/cyanide_base.glb | 12,563 | hero close-up (default hero) |
| 5 | environment/mountains/peak_ridge_A.glb | 12,549 | far backdrop (old SKYLINE only) |
| 6 | characters/cybergirl.glb | 12,436 | hero + clip source for every borrowed-clip hero |
| 7 | characters/peaches.glb | 12,134 | hero close-up |
| 8 | environment/mountains/peak_ridge_B.glb | 11,746 | far backdrop (old SKYLINE only) |
| 9 | environment/mountains/cliff_mesa_A.glb | 10,812 | far backdrop (old SKYLINE only) |
| 10 | characters/cybergirl4.glb | 10,656 | hero close-up (YELLOW) |

Heavy in total rather than per model: mechs (6.7k each, ~20 in a level per the build-170 note, about 130k tris at mid range) and the red barrels (4k each, 31 in the street view; the 05i note says 250k of 860k tris before culling).

**Tripo prompt style** (all rows): `dark cyberpunk, near-black steel, thin neon cyan / magenta accents, low poly, game-ready, clean quads, single 1K texture, <N> tris`.

## Characters (07_player `CHARS`; hero close-up in play + title stage)

All are skinned, with one 2K WebP texture and Draco compression. Borrowed-clip heroes take their animation from `cybergirl.glb` and their poses from `cybergirl_poses.glb`. None of them is decimated (`relic` = `relic_unrigged` at 13,751 tris, `r0h4` = `R0-H4` at 8,054).

| File | Used for | Tris | Textures (size, MB) | File MB | Decimated? | Far vs near look | Verdict | Tripo prompt |
|---|---|---|---|---|---|---|---|---|
| characters/cyanide_base.glb | CYANIDE, default hero (07:162) | 12,563 | 1 x 2048 webp, 0.38 | 0.59 | no | hero close-up | OK | |
| characters/cyanide_robe.glb | CYANIDE ROBE (07:169) | 9,359 | 1 x 2048 webp, 0.69 | 0.81 | no | hero close-up | OK | |
| characters/cybergirl.glb | CYANIDE CLASSIC + the clip source for all `clipsFrom: 'cyber'` heroes (07:171) | 12,436 | 1 x 2048 webp, 0.60 | 5.00 | no | hero close-up; always loaded | OK (5 MB is its 59 clips, not the mesh) | |
| characters/cyber_suit.glb | CYANIDE ULTRA (07:177) | 12,928 | 1 x 2048 webp, 0.35 | 0.53 | no | hero close-up | OK | |
| characters/cybergirl4.glb | YELLOW (07:187) | 10,656 | 1 x 2048 webp, 0.52 | 4.30 | no | hero close-up | OK (59 own clips) | |
| characters/robothead_guy.glb | FUSE (07:192) | 6,407 | 1 x 2048 webp, 0.32 | 0.45 | no | hero close-up | OK | |
| characters/roach.glb | ROACH (07:198) | 8,426 | 1 x 2048 webp, 0.31 | 0.47 | no | hero close-up | OK | |
| characters/peaches.glb | PEACHES (07:199) | 12,134 | 1 x 2048 webp, 0.34 | 0.53 | no | hero close-up | OK | |
| characters/hero_new.glb | GRIM (07:203) | 7,529 | 1 x 2048 webp, 0.43 | 0.50 | no | hero close-up | OK | |
| characters/pink.glb | PINK (07:206) | 16,374 | 1 x 2048 webp, 0.36 | 0.62 | no | hero close-up | OK (heaviest hero; fine near) | |
| characters/pink_skin_02_game.glb | PINK II cloak (07:211) | 9,106 | 1 x 2048 webp, 0.23 | 0.61 | no | hero close-up | OK | |
| characters/moussa.glb | MOUSSA (07:215) | 7,547 | 1 x 2048 webp, 0.25 | 0.39 | no | hero close-up | OK | |
| characters/relic.glb | RELIC (07:222) | 13,751 | 1 x 2048 webp, 0.44 | 0.63 | no | hero close-up | OK | |
| characters/r0h4.glb | R0-H4 (07:230) | 8,054 | 1 x 2048 webp, 0.33 | 0.43 | no | hero close-up | OK | |
| characters/stretch.glb | STRETCH (07:235) | 7,491 | 1 x 2048 webp, 0.35 | 0.48 | no | hero close-up | OK | |
| characters/cybergirl_poses.glb | pose clips (pistol / rpg) for most heroes | 0 | none | 0.11 | n/a | clips only | OK | |
| characters/cybergirl4_poses.glb | YELLOW's pose clips | 0 | none | 0.11 | n/a | clips only | OK | |

## Weapons (09_combat; in hand, near the camera)

| File | Used for | Tris | Textures (size, MB) | File MB | Decimated? | Far vs near look | Verdict | Tripo prompt |
|---|---|---|---|---|---|---|---|---|
| guns/pistol.glb | pistol / uzi, also thigh holster on title (09:905) | 703 | none (shared `textures/weapons_01.webp`) | 0.04 | no | hand close-up | OK | |
| guns/rpg.glb | RPG (09:910) | 1,771 | none (shared) | 0.09 | no | hand close-up | OK | |
| guns/rifle.glb | rifle (09:1000) | 1,394 | none (shared) | 0.13 | no | hand close-up | OK | |
| guns/rifle_auto.glb | auto rifle (09:1000) | 2,060 | none (shared) | 0.16 | no | hand close-up | OK | |
| weapons/saber.glb | hand saber (09:362) | 1,096 | 1 x 2048 webp, 0.24 | 0.25 | no | close-up during swings | OK | |
| weapons/arm_saber.glb | arm saber blade (09:283) | 2,268 | 2 (2048 + 1024 webp), 0.30 | 0.32 | no | close-up during swings | OK | |
| jetpack.glb | jetpack on her back (09:660) | 2,280 | 2 (2048 + 1024 webp), 0.31 | 0.36 | no | close-up, always on her | OK | |

## Enemies (04_enemies, 04b, 05j; mid range, 5-30 m)

| File | Used for | Tris | Textures (size, MB) | File MB | Decimated? | Far vs near look | Verdict | Tripo prompt |
|---|---|---|---|---|---|---|---|---|
| robot_01.glb | THE ROBOT boss (04:107); 121 Tripo parts merged into 15 sections in code | 8,890 | 1 x 2048 jpeg, 1.53 | 2.06 | no (already segmented) | mid range, one at a time | OK | |
| robot_anims/Mutant_*.glb (7) | robot clips: idle, run, punch, swipe, jump, die, roar (04:121) | 0 | none | 0.04-0.14 each, 0.64 in total | n/a | clips only | OK | |
| mech_02_w.glb | MECH-02, the golem body (04:47); 87 pieces merged into 6 parts, split again on death | 6,652 | 1 x 2048 jpeg, 1.63 | 2.01 | welded, not decimated (6.2k -> 3.4k verts, same tris) | mid/far, ~20 per level | NEEDS FAR VERSION | `MECH-02 hard-surface bipedal mech, same silhouette, 6 separable parts (torso, head, 2 arms, 2 legs), dark cyberpunk, neon cyan/magenta accents, low poly, game-ready, 1K texture, 1,500 tris` |
| enemies/enemy_01_parts.glb | KASA floater, 21 named parts: body / rocks / ribs / banners / flames (04:928) | 3,850 | 1 x 2048 jpeg, 1.26 | 1.46 | no (already segmented) | mid range | OK | |
| enemies/enemy_wasp_rig.glb | WASP, from hives (04:1058) | 4,510 | 1 x 2048 jpeg, 1.58 | 1.89 | no | mid range, small, several at a time | OK | |
| enemies/flyer_01.glb | FLYER bomber, 9 rigid parts (04b:16); also the 3D title robot (08:946) | 1,368 | 1 x 2048 jpeg, 0.87 | 0.93 | no | mid range + title close-up | OK | |
| enemies/spider_walker.glb | SPIDER walker, body + 6 legs on one shared leg mesh (05j:15) | 4,542 drawn (1,852 unique) | 1 x 1024 webp, 0.17 | 0.19 | no (same tris as walker_raw) | mid range, packs | OK | |

## Props (05i, 04)

| File | Used for | Tris | Textures (size, MB) | File MB | Decimated? | Far vs near look | Verdict | Tripo prompt |
|---|---|---|---|---|---|---|---|---|
| props/barrel_red.glb | red barrel, NEAR model: 30 welded parts, one InstancedMesh, the parts fly on a blast (05i:13) | 4,047 | 1 x 1024 webp, 0.12 | 0.33 | no (welded + re-centred; 2K jpeg -> 1K webp) | near + mid, ~31 in the street view | OK (near). FAR LOD: being swapped to Colin's new 500-poly barrel (`props/barrel_)red_lowpoly.glb`, 552 tris, commit `d8957f9`) by another worker. Today past 12 m it is a ~320-tri lathe built in code (`BLOD`). | |
| powerups/powerup_green_parts.glb | POWER OF GREEN lantern dropped by the Kasa: body / glass / 2 tassels (04:1223) | 4,138 | 1 x 2048 jpeg, 1.44 | 1.64 | no | near pickup | OK | |

## Vehicles

No GLB is loaded. The bike (05m) and jet (05q) are built in code. `models/vehicles/jet*.glb` sit on disk unused (see "Not loaded").

## Environment / backdrop (03d, 00c, 00_core)

The SKYLINE switch is being built now: CYBER (default) is the procedural black cyberpunk skyline, MOUNTAINS is the old backdrop. Under CYBER, `cyber_ring` + `platform_02` still load. Mountains and bluffs load only under MOUNTAINS.

| File | Used for | Tris | Textures (size, MB) | File MB | Decimated? | Far vs near look | Verdict | Tripo prompt |
|---|---|---|---|---|---|---|---|---|
| environment/platform_02.glb | ARRIVAL PIECE: floating skinned grid platform, walkable (03d:12, default PLATFORM) | 4,048 | none (shader wire + fill) | 0.20 | no | mid-range landmark, walkable | OK | |
| environment/ring_platform.glb | ARRIVAL PIECE: RING option (03d:12) | 240 | none | 0.01 | no | mid, switch only | OK | |
| environment/cyber_ring.glb | colossal broken ring, ~168 m across (00c:118, `libLoad`) | 3,435 | 1 x 2048 jpeg, 1.10 | 1.28 | no | only seen far as a backdrop | OK | |
| environment/rock_bluffs_1k.glb | rock bluff rings at 145-236 m (00c:187, `libLoad`) | 828 | 1 x 1024 webp, 0.09 | 0.14 | no (mesh untouched, texture 2K -> 1K) | only seen far as a backdrop | CUT (old backdrop only; not loaded under SKYLINE: CYBER) | |
| environment/mountains/peak_ridge_A.glb | far peaks + ridges (`MTN.rows/hrows`, 00_core:283) | 12,549 | 1 x 1024 webp, 0.21 | 0.27 | YES | only seen far as a backdrop | REMAKE / CUT | none: replaced by the procedural skyline |
| environment/mountains/peak_ridge_B.glb | far peaks + ridges (same) | 11,746 | 1 x 1024 webp, 0.22 | 0.28 | YES | only seen far as a backdrop | REMAKE / CUT | none |
| environment/mountains/cliff_mesa_A.glb | near / medium cliffs + mesas (same) | 10,812 | 1 x 1024 webp, 0.20 | 0.28 | YES | only seen far as a backdrop | REMAKE / CUT | none |

**Mountains note:** Colin says they were decimated, show triangle artifacts, and he doesn't want mountains in the background any more. They are being replaced by the procedural black cyberpunk skyline (switch SKYLINE: CYBER default / MOUNTAINS old). There is a second decimation in code: 00_core `mtnSimplify` vertex-clusters the merged ranges at load (CLIFF DETAIL LIGHT, the default, uses 4 / 9 / 14 m cells: 67k -> 42k tris). Those snapped, dropped faces are the likely source of the triangle artifacts, on top of the Draco files.

## Sky (00d_skylife)

| File | Used for | Tris | Textures (size, MB) | File MB | Decimated? | Far vs near look | Verdict | Tripo prompt |
|---|---|---|---|---|---|---|---|---|
| enemies/enemy_squid_01.glb | SKY LIFE squid, ~90 m long, 420 m out, 200 m up, up to 4 instanced (00d:13) | 4,759 | 1 x 2048 jpeg, 1.22 | 1.45 | no ("no rig for the far version"; tentacles waved in the shader) | only seen far, in the sky | OK (a rigged / segmented version only if it becomes an enemy, per the 00d note) | |

## Not loaded (on disk, nothing loads them)

- **Hidden heroes** (`hidden: 1`): characters/jax (10.8k), gillie (15.4k), cyanide (13.1k), cybergirl2 + cybergirl2_poses (9.5k), cybergirl3 + cybergirl3_poses (10.8k).
- **Character sources / outfits:** cyber_girl, cyber_girl_outfit_02, cybergirl_outfit_03, cybergirl_yellow, cyanide_skin_02, pink_skin_02 (source of `_game`), R0-H4 (source of r0h4), relic_unrigged, `muscular male warrior 3d model.glb`. Repo root: gillie_suit.glb (17.1k), jax_outfit_01_rigged_ARP.glb.
- **Enemy sources:** enemies/enemy_01, enemy_wasp, walker_raw (6.84 MB, 2K PNGs), mech_02.glb.
- **Prop sources:** powerups/barrel_red (2K jpeg source of props/barrel_red), powerups/powerup_green. Also `props/barrel_)red_lowpoly.glb` (552 tris, 2K JPEG 0.69 MB), which is not wired in yet (FAR LOD swap in progress). Its 2K texture is 5x the near barrel's 1K webp; 512 webp or vertex colour would do at that range. Its filename has a stray `)`.
- **Environment:** portal.glb (`PORTAL.on: false`), ceiling_machine, platform_machine, rock_bluffs (2K source of `_1k`).
- **Vehicles:** vehicles/jet (11.9k), jet_segmented (17.4k), jet_unsegmented (11.6k). Jet flight code is not built yet (docs/JET_MODEL_SPEC.md).
- **Named but missing:** `models/hives/hive_flyer.glb` (`HIVE.glb` entries are all null, so hives use stand-ins), `models/sky/ship_01.glb` (commented SKYLIFE drop-in).

## Hero skyline models to generate next

Build 1262 puts in a procedural black skyline, the default **SKYLINE: CYBER** (perf LOOK; MOUNTAINS = the old backdrops). It's three depth rings of merged boxes and cylinders, ~6 draws in total:
- 0: megastructure blocks and generator stacks, ~190-205 m out.
- 1: monolith towers, ~255-275 m out.
- 2: colossi and gantry arches, ~320-345 m out, with his ring behind them.

His black squid now drifts at 300 m. The procedural pieces are placeholders: each model below replaces one kind of them in the same slot, so a new model drops into its layer without layout work.

**Rules for all of them:**
- **Distance:** a black, ominous, unreachable far backdrop, only ever seen 190-345 m away.
- **Shading:** a silhouette against the aurora sky. The material reads near-black; detail comes from the outline plus thin cyan/magenta accent lines and a few small lit slits, not from texture.
- **Budget:** very low poly, 300-1,500 tris each, one 512 px texture at most. A dark base with the accent lines painted bright (the shader makes bright texels glow).
- **Geometry:** a closed base (it stands in mist; the bottom is never seen). One mesh, no rig.

| # | Model | Replaces / layer | Size in game | Tris | Tripo prompt |
|---|---|---|---|---|---|
| 1 | Robotic megastructure | Layer 0 stepped blocks | 40-60 m wide, 30-60 m tall | 800 | "massive black cyberpunk industrial megastructure, stepped brutalist blocks, pipes and vents on the roof, thin glowing cyan and magenta trim lines, ominous, silhouette, very low poly, game backdrop asset, 800 tris" |
| 2 | Generator stack | Layer 0 cylinder clusters | 25-40 m wide, 35-60 m tall | 900 | "cluster of three tall black cyberpunk power generator towers, cylindrical cooling stacks with ring collars and vent caps, a gantry bridge between them, thin glowing cyan bands, dark ominous silhouette, very low poly, 900 tris" |
| 3 | Monolith tower A (slab) | Layer 1 monoliths | 10-18 m wide, 85-170 m tall | 400 | "tall thin black monolith skyscraper, slanted cut crown, single thin glowing cyan line up the face, antenna mast, ominous cyberpunk, silhouette, very low poly, 400 tris" |
| 4 | Monolith tower B (spire) | Layer 1, mixed in | 12 m wide, 140 m tall | 500 | "black cyberpunk spire tower, stacked setbacks narrowing to a needle, ribbed fins, a few small magenta lit slits, ominous, very low poly, 500 tris" |
| 5 | Robotic gantry arch | Layer 2 arches | 60-90 m span, 120-170 m tall | 900 | "colossal black robotic gantry arch, two mechanical legs and a heavy beam with a sensor head block, braces and pistons, thin magenta accent line, ominous cyberpunk megastructure, silhouette, very low poly, 900 tris" |
| 6 | Colossus block | Layer 2 tallest blocks | 45-75 m wide, 150-260 m tall | 1,000 | "gigantic black cyberpunk arcology tower, brutal monolithic mass with setbacks and side buttresses, tiny lit window slits, cyan trim, ominous dystopian megastructure, very low poly, 1000 tris" |
| 7 | Dormant giant robot | Layer 2, 1-2 copies | 120-180 m tall | 1,500 | "colossal dormant giant robot kneeling, head bowed, black armour plates, one dim magenta eye, cables hanging, ominous cyberpunk titan silhouette, very low poly, 1500 tris, single mesh" |
| 8 | Sky creature (2nd sky life) | 00d SKYLIFE row, drifting | 120-200 m | 1,500 | "giant black biomechanical sky leviathan, manta-ray body with trailing mechanical tentacles, glowing cyan vents along its spine, ominous, very low poly, 1500 tris" |
| 9 | Broadcast / comms mast | Layer 1, a few | 8 m wide, 180 m tall | 300 | "very tall black cyberpunk lattice comms mast, dish clusters, red aircraft warning lights, thin cyan rings, silhouette, very low poly, 300 tris" |

Drop-in: put files in `models/environment/skyline/`. Each one replaces its procedural kind in `src/00c_backdrop.js` (SKL; the `sklBlock` / `sklGen` / `sklMono` / `sklArch` call sites). Instance them per layer, as one draw per model.
