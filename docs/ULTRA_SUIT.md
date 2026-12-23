# CYAN'S ULTRA SUIT

Armour that transforms from her bare body: rigid plates slide out of a round unit on her back, run over her limbs in a wave, lock with a flash on their seams, and fold back in. State: build 2785 (second pass).
Pictures: `images/feedback/ultra_suit_2_strip.jpg` (the transform), `ultra_suit_2_worn.jpg` (in the game). Colin's sheets: `images/reference/characters/cyan_ultra_suit/` (`b_*` = B, the base; the others = A: its shoulder caps, hip shields, lamps; `back_unit.webp` = the unit).

**Find it:** hero CYAN, skin BASE. The shield button in the bottom row (gamepad: quick bar, ARMOUR), or debug menu HERO: ULTRA SUIT / ULTRA SUIT LAMPS (sheet A's round pink lamps) / ULTRA SUIT TUBES 1 or 2 PER SIDE. The last two rebuild the suit and are kept (`jax.usextras`, `jax.ustubes`).

## Colin's rules
- The body is his model exactly as uploaded. No clothing is ever added to her; her own chest and hip covers always stay on. Chest and hip plates are plain solid armour.
- Rigid pieces on her bones, one mesh, one material. Nothing pokes through in run, flip, slide, aim, melee or driving.
- He will swap in his own clothed body: fit by bones and measured sizes, nothing tied to this mesh.
- **Damage (later, no job yet):** the armour comes off in bits. Every plate stays its own piece with its own matrix (`S.M[i]`, written in `usPose`), so shifting, tilting or throwing one off is one more matrix there. Never merge two plates.
- **Tiers (later, no job yet):** thicker tiers on top as power-ups, each hero with their own. A plate row gets a `tier`; a tier 2 plate sits on the same limb with more `pad`.

## Files
| file | what |
|---|---|
| `src/12zzs_ultrasuit.js` | all of it (last entry in PARTS) |
| `tools/ultrasuit_atlas.py` | draws `textures/characters/ultrasuit_cyan.webp` |
| `src/10_update.js` | calls `usTick(dt)` before the hand IK; `usLift()` raises her by the boots' soles |
| `src/12zzl_quickbar.js`, `src/05z_blades.js` | the ARMOUR entry; the skates' seat under the soles |
| `tools/cyanbase/rig.mjs` | makes `models/characters/cyan_base_game.glb` from Colin's `models/cyan_bare.glb` (row `cyanbase` in `src/07_player.js`) |
| `docs/ultra_suit_tools/` | the viewer, the game driver, the overlap test (below) |

## How a plate is made
1. **`usMeasure`** reads her bones in the bind pose and, for each limb, how far her skin reaches from the limb's middle line: 10 steps along x 24 ways round. `usR(limb, t, deg)` gives that radius.
2. **A limb** (`USLIMB`) = [bone it rides on, from, to, which way is 0 deg, bones whose skin counts]. Extra names on the same measure but another bone: `mid` = torso on Spine1, `low` = Spine, `hip` = Hips, `seatL` = the seat on her thigh, `toe` = the foot on the toe bone.
3. **A place** = limb, `t` (0..1 along it, may go past the ends), degrees round it (0 front, 90 her outer side, 180 back), `pad` (cm off the skin).
4. **`shell(limb, degA, degB, t0, t1, o)`** makes a curved plate over that patch. `t0` / `t1` may be functions of `u` (0..1 across), which is how an edge gets its shape. `o`: `cell` (atlas), `pad`, `th` thickness, `bev` rim, `bulge`, `top` / `bot` flare, `nu` / `nv` grid, `box` = its own radius in cm in place of her skin's (breast, hip cover, helmet).
5. **`add(name, group, [leaves, locks], limb, [t, deg], way, kit, {both})`** puts it in the list. `both: false` = one in the middle; else the left is modelled and the right is its mirror.
6. **`clasp`** = an outer plate that travels + two wings hinged on its edges that swing shut round the limb. **`pop` / `lamp`** = a small part that slides out of its plate after that has locked.
7. Boots: `usBoot` (hulls through cross sections, width measured from her foot). Unit: `usUnit`. Tubes: `usTubes`, 12 ribs each on a springy bend.

**Kit (`USKit`):** `plate`, `turned` (turned solids), `quad`, `tri`, `join`. Faces are wound so they look out; a new solid that looks hollow is wound the wrong way.
**Another body:** same bone names + one row in `USFIT`, id = the hero's (`pad` m more room everywhere, `arm` = degrees each hanging arm is held out, `sole` m).

## How it is posed
Every part is one bone of a small skeleton of its own. The renderer asks that skeleton to update after all her pose layers, and `usPose` then reads her final bones and writes the parts, so a plate never lags. The mesh sits on the scene root, not under her model.
A limb plate follows one bone. A body plate follows the mean of the bones that move the skin under it (`S.mix`), still as one stiff piece. `usArms` holds her hanging arms out 11 degrees; it is off for two-handed guns and vehicles.

## The timeline (2.6 s out, 1.6 s back)
`US.sec` runs 0..2.6, faster on the way back; everything is a function of it. A plate flies from `leaves` to `locks`: out of the unit, along its `way` (stops on live bones), the last 18 % drops hard onto its seat. When it locks, its group's seams flash (`US.flash[g]`). Dark ribbed sleeves come first, pink plates land on them.
Order: spine and yoke .4-.6 s, chest .9, belly and belt 1.1, arms 1.0-1.6, hands 1.6-2.0, hips and thighs 1.2-1.6, knees 1.75, shins 1.95, boots 2.2-2.45, helmet 1.4-1.95, lamps and aerials after their plate, end 2.6.
`US.hot` (0..1: transform, dash, boost, fast skating, riding) drives the core's turn and light.

## The plates
Made from the running suit (`table.js`). Group = seams that flash together. Triangles are for one piece.

| plate | group | leaves-locks s | limb | place | pieces | tris |
|---|---|---|---|---|---|---|
| spine 0 | 1 | 0-0.36 | mid | t 0.55, 180 deg | 1 | 56 |
| spine 1 | 1 | 0.07-0.44 | low | t 0.66, 180 deg | 1 | 56 |
| spine 2 | 1 | 0.14-0.52 | low | t 0.77, 180 deg | 1 | 56 |
| yoke | 2 | 0.08-0.58 | torso | t 0.1, 165 deg | 2 | 104 |
| strap | 2 | 0.14-0.74 | torso | t 0.1, 50 deg | 2 | 88 |
| gorget | 2 | 0.3-0.84 | torso | t 0.1, 0 deg | 1 | 88 |
| gem | 2 | 0.84-1.05 | torso | pop on gorget | 1 | 40 |
| neck | 2 | 0.2-0.8 | neck | t 0.5, 180 deg | 1 | 168 |
| breast | 3 | 0.18-0.92 | torso | t 0.33, 32 deg | 2 | 176 |
| flank | 3 | 0.26-0.84 | torso | t 0.42, 118 deg | 2 | 148 |
| belly | 4 | 0.34-1 | mid | t 0.55, 45 deg | 2 | 136 |
| waist | 4 | 0.42-1.08 | low | t 0.72, 45 deg | 2 | 136 |
| back rib | 4 | 0.3-0.82 | mid | t 0.55, 130 deg | 2 | 104 |
| loin | 4 | 0.36-0.94 | low | t 0.72, 130 deg | 2 | 104 |
| rib plate 0 | 4 | 0.5-1.06 | mid | t 0.55, 58 deg | 2 | 68 |
| rib plate 1 | 4 | 0.58-1.14 | low | t 0.69, 58 deg | 2 | 68 |
| sternum | 4 | 0.6-1.12 | mid | t 0.55, 0 deg | 1 | 88 |
| belt | 5 | 0.42-1.1 | hip | t 0.85, 40 deg | 2 | 92 |
| belt back | 5 | 0.36-0.9 | hip | t 0.8, 140 deg | 2 | 92 |
| hip cover | 5 | 0.6-1.22 | seat | t 0.3, 0 deg | 1 | 108 |
| buckle | 5 | 1.22-1.42 | seat | pop on hip cover | 1 | 40 |
| hip skirt | 5 | 0.56-1.2 | seatL | t 0.2, 40 deg | 2 | 128 |
| tail cover | 5 | 0.5-1.05 | seat | t 0.3, 145 deg | 2 | 176 |
| sleeve | 7 | 0.34-0.98 | arm | t 0.4, 90 deg | 2 | 188 |
| shoulder | 6 | 0.24-0.9 | arm | t 0.1, 80 deg | 2 | 168 |
| shoulder lamp | 6 | 0.9-1.12 | arm | pop on shoulder | 2 | 50 |
| arm band | 7 | 0.42-1.12 | arm | t 0.54, 90 deg | 2 | 104 |
| elbow | 7 | 0.5-1.24 | arm | t 0.9, 90 deg | 2 | 104 |
| elbow lamp | 7 | 1.24-1.44 | arm | pop on elbow | 2 | 40 |
| fore sleeve | 8 | 0.5-1.3 | fore | t 0.4, 90 deg | 2 | 188 |
| forearm | 8 | 0.56-1.45 | fore | t 0.4, 90 deg | 2 | 148 |
| forearm front | 8 | 1.15-1.45 | fore | wing on forearm | 2 | 108 |
| forearm back | 8 | 1.15-1.45 | fore | wing on forearm | 2 | 108 |
| elbow fin | 8 | 1.45-1.66 | fore | pop on forearm | 2 | 32 |
| cuff | 8 | 0.74-1.58 | fore | t 0.88, 90 deg | 2 | 80 |
| cuff front | 8 | 1.28-1.58 | fore | wing on cuff | 2 | 80 |
| cuff back | 8 | 1.28-1.58 | fore | wing on cuff | 2 | 80 |
| glove | 9 | 0.86-1.64 | hand | t 0.4, 90 deg | 2 | 120 |
| hand | 9 | 0.95-1.72 | hand | t 0.45, 90 deg | 2 | 88 |
| hand lamp | 9 | 1.72-1.88 | hand | pop on hand | 2 | 40 |
| finger (4 fingers x 2) | 9 | 1.1-1.76, last 1.3-2.01 | Index1 .. Pinky2 | t 0.5, 90 deg | 16 | 56 |
| thigh sleeve | 11 | 0.52-1.34 | thigh | t 0.3, 90 deg | 2 | 272 |
| hip plate | 10 | 0.5-1.2 | thigh | t 0.16, 96 deg | 2 | 176 |
| hip lamp | 10 | 1.2-1.42 | thigh | pop on hip plate | 2 | 50 |
| hip light | 10 | 1.3-1.5 | thigh | pop on hip plate | 2 | 40 |
| thigh | 11 | 0.66-1.6 | thigh | t 0.57, 90 deg | 2 | 176 |
| thigh front | 11 | 1.3-1.6 | thigh | wing on thigh | 2 | 128 |
| thigh back | 11 | 1.3-1.6 | thigh | wing on thigh | 2 | 128 |
| knee sleeve | 12 | 0.8-1.66 | shin | t 0.1, 0 deg | 2 | 136 |
| knee | 12 | 0.95-1.75 | shin | t 0.03, 0 deg | 2 | 128 |
| knee lamp | 12 | 1.75-1.95 | shin | pop on knee | 2 | 40 |
| knee joint | 12 | 1.8-2 | shin | pop on knee | 2 | 40 |
| knee joint in | 12 | 1.8-2 | shin | pop on knee | 2 | 40 |
| shin | 13 | 1-1.95 | shin | t 0.49, 0 deg | 2 | 176 |
| shin front | 13 | 1.65-1.95 | shin | wing on shin | 2 | 128 |
| shin back | 13 | 1.65-1.95 | shin | wing on shin | 2 | 128 |
| calf fin | 13 | 1.3-2.1 | shin | t 0.3, 180 deg | 2 | 72 |
| ankle sleeve | 14 | 1.1-2.02 | shin | t 0.85, 0 deg | 2 | 168 |
| ankle | 14 | 1.22-2.12 | shin | t 0.85, 0 deg | 2 | 92 |
| ankle front | 14 | 1.82-2.12 | shin | wing on ankle | 2 | 92 |
| ankle back | 14 | 1.82-2.12 | shin | wing on ankle | 2 | 92 |
| ankle light | 14 | 2.12-2.3 | shin | pop on ankle | 2 | 40 |
| boot | 14 | 1.36-2.2 | foot | t 0.3, 0 deg | 2 | 44 |
| boot heel | 14 | 1.5-2.36 | foot | t 0, 0 deg | 2 | 32 |
| boot sole | 14 | 1.44-2.28 | foot | t 0.4, 0 deg | 2 | 30 |
| toe | 14 | 1.56-2.44 | toe | t 0.5, 0 deg | 2 | 44 |
| toe sole | 14 | 1.5-2.4 | toe | t 0.5, 0 deg | 2 | 30 |
| ear | 15 | 0.62-1.42 | head | t 0, 0 deg | 2 | 120 |
| aerial | 15 | 1.95-2.25 | head | pop on ear | 2 | 66 |
| head band | 15 | 0.7-1.55 | head | t 0.25, -90 deg | 2 | 136 |
| crown | 15 | 0.86-1.72 | head | t 0.25, -120 deg | 2 | 148 |
| nape | 15 | 0.96-1.86 | head | t 0.25, -150 deg | 2 | 148 |
| crest | 15 | 1.04-1.94 | head | t 0.5, -132 deg | 1 | 104 |
| head lamp | 15 | 1.94-2.14 | head | pop on crest | 1 | 40 |

Always on her: the unit (housing, turning core, 6 vertebrae, 4 claws) and the tubes.

## The atlas
1024 px, cells listed in `USA` in 512ths (the script uses the same numbers). `pink` = insets and a cut line, `plain` = solid with one break, `dark` = segments, `lit` = pink round a light strip, `strip` = dark with a long light, `under` = the ribbed sleeves, `rib` = tubes, `lens` = the core, `lampP` / `lampT` = pink / teal lamps, `cPink cDeep cDark cBlack cGlow cWhite cInk` = flat colours. What is bright teal glows by itself (`glowPatch`); pink barely does (`kM` .06: more washes the plates out).

## Cost (build 2785, headless)
| | triangles | draws |
|---|---|---|
| folded (unit + tubes) | 2,192 | 1, +1 shadow |
| armour on | 16,904 (151 plates) | 1, +1 shadow |
| two tubes a side, lamps off | 18,038 | 1, +1 shadow |

Build about 160 ms, once, in software rendering. LOW uses a coarser grid (`US.lo`). Its count was about 10k for the first pass and has NOT been measured since; the target is 10k.

## Tools (`docs/ultra_suit_tools/`)
Pictures go to `SUIT_OUT` (default `/tmp/suit`). One browser at a time.
- **Viewer, seconds:** `node docs/ultra_suit_tools/viewer.mjs docs/ultra_suit_tools/views.js && python3 docs/ultra_suit_tools/sheet.py` gives `us/A.png` (all round), `T.png` (8 steps, front and back), `C.png` (close-ups). It runs the real part file on her real body, without the game's light. `table.js` in place of `views.js` prints the plate table.
- **Game, 2-5 min to load:** `npm i --prefix /tmp/suit/rap @dimforge/rapier3d-compat` once, then `node docs/ultra_suit_tools/game.mjs 7961 '{"jax.char":"cyanbase"}' &`. POST JavaScript to `localhost:7961`, or call `/shot/su/x.png`, `/log`, `/reload`, `/quit`. `bash docs/ultra_suit_tools/game_shots.sh` = the 8 steps, the poses and the overlap test; about 20 min, so run it in the background.
- `JAX.ultraSuit.hold = 1.25` holds one moment, `null` lets go.

## The overlap test, and why it over-counts
`overlap.js` plays all 60 clips, 6 moments each, and calls `usPoke`. `belt: 4 clips; x 2.1` = her skin is 2.1 cm outside that plate. `arm in breast ... -13.7` = a point of an arm plate is 13.7 cm inside the breast plate.
- Skin through a plate is reliable: worst 4 cm (hip cover, melee_05), the rest under 3.
- **Arm in body over-counts.** It leaves out only the shoulder cap, so the skin-tight sleeve counts, and that sits in the armpit where any arm overlaps the chest. It also treats a plate as solid all the way to the spine, so depth is not what the eye sees. It gives 67 clip/side cases, worst -13.7 (chop). That can't be compared with the first pass (71, -12.9), which had no sleeve. No clash shows in the idle, run, aim and sword pictures; that is not proof for the other clips.
- To make it useful: skip `sleeve` and `fore sleeve`, and count only points less than about 4 cm deep and in front of the plate's own edge.
- **Real:** forearms go into waist and hip skirt in sword swings (katana_jump_attack -11.9, katana_slash_1 -11).

## What failed
- A painted bodysuit and clothes on her: Colin threw them out.
- Torso plates on one bone: poke when she bends. Hence `S.mix`.
- One wide front hip cover: the thighs came through. Now a centre plate + one skirt on each thigh. Seat skin is moved by the thigh bones, hence the `seat` limb.
- Closed arm bands: thick metal between arm and chest. Sleeve and band are open on the inside now.
- A bright flash at the end hid the boots; only the seams light now (`.35`, teal, on the rim).
- A helmet that follows her hair's outline looks lumpy: it keeps a round line (`hair`), and loose ends come out under it.
- Nearly all flat pink in big smooth plates: the first pass's main fault, better but not solved.

## Open
1. **The look pass (Colin's bar: the SUPER CANNON, `src/12qa_cannon.js`, `docs/WEAPONS.md` 3f + 3g).** Not started, nothing half-done in the code. Bone-white and dark violet metal with chipped pink, layered plates with mechanism in the gaps, hoses, pistons, vents, big / medium / small shapes, a strong silhouette. Pink stays hers. Idle life: small vents, the core breathing, seams brighter on boost.
   Ideas, untested: build the atlas from the cannon's painted tiles (`textures/super_cannon.webp`) + our lamps and core; give `plate` corner points in place of an even grid, so outlines get sharp notches; lay a smaller second plate on each big one in the same kit (same piece, no extra bone); pistons behind the knees as two parts that aim at each other, posed like the tube ribs.
2. Boots: plain blocks, the furthest from the sheets.
3. Skin still shows behind the knees, at the inner elbow and upper arm, the collarbones, and a strip at the top of the inner thigh.
4. Forearms in sword swings (above).
5. A far version, more sound, timing after Colin's notes.
6. **Never checked:** a real phone, LOW, night, the slide, skates under the boots, the core speeding up in play. Seated in the hero car was seen with the first pass only.
