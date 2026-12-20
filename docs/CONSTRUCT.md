# THE CONSTRUCT: plan

**What it is (Colin, Dec 11).** The Construct is NOT a place in the city and not a side sandbox. It is the CENTRAL HUB of the whole game: the
simulator that BUILDS every level. It's where you always start and how you get anywhere. It replaces mode menus and most loading screens:
title -> pick hero -> START -> you arrive in The Construct -> you WALK to what you want (an arch to the story, an arch to the ball arena, the
GARAGE to customize your hero, and so on). Going through an arch builds that world in real time. Slice 1 builds the hall; the title -> Construct
spawn is reserved for later (the sandbox entry stands in for it now).

Colin's brief: the neutral zone / home base. You pick your hero, then arrive here: no combat, explore, relax. A white-box boot zone
crossed with a machine architect's room: sanitized, polished, white, clean enough to feel angelic and a little dystopian. It is the
deliberate opposite of the game's dark rainy neon city. Portal arches around the hall lead to each mode.
References: `images/reference/construct/hall_overview.webp` (the space), `portal_arch.webp` (one arch), `hub_tower.webp` (tower + ring).

Slice 1 is **the hall only**: floor, hub tower + ring + beam, the arches as empty glowing frames, floating cubes, lighting, her spawn.
Not in this slice: hologram glimpses, the cube-build transition, destinations, shop, NPCs, lobby.

## Where it lives
For now the sandbox `?sb=construct` + a **DEV PLACES: THE CONSTRUCT** button (later the START button lands here), built in `src/05za_construct.js` (one new part, own lane). It is its own
"dimension": with the sandbox on, **no city chunks generate** (the chunk-skip hook the arena uses, here for every chunk), the night sky,
backdrop and weather are hidden, and a pale white fog + white clear colour stand in for them. Draws are then the hall plus her.
Centre `CON.c = (0, 0, 0)`. Debug: `JAX.construct` (CON, stat()).

## Layout (top view, metres; her = 1.75 m tall)
| piece | size | notes |
|---|---|---|
| Hall floor | round, **R 36 m** (72 m across) | polished white tiles 2 x 2 m, thin grey grout. Neon INLAY RINGS at r 9 (cyan), 14 (pink), 22 (cyan, broken into arcs at the arch axes) + short spokes toward each arch |
| Outer wall | r 36 to 39, **24 m tall** | white bevelled blocks in tiers (shown in the ref as curved white bands). Two walkable GALLERY LEDGES (r 34 to 36) at **8 m** and **16 m**, cyan strip under each lip. Above 24 m: white haze, no ceiling |
| Two HALVES | split by the hub along her arrival axis | she arrives on the axis between the halves (south, r 22), facing the hub. **STORY half = her left (-x)**, **MODES half = her right (+x)** (its own feel: amber inlay arcs + warm wall slots). Arches on r 30, spread over 40-150 deg from the axis in each half |
| Arch plinth + stairs | plinth 10 w x 5 d x **1.2 m**, 6 steps 0.2 rise x 0.4 tread, cyan riser strips | flanking stepped buttresses (ref: portal_arch) |
| Arch | outer 8.5 w x **10 m** tall, opening **4.2 w x 6.8 m** (about 3.9x her height) | segmented white voussoirs, cyan neon trim inside the jamb, keystone block with the inverted-triangle sigil. Per-mode trim colour (cyan / amber / magenta / violet / ice blue / gold), same as the ref. Opening = a flat dark-glass panel for now (the hologram goes here later) |
| Hub tower | stepped ziggurat, base **16 x 16 m**, 5 tiers of **2.0 m** (top 10 m), core column to 13 m | purple stone blocks, tan corner slabs, pink + cyan neon slots, the triangle sigil on the front faces (ref: hub_tower). Cyan glowing stair strip up the front |
| Ring | floats at **y 18 m**, radius 12 m (centre line), cross-section 2.4 w x 1.6 h, 12 segments | purple with tan armour blocks every 30 deg, a pink neon band inner + outer, a sigil block at 4 points. Turns slowly (one turn ~90 s), carries her if she lands on it (GF.mover, like the rubik layers) |
| Beam | cyan column, r 1.2 m, tower top (13 m) up through the ring to ~30 m | one additive cylinder + 2 helix ribbon strips spiralling (ref). No glow ball / disc anywhere |
| Floating cubes | ~140, edge 0.6 to 2.5 m | white with a cyan or pink edge strip. Three bands: decorative high cubes (y 20 to 34, slow bob + spin), a mid band near the wall (y 6 to 18), and **hop cubes** placed as routes (below) |
| Floor blocks | ~14 low white block clusters (benches / planters), 0.8 to 1.6 m | the ref's foreground cubes with triangle sigils; they double as first steps |

## The bays (data rows: `CON_BAYS` in 05za; a new arch = one row)
| half | id | name | trim |
|---|---|---|---|
| STORY (her LEFT, -x; one arch per region, in order; plan 4-8, 4 built) | story1 | LEVEL 1 · THE CITY | cyan |
| | story2 | LEVEL 2 | sky blue |
| | story3 | LEVEL 3 | periwinkle |
| | story4 | LEVEL 4 | violet |
| MODES (her RIGHT, +x; more later) | arena | BALL ARENA | amber |
| | garage | GARAGE (customize) | magenta |
| | robugs | ROBUGS | gold |
| | training | TRAINING | ice blue |

Over 5 in a half the spread widens to 28-160 deg; past ~6 a half the plinths crowd at 72 m: use HALL SIZE 90.

## Movement + verticality (her move table)
Run 6.8 m/s; jump **2.4 m**, double jump **+2.4 m (4.8 m)**; dodge roll; wall-run; jetpack 5 s fuel, 8.5 m/s climb cap, ~30 m of lift
on a full tank (no fuel pickups needed here: the tank refills on the ground in the Construct).
- Every rise meant to be walked is **<= 2.0 m** (one jump with margin): tower tiers, plinths, floor blocks.
- Hop routes (two: behind her spawn, and behind the hub): floor block (1.2) -> hop cubes 3.5 to 4 m apart rising <= 2 m each -> the **8 m gallery**; the gallery -> cubes -> the **16 m gallery**.
  Arch tops (10 m) are reachable from the 8 m gallery.
- Tower top (10 to 13 m) -> jetpack (+8 m) -> the **ring** (18 m). From the ring, the high cubes. Nothing is required: it's a playground.
- Outer wall is wall-runnable. Falls never hurt here (no combat, no fall damage).

## Palette
- Hall: pearl white `#f4f3f7`, pale grey `#d9d8e0` (grout, bevel shade), cool lavender shadow `#c9c3d8`.
- Neon: soft cyan `#3fe8ff`, magenta `#ff3fd2`. Per-arch trims: cyan, amber `#ffb84a`, magenta, violet `#9b6bff`, ice `#9fd8ff`, gold `#ffd25a`.
- Hub: the game's purple `#5a2f63` / `#7a3f7f`, tan `#d9a36a`, pink neon `#ff4fb8`, cyan accents.

## Lighting (bright, soft, high-key; no night look)
- A hemisphere light (white sky, pale lavender ground) + one soft directional for her shadow only. Block creases get **baked vertex AO**
  (darker in corners + under lips) so the white reads as shapes, not a flat sheet.
- Exposure a touch up, white fog from ~60 m. **Bloom threshold kept above the white** so only the neon blooms (white must not blow out).
- Neon = emissive in the block material (no extra lights). At most one or two real point lights (cyan at the beam base).

## Budget (iPhone first)
| | target |
|---|---|
| Draw calls, main view | **< 80** (expected ~30 to 40 for the hall + her) |
| Triangles, main view | **< 150k** (hall ~60k: tower 8k, ring 6k, arches 6 x 4k, wall 15k, cubes 7k) |
| Programs | **4 to 5**: one block material (vertex colour + emissive) shared by hall, arches, tower, ring; the floor; the beam (additive); her own |
- **Merged geometry** (as built): the whole static hall (wall, arches, tower, blocks, hop cubes AND their neon, one shared material with a per-vertex glow) is ONE draw; the ring one more (same material); the portal panels one. Measured, build 1604: hall 6 draws / 81k tris; the whole frame with her + HUD 37 calls / 122k tris.
- **Cubes**: one InstancedMesh (bob / spin by matrix update, ~140 instances).
- **Floor reflection, one cheap technique**: a low-roughness floor with a small static env map of the white room (PMREM, built once) for the sheen, plus a **painted emissive reflection map** (the chamber's trick, 08e `chbFloorGlow`): the hub's purple + pink, the beam's cyan streak, each arch's coloured streak toward the centre, the inlay rings, painted once into a 1024 texture. Zero extra passes. A **MIRROR** option (her + the hub flipped under a 70 % opaque floor, ~+8 to 15 draws) behind a perf switch, default OFF on phones.
- Built once on the sandbox's first frame, every material compiled then (`renderer.compile`), nothing allocated per frame.
- Perf panel: CONSTRUCT row with switches for FLOOR REFLECT (painted / mirror / off), CUBES (count), RING SPIN, BEAM, FOG, AO, EXPOSURE.

## DONE WHEN (slice 1)
- [ ] `?sb=construct` and DEV PLACES: THE CONSTRUCT load the hall with no city, sky or weather behind it; she spawns at the south bay, facing the hub.
- [ ] Hub tower, turning ring and cyan beam (with helix) read like `hub_tower.webp`; the ring carries her.
- [ ] The arches (4 STORY + 4 MODES, from data rows) on plinths with stairs, empty glowing frames in their colours, like `portal_arch.webp`.
- [ ] Floating cubes in three bands, bobbing; hop routes to both galleries and the arch tops are climbable with jump / double jump.
- [ ] The tower can be climbed tier by tier; the ring can be reached by jetpack from the top.
- [ ] Polished white floor with the inlay rings and a believable painted reflection.
- [ ] High-key and soft: white reads as white (not grey, not blown out), only the neon blooms.
- [ ] Side-by-side frame vs `hall_overview.webp` at the same angle (her back to camera, hub centred, 2 arches each side) + a top view + a high view from the ring.
- [ ] Numbers in the main view on the perf readout: draws < 80, tris < 150k, programs counted, no new program compiles while playing.
- [ ] Every tuning switch is in the perf debug panel. `bash tools/check.sh` passes.

## Decisions (Dec 11)
1. Its own space (white void), the central hub: no city option.
2. The ring is walkable and carries her (switch RING: RIDE / DECOR).
3. 72 m to start; switch HALL SIZE 72 / 90.
4. Halves, not 6 equal bays (table above).

## Pass 2 (build 1605): toward hall_overview
- Neon: uGK 3.2 -> 4.6; a wall slot on every segment (warm on the MODES half); more inlays (r 5, double r 14, 8 spokes r 9-14, a ring at the wall foot).
- Beam: ALPHA-blended (additive light over a white room reads white): cyan body, near-white core, cyan helix.
- PAINTED floor: the pool map now TINTS the floor (the hue of what stands above) + a lighter glow; the hub's streak toward her arrival, the beam's
  cyan streak, each arch's colour pooled in front of it, the ring's pink band.
- Portals: a shimmering membrane in each arch (slow interference + small cubes rising, a bright rim): STORY cyan, MODES amber.
- MIRROR: the hub + arches + ring + beam + portals + cubes + HER (her meshes drawn again under the flipped group, sharing her skeleton); the wall is
  not mirrored. Measured: 56 calls / 199k tris for the frame vs 40 / 132k in PAINTED (her reflection alone +7 draws / +28k tris) -> over the 150k
  budget, so PAINTED stays the default; MIRROR is a perf switch (CONSTRUCT FLOOR) for strong phones.
- WALL RUN on the round wall: the game's own wall run (07b). The wall answers the wall-run probes as the nearest axis face (07 overlaps hook, short
  boxes only); her moves keep the radial clamp; a hit at the clamp calls wrHit. Probe: run + jump at the south wall = run up tier 0, chain into
  tier 1, land on the 16 m gallery.

## Layout 2 (Colin, Dec 11): ONE GATE + PADS (replaces the bay arches)
- **The gate** (north, r 27, facing her arrival): a giant portal ring (inner r 6.4, outer 8.4, centre 7.3 m; its lowest arc sunk in a 1.2 m plinth so the
  threshold is walkable) in the hub's purple + tan, 9 chevrons, an inner DIAL ring, a MEMBRANE. Stairs + two tan feet. Its ring sides are colliders, its top walkable.
- **The pads** (before the centerpiece, r 12.8: STORY on her left, BALL ARENA on her right; rows in `CON_DEST`): a socket ring + a weighted PLATE + a tiny
  holo miniature of the place floating on a light cone ("a preview of the preview"). **Step on** = the plate sinks + latches (click, its light up), the other pops up.
- **Armed**: the centerpiece's dais shows that place's **hologram miniature** (scans up out of the dais, turns; the beam steps back); the gate's dial turns
  and locks (1.4 s), its chevrons light, the membrane opens in that colour. **Pre-warm starts on the step**: STORY compiles the city's resident pieces
  (hub slice, statics, streets: look + GI patches + programs) a few objects a frame (headless: 28-38 ms of work spread over ~0.5 s); BALL ARENA builds the
  stadium now (arnBuild: geometry + colliders + its programs, 47-49 ms, kept hidden until arrival).
- **Through the open membrane**: the dissolve (the Construct drops out in cells from the gate) -> she arrives (`conArrive`: the story's SLICE.spawn, or the
  stadium with ARN.on) -> the build-up (chunks let in from her outward, each materialising; the white front recedes; the sky + backdrops held back until
  the front is far) -> play. No page load. One destination previews / loads at a time.
- **The centerpiece** is lower: 3 tiers (top 6 m) + a round holo DAIS at 6.5 m, the beam rises from it (seen from her eye height); the ring at 16 m.
- Known: arriving at the arena in place, the skates (attached at page load on ?sb=arena) and the ball-cam button are not there.

## Parked: the central elevator (Colin, after 1775)
Not built. His idea for the hub's entry lift: the CENTREPIECE is one giant elevator -- she stands on it and it takes her up (not every pad: the per-pad
rise of 1755 misread him and is off; the pads only select the destination, the Stargate gate is the way in). To revisit after the gate + skydive-through-the-
portal work: one big platform at the hall's centre, its own rise + the hall falling away, then the chosen destination.

## Parked: the BLAST DOOR (Colin, Dec 12)
Not built. A 20-ft blast door somewhere in the hub whose wheel handle she spins by HOLDING the right stick (it opens, and closes the same way). Note for later:
a hold-to-turn interaction on the right stick (angle accumulated, a ratchet click per notch, the door's bolts retracting in sequence, then the slab swinging).

## Character murals (Colin, Dec 12; replaces the 1791 plaques)
- MURAL (default): 19 banners, 4.5 m wide x 8 m tall, bottom 1.8 m up, hung at R-2.5 in front of the gallery ledge, facing the centre. Two arcs (11 + 8) leave the gate arc and both hop routes clear. One 2048 atlas (288x512 tiles), 2 instanced draws (pictures + frames).
- Z-fight fix: the 1791 frame box's front face sat ~1 cm behind the picture; now the frame's front face is 4 cm behind the picture and the picture hangs 2.5 m off the wall. Masked frame-diff (10 frames, slow camera, plaque pixels only, debris/overlay excluded): 1791 near 93 / across 60 toggles, now 9 (debris cube edge) / 0.
- Switch: CONSTRUCT HUB PLAQUES MURAL / SMALL (1791 size, with the fix) / OFF (key jax.hubPlaques2).

## Pad feel + latch (Colin, Dec 12; build after 1796)
- HEAVY (default): an 11 cm spring sink with overshoot. The MECH press sound starts at the sink, timed so its latch clunk lands when the plate hits its stop (spring .98 at 0.15 s, so the press starts 0.04 s after she steps on). At the lock: a small downward camera kick (7 cm, eased back by the rig), a lighter shake (0.08), seam dust, and the 8 rim lights step on in pairs from the gate side, each flashing as it lights (one mesh for all 3 pads: 1 draw, 1 program).
- LATCH: once a pad arms, its hologram stays up, the rim stays lit and the gate stays armed after she steps off, until she locks a different pad. Shuffle tolerance: on within 1.2 m, off only past 1.5 m (or off the floor) for 0.22 s.
- Switch: CONSTRUCT PAD FEEL HEAVY / OLD (reloads).

## Gate look: HOLE (Colin, Dec 12)
- HOLE (default): the gate is a real hole. A second camera at the player camera's exact pose relative to the gate renders a small preview world of the armed destination (sky dome, ground grid beyond the doorway, one instanced box set laid out per destination: Hazard City street + blocks + hazard bands + crane / the ball arena bowl + voxel ball / the hanging cube) into one 384-px-tall target. The disc samples it at its own screen position, so it lines up and shifts in true parallax. Edge: a lens warp toward the boundary, a darkened cut edge and a thin flowing rim in the destination colour (no glow disc).
- It only renders from the disc's own onBeforeRender: gate open, disc drawn, camera on the hall side. The disc is front-side only, so from behind or the side it's just the ring.
- Cost: +3 draws into the target while it's open and on screen (0 otherwise), about +5 programs (pre-compiled at build), ~0.1 ms CPU per frame. The target is allocated once and only resized if the aspect changes.
- Switch: CONSTRUCT GATE LOOK HOLE / OLD (reloads).

## Arrival: GATE DROP SHORT (Colin, Dec 12)
- SHORT (default, new key jax.conDrop2): through the membrane she's LIFTED. She rises 1.6 m, drifts 1.5 m on through the ring, bobs, and leans in her air pose; no walking, no input, for the whole dissolve. In the place (Hazard City / ball arena) she appears 6.5 m over the arrival spot (moved to a clear spot if blocked), with the camera arriving up there with her. She hangs 1.4 s, sinking a touch, while the build-up starts, then drops and lands in the hero crouch (her drop height is raised past the 8 m threshold and her landing speed capped at -14 m/s so a short drop still reads as the superhero landing).
- HIGH = the 72 m skydive out of a portal over Hazard City. GROUND = the old walk-in arrival.
- The CUBE ARENA loads its own page, so it keeps its own arrival.

## Gate look: VOXEL + hologram detail (Colin on 1811)
- GATE LOOK VOXEL (default; VOXEL / HOLE / OLD, key jax.gateLook2): the same render-to-texture hole, but the place through it is a voxel simulation of itself:
  - every block is a glowing voxel shell: lit cell edges, dim dithered faces, a scan band sweeping up, rare cells dropping out;
  - an endless voxel floor recedes into fog, with a pulse running out across it;
  - far blocks fall into place on a loop, as if assembling;
  - the sky is dark with dim falling streams of light;
  - 26 floating voxel cubes hang just behind the doorway, so the view shifts strongly from the side;
  - the lens bends harder the more side-on she looks through it.
  Still 3 draws into the 384-px target.
- HOLO DETAIL ON (default; key jax.holoDetail): each centre hologram is a miniature of its place.
  - HAZARD CITY: the avenue (dashed line, tiny cars), cross streets, about 20 block buildings with setbacks, lit window rows, hazard bands and roof units, plus the tower crane.
  - BALL ARENA: the long rounded bowl with its wall curving up in tiers, blue half and orange half; the pitch markings and boost pads; goals built of yellow/black hazard cubes; the ball; stands and pylons.
  - CUBE ARENA: the cube planet with platforms standing off every face, and small cubes in orbit.
  - The hologram shader adds fine scan-lines, a glitch band and a dither.

## Pad feel: KORAJIN (Colin, Dec 12)
- PAD FEEL KORAJIN (default; KORAJIN / HEAVY / OLD, key jax.conPadFeel2) uses KORAJIN's plate values (relayed from korajin IKIND.plate / ikJolt):
  - detect: on the slab's square + 0.05;
  - sink: 5.5 cm, eased 1 - exp(-18 dt);
  - press: a damped spring jolt on the slab (7 Hz, damping 0.3, 240 Hz steps, kick 0.8; drops |p| x 4 mm, tilts p x 1.5 deg on X and 0.6 of that on Z, random sign), a low clang (0.4, rate 0.45) + thud (0.55, rate 0.5), an 18 ms haptic, a dust puff, and a nested-diamond inlay on the slab snapping from dull to its glow colour;
  - release: jolt 0.5, a softer thud (0.3, rate 0.8), inlay dull (still faintly lit while the pad stays armed);
  - no camera shake or kick.
- The latch, the shuffle grace and the rim lights (all on at once here) stay.

## Hub palette REF on the gate + holograms; hologram/portal draw order (Dec 12)
- Palette (images/reference/construct/hub_palette_ref.webp): the VOXEL gate world is dark plum with pink-led voxel glow, cyan scan bands and floor pulse, and orange only as small accents; the rim is pink with a hint of the place's colour. The DETAIL holograms are remapped into the family (conHoloPal: purple/red to pink, green/blue to cyan, orange kept small, greys to warm metal / pale pink, darks to plum) and get cyan scan-lines. The arena miniature has no boost pads (they're off in the arena).
- Draw order fix: the gate disc was transparent, renderOrder 5 and didn't write depth, so it always drew after the centre hologram and over it from any angle. Now the disc writes depth, and each frame the hologram (plus its cone and the boot beams) is ordered against the gate by real distance from the camera: nearer, it draws after the disc (6); farther, before it (4), and the disc's depth hides it.

## One palette per place (Colin: "a Rubik's-cube palette ... literally the palette of the place you're going to")
- CONDP: each place's palette, sampled by k-means from a real frame of it.
  - HAZARD CITY: base #241e41, mid #533f69, light #aa94a9, accent amber #f8bf75.
  - BALL ARENA: base #3e3459, mid #6d5f8c, light #c2b4ce, accent pink #fd73d4, plus a thin yellow hazard band.
  - CUBE: base #201138, mid #692a81, light #90588b, accent gold #debd69.
- VOXEL gate world: every block is one of the three tones (68% base, 26% mid, 6% light). Faces are dim and near-monochrome, edges glow in the accent, the floor grid is in the accent, and the sky is the base with a mid/accent horizon. The hub frame stays: pink rim, cyan scan band and floor pulse.
- DETAIL holograms are remapped into the same palette (conHoloPalD): saturated details become the accent, hazard tones the small hazard tone, the rest mostly mid with some light. The accent shows as a grazing-angle rim, the scan-lines are cyan. The arena bowl and stands are built neutral, with only the top rim lit.
- Evidence: tools/evidence/construct_dest_palettes_vs_real_phone.jpg (each row: the real place | its hologram | the gate view). Draw-order before/after: tools/evidence/construct_holo_portal_order_before_after.jpg.

## Merge the title set into the hub, STEP 1 (Colin, Dec 13): HUB TITLE SET ON (default) / OFF
- The title's own set, the ASSEMBLY CHAMBER (08e `chbBuild`, the title/select lane's kit), stands at the hub centre on a round LIFT (a steel ring in the floor, a hazard band, lamps, 4 piston heads), facing the gate. Its deck top is at 0.62 m. The title camera's spot is between the set and the gate, so later she walks off the set toward the portal.
- How it's reused without editing 08e: the hub calls `chbBuild()` in one go (a big budget) and then OWNS the root. `CHB.g` / `CHB.ready` / `CHB.layers` are handed back empty, because 08e frees `CHB.g` every 1.5 s whenever the title isn't up. The 3-D name card layer is hidden, and the hologram cards get their portrait offsets once. The shader time `CHB.U.uT` is ticked by the hub. Its fake neon lights update from its own pre-draw hook. Build: about 120-210 ms at hub load.
- Not in the hub (they live only while the title is up, owned by other lanes): the robot arms + floor iris (05r), the hero, the floating robot, the logo, the name card. The deck disc shows instead of the iris.
- Title-camera framing MATCHES. The ring and floor anchors project to the same pixels on the title and in the hub, given the right camera: 6.32 m back, 0.97 m above the deck (her floor is 0.12 above the deck anchor), fov 34, a 9 px lens shift. An earlier "tighter" reading came from a camera 0.12 m low and the hub's 59 px lens shift. Debug: `JAX.construct.cam(-0.43, 1.59, -6.32, 0.21, 1.94, 3.66, 34, 9)` (the 8th value is the lens shift in px), `JAX.construct.anc()` (the anchors on screen). The evidence frame shows the matched view.
- DRESSING: the chamber's back wall is one-sided and its sides a flat black slab. Added a scaffold facade on the pads' side (poles, rails, plank walkways with hazard kick-boards, cross braces, corrugated sheets in about 38% of bays, hanging cables, string lights, work lamps), crates at its two ends, a scaffold tower down each side, and comic graffiti posters (one 1024x512 painted atlas, 1 draw, title pink/cyan/yellow). Scaffold, lift and crates are in the hall merge (hub palette). Colliders on the facade, towers and crates.
- The destination hologram moved to a HOLO STAND front-left of the pads (x -9.5, z +20.5), at 0.42 of its old size. The centre beam is hidden.
- Cost (iPhone 13 emu, same views ON vs OFF): set on screen +15..+17 calls, about +70k tris, about +66 programs (the chamber's own materials, compiled at load); set off screen +7 calls, about +20k tris. The chamber meshes ship unculled; the hub turns on per-mesh frustum culling (+0.6 m for the cable sway).

## conSkyDive (for the title worker's QUICK PLAY TRAPDOOR)
- `conSkyDive({ alt = 38, x, z })` starts the steered skydive on the NORMAL game (hub not loaded, CON.on false, hall never built). She is placed `alt` m above the floor at x, z (default: where she is), belly-down, steered by the stick, with the wind sound, the near-ground flip and the hero landing. No pad, ring or build-up. Returns true if it started (false if the hub is on or a dive is already running).
- The tick runs from conTick (which, with CON off, does only this). The camera and the pose are applied at render by a hook CHAINED onto `scene.onBeforeRender` (whatever was there still runs). Debug: `JAX.construct.skydive({alt})`, `JAX.construct.dive()` for the log.

## The LIFT sinks the set (Colin on 1840: "the centerpiece doesn't fold away, so I can't see the hologram")
- Her weight on any pad: the set (chamber + dressing + posters, all in CONTS.mov) SINKS 12.2 m into the floor over 1.2 s (eased in-out). A rumble and clunk as it sets off, 4 hazard lamps spinning round the well while it moves, a slam and a small shake at the stop. Its colliders sink with it. Then the destination hologram rises at the centre at its OLD size.
- Off the pad: the hologram goes down first, then the set rises back. The gate stays armed (the latch). With the set on, the hologram shows only while she's on a pad (or the gate transition runs).
- The holo stand is dropped: the centre is the hologram's home again.
- Frames: tools/evidence/construct_hub_lift_sink_phone.jpg (stepping on | set sunk + hologram up, the gate visible | stepped off, set back).

## STEP 2: the seamless JACK IN (Colin: "you literally walk off that stage and you're in the hub") -- HUB ENTRY: STAGE (default) / OLD
- From the title (or a fresh open; not a hub return from a zone page or another sandbox: `document.referrer` has no `sb=` / `zone=`), once the loader is gone: the camera sits at the TITLE pose (the matched one: 6.32 m in front of her, 0.97 m over the deck, fov 34, 9 px lens shift). She stands on the set's deck in her idle, facing it: the title screen come alive.
- After a 1.0 s beat the camera SWINGS round her (1.5 s, eased in-out, an orbit round her side, never through her), with fov and lens shift easing to the game's. It lands on the game's own follow camera behind her, facing the gate, and control is hers.
- She walks off the deck (solid, 0.62 m) and down two steps (0.42 / 0.21 m) on the gate side toward the portal. Deck and steps ride the lift.
- The camera is overridden at render (conInCam in conLight) and the game's own camera is put back after every render (scene.onAfterRender, chained), so the follow rig never sees the override. The title page itself is untouched.
- Debug: `JAX.construct.intro(1)` replays it; `JAX.construct.intro()` gives the phase.
- Frames: tools/evidence/construct_hub_stage_entry_phone.jpg (title pose in the hub | mid swing | behind her | walking off toward the gate).

## MURAL RES: HIGH (default) / NORMAL (Colin: "one higher level of resolution so you can see them better")
- HIGH: each of the 19 murals has its own 576x1024 texture (from the 720x1279 card art, twice the 288x512 atlas tile), mipmapped (LinearMipmapLinear), anisotropy 4. 19 planes, one program, culled per plane.
- Uploads are PACED: one texture per slice of at least 50 ms (renderer.initTexture in its own slice), the resize canvas released right after. Measured headless: all 19 up within 1.5 s of load.
- GPU estimate: HIGH ~60 MB (19 x 576 x 1024 x 4 B x 1.33 for mips) vs NORMAL ~22 MB (one 2048 atlas + mips), so +38 MB.
- `CONPLQ.mesh` (the instanced picture mesh) stays, with its per-mural matrices for the picture lamps; it's hidden in HIGH. Frames unchanged.
- Debug: `JAX.construct.mural()`. Evidence: tools/evidence/construct_mural_res_normal_vs_high.jpg (NORMAL | HIGH, then close crops).

## PAD LOCK + the CHARACTER pad (Colin on 1849: "stepping on a destination pad should LOCK that destination")
- PAD LOCK ON (default): a destination pad LOCKS the set down and the hologram to that place. It stays after she steps off; another destination pad switches the hologram (the set stays down).
- The new CHARACTER pad (pink, a mannequin + wrench icon, phi -0.62, left of HAZARD CITY; only with the hub title set): it brings the set back up, lowers the hologram and disarms the gate. The facade's crates moved out past it (|x| 12-13.3 m).
- OFF = 1849 (the set rises as soon as she steps off). Rim lights now take 4 pads.
- Evidence: tools/evidence/construct_pad_lock_character_phone.jpg (stepped off: still locked, hologram + open gate | the CHARACTER pad).

## SET FOLD: INTRICATE (default) / SIMPLE (Colin: "the set going away should feel mechanical and well made")
- INTRICATE, 2.8 s each way. The dressing is split into parts (frame / 3 walkway runs / cables / crates / steps; the hall material, no new programs), each on its own timeline window with its own sound:
  - SINK: posters ROLL UP (vertex roll) + the beam / holo cards off (latch + ratchet) -> cables REEL IN (servo whine) -> walkways FOLD flat against the scaffold (hydraulic hiss + hinge clicks) -> the chamber retracts (shrinks to 12% + sinks into the well; big servo + rumble) while the poles TELESCOPE down (ratchets) -> crates + steps drop (clunk) -> the IRIS HATCH closes over the well -> seal THUNK + small shake.
  - RISE, its own order: hatch opens -> chamber rises + unfolds -> steps, crates -> poles extend -> walkways drop open -> cables pay out -> posters unroll -> beam + cards on.
- Colliders follow their parts; the deck is only solid while the chamber is up. SIMPLE = 1849's one-piece slide.
- Strip: tools/evidence/construct_set_fold_strip_phone.jpg (sink at k 0 / .15 / .35 / .55 / .8 / 1).

## Set colliders per piece (Colin: "parts of the set are archways you should walk THROUGH")
- The hub dressing's colliders now come from the real pieces: every scaffold POLE and every corrugated SHEET is solid, the plank WALKWAYS are walkable decks, and the OPEN bays walk through. (Before: one box over the whole 26 m facade and one per side tower, which blocked every bay.) Crates, steps and the deck as before.
- Each collider is tagged with its part and follows it through the fold (frame telescopes, walkways off while folded, crates drop, steps shrink, the deck only while the chamber is up).
- Measured headless: walking at the facade, bays 0/4/5/7 passed through (to z +8), bays 2/9 stopped at their ground-level sheets.
- The title CHAMBER itself still has no colliders apart from its deck (you pass through its geometry). Specific spots to follow from Colin's screenshots.
- Frame: tools/evidence/construct_set_bay_walkthrough_phone.jpg (through an open bay).

## The CUBE arrival through the gate (Colin: "it just goes to a loading screen ... instead of generating the cube arena around you")
- The hub's cube URL carries `&via=gate`. On that page (CONVIA): the play loader is restyled as the PORTAL TUNNEL (no hero card: dark violet with pink/cyan rings rushing out and a turning sweep, "ENTERING CUBE ARENA"), and the wave's programs compile under it (levelWaveWarm). As it lifts, the place BUILDS IN AROUND HER on the cube's top face: `levelWaveIn({ x, z, y, id: 'cube' })`, with the lattice at her feet and the planet's own pieces (body, edges, switches) ghosting in, then solid.
- conStStart got a `cube` branch; levelWaveIn takes `o.y` (a floor that isn't y 0).
- A page load is unavoidable (the cube zone is its own page), so the cover is the tunnel. The hub's side (gate warp, dematerialise) is unchanged.
- Evidence: tools/evidence/construct_cube_arrival_via_gate_phone.jpg (the tunnel cover | the wave at 0.3 / 1.2 / 2.5 / 6 s).

## Hooks for the title worker's REAL places (src/08f_places.js, theirs)
- `placesHoleScene(D, C)`: the gate hole renders their scene instead of mine when it returns one.
- `placesCardTex(D)`: a small framed card (1.6 x 0.9 m) above each destination pad's icon, re-queried once per second.
- `placesHoloGeo(D)`: at hub build, a hologram geometry from the level's own data (position + normal; color / aB added if missing).
All three fall back to mine when absent or null.

## Float through the gate, never tucked (Colin: "if she's tucked when she jumps through the portal she STAYS tucked")
- conUntuck(): clears the jump / flip / tuck / roll / slam / swing state, so the game's own airborne rule plays her FLOATING loop (Mixamo Floating: limbs loose, a slow drift). Called at the gate (conGo), every frame of the SHORT lift / hang / fall, and in the skydive (HIGH / conSkyDive / the quick-play drop). The float's lean is softened 0.38 -> 0.18. She lands in the hero landing as before.
- The CUBE arrival (via=gate) now arrives the same way: floating 6.5 m over the top face while the wave builds in, a beat, the drop, the hero landing (the SHORT arrival tick + its pose hook now run outside the hub too).
- Hang camera: only the look height snaps now (the rig's own cut places the camera; the extra +6.5 m put it far above her).
- Title worker's hooks, per their notes: placesCardTex(D) is only asked once that pad is active, then ~1/s; placesHoloGeo(D) is asked LAZILY when that hologram is first needed (re-asked every 0.5 s until non-null), not at hub build.
- Evidence: tools/evidence/construct_gate_float_land_phone.jpg (hub: tunnel float | hanging over the city | hero landing; cube: floating over the face | hero landing).

## The chamber's own colliders (from its visible geometry)
- conTsChamberCols: every solid chamber mesh (not cables / holograms / beam / decals / card / deck) is sampled over its triangles in world space (samples about every 0.25 m). A 0.5 m floor cell holding WALL-LIKE geometry (faces less than 45 deg from vertical; flat decks / tops are skipped) in her body band (0.25 to 2.0 m) is solid. An arch's lintel sits above the band (open), its posts are in it (solid).
- A cell whose geometry only reaches 1.2 m is a LEDGE (a box with that top: stand on it); taller = a 2.6 m wall. Runs along x merge into boxes (~160).
- The deck and the gate-side steps are kept clear (her walk off the set). Tagged 'chamber': off as the set folds away, back when it's up.
- Walks: off the deck toward the gate (clear to -7 m); in through an open scaffold bay, stopped by the chamber's back wall; toward the set from the gate side (clear).
- Evidence: tools/evidence/construct_chamber_colliders_top.jpg (top-down, gate at the TOP: yellow = walls, blue = ledges, green = deck + steps).

## HUB LAYOUT: CIRCLE (default) / CLASSIC — perf row, reloads (jax.hubLayout)
Colin OK'd the plan (images/feedback/hub_layout_plan_topdown.png); the orchestrator set the sizes.
- CIRCLE: one main circle R 30 (60 m across) + four SIDE ROOMS centred on its rim, Venn style. Each room's near half is the main floor, so the doorway is the whole overlap (about 23.5 m wide).
  - PORTAL north: Ø24, centre (0, -30). The gate stands at its centre (CONGATE.r = 30).
  - GARAGE south: Ø30, centre (0, +30). The title set sits across the rim: its centre CON.sc is at z +21.2, so the deck and front are in the hub and the back is in the room. Every set function (build, dressing, lift, fold, chamber colliders, lamps, STAGE entry camera) uses CON.sc instead of CON.c.
  - EAST and WEST: Ø24, centres (±30, 0). Dressed: murals, the hop route (east), the voxel stack + block clusters (west). Space is left for the heroes later.
- PADS: a ring at 24 m with 8 compass slots (33/57/123/147/213/237/303/327 deg, clockwise from north). HAZARD CITY 327 and BALL 33 sit either side of the north path, CUBE 303, CHARACTER 237 (by the garage). No pad is in front of a doorway; 147 and 213 are under the set; 57 and 123 are free.
- WALL: conWallArc, conWall's three tiers + galleries + strips as arcs on any circle. The main circle has four arcs between the doorways; each room has its arc outside the main circle. A PYLON (3.6 m, solid, lit) stands on each of the 8 seams. The galleries are CON.ann arcs with their own centre and angle range.
- COLLISION: the UNION of the circles. conPush is free inside any circle, otherwise it pushes back onto the nearest one (per tier). conFloor's galleries check the arc. conOverlaps (wall run) answers every circle's wall, except where the point is in another circle's floor.
- FLOOR: one disc R 63 under every room (the painted map scaled to it). Inlay rings at 9 / 14 / 19.5 + the rim.
- MURALS: conMuralSlots gives 10 on the main arcs (3/3 north side, 2/2 south side), 6 in the west room and 3 in the east room (its hop route's sector left clear). That is all 19. Mural res on approach + the mural lamps are unchanged (they follow each mural's matrix).
- MOVED: breakable pillars flank the east + west doorways; the stepped voxel stack is in the west room; the low voxel wall is gone in CIRCLE (it stood across the east doorway); loose cubes stay off the set + the doorways; the two amber pool lights are in the side rooms; the OLD-entry spawn is 10 m in front of the set facing the gate.
- CLASSIC is 1870 exactly (R 36, set at the centre, gate at -27, pads at 16.5 m in front of the set).
- Debug: JAX.construct.lay() returns mode, R, set, rooms, gate, pads, murals, ann, boxes, her (all relative to the hub centre).
- Tests (headless): east room wall stops her at x 41.7 (room rim 42 minus her radius). A tp outside the NE main arc is clamped back to r 29.7. Galleries hold her at 8 m on a main arc (bearing 45) and on the east room's arc; the doorway has no gallery (she falls). BALL pad arms the gate (0.98); walking into the portal room's gate starts the dissolve. STAGE entry: title pose on the set at (0, 21.2), swing, she walks off north. CLASSIC regression: same pads, gate, spawn as 1870.
- Evidence: images/feedback/hub_circle_topdown.jpg, hub_circle_eye_phone.jpg, hub_circle_eye_wide.jpg.

## SET CAMERA: CLEAR (default) / OFF — perf row, live (jax.setCam)
Colin, via the orchestrator after 1875: the follow camera sat inside the set when she stood in front of it, and she walks off from there.
- The game's smart camera only tests voxel cells, so it never saw the set. conCamClip runs once a frame at render (in conLight, like the STAGE entry camera). It never runs during the intro or with the debug cam, and it re-aims at the same look point.
- CLUTTER: while the camera or she is inside the chamber's volume (CONTS.box), the hanging cables REEL UP and the holo column, beam and decals switch off. They ease back once both are out. The cables are layers.set.m.cables + the chb.chains mesh: the hub builds the chamber merged, so layers.cables is empty there.
- SOLIDS: the line from her head to the camera is cast at 12 Hz against the set's solid meshes (the chamber minus cables / holo / beam / decals / card, + scaffold, walkways, crates, steps, posters). If blocked, the camera pulls in to just short of the hit when that leaves 3.4 m or more; otherwise it lifts +3 / 6 / 9 / 12 m to the first clear line. Eased: in fast, out slow.
- Only while the set is fully up (a fold owns the cables), and only within 34 m of it.
- conReel(q) is shared with the SET FOLD: the fold's "cables reel in" step now reels the merged cables + chains too (before, it only reeled the empty layers.cables).
- Debug: JAX.construct.setCam(on?) returns hv (clutter 0..1), reel, k / lift (the boom), hits, ms. JAX.construct.pick(nx, ny) names the meshes under a screen point.
- Tests (phone, headless): after the STAGE entry the camera is behind her on the deck and the cables are reeled (0.02). At 2 m in front they hang again (1). A pad fold reels them and the CHARACTER rise restores them. Cast cost is about 3 ms per cast at 12 Hz in swiftshader.
- Evidence: images/feedback/hub_set_camera_before_after.jpg.

## After 1879 (Colin: "doesn't like" SET CAMERA): hoses, stand, floor glow, bigger stage
- SET CAMERA is now OFF by default (jax.setCam = 'ON' turns it on). When on, it only does the boom pull-in / lift off solid set walls. The 1879 clutter hiding (cables reeled, holo column off) is gone.
- HOSE FEEL: PUSH (default) / STILL, live (jax.hoseFeel). The chamber's hanging hoses (08e chbChains: verlet chains, CHC) now tick in the hub (chbChainsTick on the hub root) while she is within 7.5 m of the set, plus 4 s after to settle. Her body is a capsule (feet + .25 .. + 1.7, r .36) in the chamber's space: chain points inside it are pushed out with a share of her velocity, at most 6 cm a tick so it is frame-rate free. The chain's own constraints carry the swing down each hose. They hang at body height on the deck (off it, they're overhead). The fold's reel (conReel) is used only by the set fold.
- THE STAND: two rings of lit dashes on the deck top (cyan + pink). A pulse runs round each and they turn slowly opposite ways. They come up in .35 s as she steps on the deck and go down in .7 s after she steps off. 2 draws, 1 program, only while lit. The hologram column stays on.
- FLOOR GLOW: ON (default) / OFF, live (jax.floorGlow). The cell she stands in lights: 2 m hub tiles on the floor (the grout grid), 1 m cells on raised decks. The current cell stays full; the ones behind fade over 1.8 s. One InstancedMesh of 40 cells (a ring buffer), 1 program, drawn only while lit.
- STAGE SIZE: BIG (default) / TITLE, reloads (jax.stageSize). The hub's chamber is built with its deck + platform layers remapped radially outside the shaft (r > .8: r' = .8 + (r - .8) * 1.25; the 2.82 m platform becomes 3.33 m, 1.39x the area). Props at its edge (env / dress / decals) move out by the same 0.5 m. The title's chamber is untouched: 08e's layer builder calls conPlatGrow only while CHB.platK is set, i.e. during the hub build. The deck collider is now a square + a plus, out to the upper tier's edge. The steps and the chamber colliders' clear zone follow conPlatR. The STAGE entry pose is unchanged.
- Debug: JAX.construct.fx() returns hose (hits, ticks, dmin, a chain tip), stand k, tiles (lit, visible), platK.
- Evidence (phone): images/feedback/hub_hoses_run_phone.jpg, hub_stand_lit_phone.jpg, hub_floor_tiles_trail_phone.jpg, hub_stage_big_title_pose_phone.jpg.

## After 1882: STAGE RISE (Colin), FLOOR GLOW off
- FLOOR GLOW is now OFF by default (jax.floorGlow = 'ON' turns it on).
- STAGE RISE: ON (default) / OFF, reloads (jax.stageRise). During the hub's chamber build, 08e's layer hook (now gated on CHB.hubBuild) hands the DECK + PLATFORM hard-surface pieces to conPlatGrow. They are not merged. conStageRiseBuild sorts them into 38 pieces:
  - the deck core + shaft
  - the skirt, which stays put
  - 12 upper-tier blocks
  - 8 buttress / post slots
  - 16 outer-ring slots (rails + posts ride with them)
  - All of them are ONE mesh: the chamber's hard material cloned with a per-vertex piece id. uRise[40] lifts each piece and uRL[40] lights it (1 draw, 1 program 'chbrise').
- conStageRiseTick: within 4.6 m of the set the stage goes up; beyond 6.4 m it comes down. Each piece has its own delay and duration. Going up it ripples round from the front (gate side) with a small mechanical overshoot; coming down it ripples from the back. Heights: deck 0.3 m, outer 0.2 m. Lit while up: its own colours x1.35 + a faint cyan. Every 4th piece makes a quiet hiss as it sets off and a clunk + click as it stops.
- Riding along: the deck colliders (+0.3), the ledge colliders round it (+ the outer average), the steps (scaled 1.5x, so each step stays under 0.35 m) and the stand rings. She rides the deck up (0.62 -> 0.92).
- Held down during the title-pose STAGE entry. Forced down when the set fold starts.
- FIX: a title-side chamber build could start (a slice at a time) before the hub's build, so the hub's hook missed the early layers. Then the stage was neither bigger nor split, and 1882's STAGE SIZE was intermittent. conTsBuild now drops any started or finished title build first and builds its own; the old geometry is freed, the shared materials kept. The headless runs hit this race 1 in 3.
- Debug: JAX.construct.fx().rise returns n, want, dy, out, t, rebuilt, and the bands string. JAX.construct.riseDbg(litK, hide).
- Evidence (phone): images/feedback/hub_stage_platforms_down_phone.jpg, hub_stage_platforms_rising_phone.jpg, hub_stage_platforms_risen_phone.jpg.

## STAGE BACKDROP: SCREENS (default) / OFF — reloads (jax.stageBackdrop)
Colin's refs: images/reference/construct/stage_backdrop_ref_1.webp, _2.webp. The chamber's dark back wall (behind her from the title / STAGE camera) becomes a cramped screen den, built in the chamber root's own space so it folds and sinks with the set.
- LAYER A, against the back wall: columns of stacked monitors (some beige CRTs) at slight angles, up to ~10 m, with rack posts and shelf rails. Behind the desk the stack starts at 2.3 m.
- LAYER B: 9 big screens leaning in over her, two of them showing hero cards.
- LAYER C: low tech stacks either side (racks / amps with LEDs, small screens), two speakers, and a DESK behind her with two keyboards and three small monitors.
- CABLES: 16 static bundles hang from the top; 6 hoses run across the floor.
- LAMPS: a desk lamp, a clamp lamp on the right stack and a hanging shade over the desk. Each has a lit head and an additive light cone. The lamps plus a cyan screen wash drive the chamber's own 4 fill lights (CHB.U.uLP / uLC in view space, set at render), so the chamber's floor and walls take the light.
- SCREENS: 83 faces, one shader. Patterns: scrolling code, line graphs + bars, glitch noise, equalizer bars, and two hero cards (one 512 canvas). Scanlines, vignette and a rare flicker. Colours: terminal green / cyan / pink / amber / violet. toneMapped off, so the screens carry the night.
- Draws +3: bodies + cables + lamp heads (hall material), screens, cones. Programs +2. About 25k tris.
- Low pieces (desk, stacks, speakers) are colliders tagged 'chamber': off while the set folds.
- Debug: JAX.construct.fx().backdrop.
- Evidence: images/feedback/hub_stage_backdrop_vs_ref.jpg (ref | wide), hub_stage_backdrop_stagecam_phone.jpg (STAGE camera), hub_stage_backdrop_desk_phone.jpg.

## HUB SCREENS: SPREAD (default) / DEN / OFF — reloads (jax.hubScreens)
Colin on the 1885 den: "a lot more screens than I was envisioning ... the phone kinda heats up". Toned down and spread out.
- STAGE (SPREAD): a small cluster in the chamber's space:
  - the desk with its 3 monitors
  - a 2 x 3 stack behind it
  - the 2 leaning hero-card screens
  - a low rack each side, each with a small screen
  - 6 cables, 2 hoses
  - 2 lamps (desk + hanging); the cyan wash is weaker
  - 13 screens.
- HUB: 4 freestanding clusters in world space, each ONE mesh (frustum-culled on its own). The casings are drawn by the screen shader (kind 9: dark, normal-shaded), so each cluster is one draw. They stay clear of the walls the look worker dresses (05zd).
  - a four-way screen hung from the rafters over the path to the portal: (0, 9.8, -9)
  - a trio on a bar over the west side: (-12, 11.2, 6.5)
  - a kiosk beside the east doorway: (20.5, 0, 9.8), solid
  - a kiosk beside the west doorway: (-20.5, 0, -9.8), solid
  - The kiosks turn to face the hub centre. 15 screens.
- One shared screen program (conScrMat) for the den, the stage and the hub. Content steps at 10 Hz and freezes beyond 32 m; nothing off-screen is drawn.
- Numbers (iPhone portrait, headless, renderer.info for one frame):
  - DEN (1885): 83 screens, den mesh 24.6k tris. Stage view 121 calls / 289k tris; wide N 137 / 291k; wide NW 129 / 291k.
  - SPREAD: 28 screens, stage mesh 8.1k tris. Stage view 123 / 273k; wide N 129 / 274k; wide NW 133 / 275k.
  - Tris drop by about 16k. Calls stay about the same: the hub clusters add a draw only while on screen. The big saving is the screen area the shader fills: about a third of the screens, and at most 6 per view.
- Evidence: images/feedback/hub_screens_spread_stagecam_phone.jpg, hub_screens_spread_wide_a.jpg, hub_screens_spread_wide_b.jpg.

## After 1889: HUB DISTRICTS, the DEN back as default, PORTAL IDLE starfield
- HUB DISTRICTS: ON (default, CIRCLE) / OFF, reloads (jax.hubDistricts). Colin's two black walls either side of the stage are the SW + SE main arcs, a ∈ ±[0.505, 1.168]. Direction from images/reference/construct/hub_dressed_concept_1/_2. Each arc becomes a stacked district:
  - BILLBOARDS: the arc's two murals move up onto the upper wall (r R+1, y 10.6–18.6). conMuralSlots gives them a y.
  - MEZZANINE: the existing 8 m gallery (already walkable) gets railing posts, a top rail and a lit kick strip (pink / cyan), plus two lit GLASS ROOMS against the upper wall (screen-shader kind 5: a warm or cyan room behind mullions, shelves, a figure crossing now and then).
  - Lower wall: 3 pipe runs, 3 vertical light pillars, 2 vents.
  - BANNERS: hanging off the railing (bunny emblem, chevrons), double-sided.
  - STAIRS: two zigzag flights of 12 steps (0.33 m rise) + a landing at 4 m, from the floor to the gallery at the stage end. Colliders.
  - FLOOR POCKET at the doorway end. SW: a RAMEN stall (counter, 4 stools, awning, noren, lanterns, lit shelves, the neon ラーメン sign) + the HUB_01 directory sign (MISSIONS / VENDORS / HANGAR / SOCIAL / ARCHIVE). SE: a WEAPON vendor (counter, gun rack, the ARMS sign, a cyan holo-body display, a VENDOR 07 sign). Counters + stools are colliders.
  - Cost per district: hard pieces in the hall material (1 draw) + every lit face in the shared screen program with ONE 1024×512 sign atlas (kind 6) (1 draw). Each culled on its own. Both districts: 4 draws, 26k tris.
- HUB SCREENS: DEN is the default again. Measured merged it is 3 draws, about 16k tris over SPREAD's stage cluster, which is cheap. In both modes the four hub clusters stay (DEN 98 screens / SPREAD 28).
- PORTAL IDLE: STARFIELD (default) / CLOSED, live (jax.portalIdle). With nothing armed, the gate holds 0.9 open on the MIRROR view's starfield (08f placesHoleScene(null)): teal, dim and calm (no charge). Arming a pad dips the hole (0.3 s, down to about 12%), swaps to the place's pattern at the bottom of the dip, then it charges and opens as before. Only with PORTAL VIEW MIRROR (the default). One RT render while the gate is on screen, as when armed.
- Numbers (iPhone portrait, one frame; BEFORE = DEN, no districts, gate closed; AFTER = this build):
  - Colin's 4 angles: c1 (to the den) 128/290k → 134/310k; c2 (SE wall) 104/235k → 108/241k; c3 (SW wall) 108/261k → 110/267k; c4 (portal) 102/250k → 103/232k.
  - Concept angles: k1 (from the north to the den) 129/314k → 139/357k; k2 (to the portal) 110/284k → 112/253k.
- Gallery check: she stands at y 8 on the SW district's mezzanine.
- Evidence: images/feedback/hub_districts_colin4_before_after.jpg, hub_district_sw_phone.jpg, hub_district_se_phone.jpg, hub_districts_concept_k1_phone.jpg, hub_districts_concept_k2_phone.jpg, hub_portal_idle_starfield_phone.jpg.
- NEXT PASSES (from the concepts):
  - the mezzanine ring all the way round, with lit rooms above the other arcs
  - floor arrows / chevrons to the pads + the portal; wet reflective panels; grates and hazard stripes
  - the open hatch with stairs down
  - blossom trees + glowing planters, neon benches + crates at the edges
  - a docking bay with a parked ship over the portal side
  - the holo city table + gyro ring sculpture at the centre
  - more stalls (shop counter, info kiosk)

## STAGE RISE: Colin "no longer really doing that" on 1892 — checked + made stronger
- Headless on current main the rise fires in both entries:
  - OLD spawn: on the deck it lifts her to 0.92.
  - STAGE entry: held through the title-pose intro, then up under her.
- 38 pieces, parented to the chamber root, animated. Nothing in 1885–1892 broke the trigger or the pieces. The likely causes on his phone are an accidental tap on the STAGE RISE perf row (stored OFF, persists across reloads) or the effect reading too subtle next to the den.
- Changes:
  - Stored under a NEW key (jax.stageRise2), so any old OFF is cleared; default ON.
  - Taller: deck / upper tier +0.4 m (was 0.3), outer ring +0.28 (0.2), base band +0.26 (0.2).
  - Brighter when lit: its own colours x1.7 (was x1.35) + a cyan lift.
  - The trigger reaches a little further: up within 5.4 m, down beyond 7.2 m (was 4.6 / 6.4).
  - The steps stretch 1.62x when it is up, so each rise stays 0.34 m: she walks up onto the risen deck (checked).
- Debug: JAX.construct.riseDbg(litK, hide, t) — t freezes the ripple clock (null releases it) for frames.
- Evidence: images/feedback/hub_stage_rise_strip_phone.jpg (flat, stepping on, rising, up + lit, stepping off, flat).

## The 1900 black-wall audit + fill (Colin: "still so black and bare and empty")
AUDIT: 8 directions from the centre at jet height (13 m), plus the set from inside. Flat dark surfaces still bare on 1900:
1. The CHAMBER's two side walls (chb.wall in its back layer, ~11.6 m tall). They lean in toward the front: inner faces at local x ±9.07 at the back, about 12 m long. One-sided, so from outside you see in, and from the deck / the hub's south half they are big black slabs either side of the den. Both of Colin's shots.
2. The GARAGE ROOM's own wall: r 15 round (0, +30), all tiers 0–24 m, a ∈ [-1.82, 1.82] about the room's outward axis. It shows above the 11 m set and beside its towers. Nobody had dressed it.
3. The SE / SW district arcs' tier 3, above the billboards (18.6–24 m), a ∈ ±[0.505, 1.168].
4. Given to the look worker (05zd, same style):
   - the NE / NW main arcs, all tiers, a ∈ ±[1.97, 2.74] (tier 3 still a dark band from above)
   - the east + west rooms, tier 3
   - the portal room, tiers 2–3 above the screens behind the gate
   - the 8 seam pylons (plain purple, 25 m)
   - the main-wall bits beside the N / E / W doorways
FILL (mine, this build):
- SET SIDES: ON (default) / OFF, reloads (jax.setSides). Each side wall's inner face is found by raycasting chb.wall (2 hits give its plane), and dressed along that plane in the chamber's space, so it folds with the set:
  - a run of racks / servers / crates with LEDs + small screens at the floor
  - a 4.2 m balcony (slab, railing, pink kick strip, supports) with a row of 4 lit windows behind it
  - two big screens, a VENDOR sign and a banner up high
  - 3 pipe runs, 4 cable drops, a vent band with an amber strip at the top
  - 2 draws, ~12k tris
- GARAGE WALL (with HUB DISTRICTS): on the room's 8 m gallery a railing + lit kick strip (clear of the towers). On tier 2 a row of lit windows, signs and 3-screen clusters. On tier 3 a sparser window band, the big HUB_01 sign, a bunny banner, 6 light strips and two neon bands. Cable runs between tiers. 2 draws.
- DISTRICT UPPER: on each district arc's tier 3, 7 lit windows with sills + two neon bands. 2 draws each.
NUMBERS (landscape 1280×590, one frame, calls / tris, before → after):
- shot-1 angle floor 103/315k → 115/336k; jet 108/313k → 105/335k
- shot-2 angle floor 97/318k → 106/326k; jet 103/306k → 106/326k
- wide from jet height 127/328k → 131/348k
Evidence: images/feedback/hub_blackwalls_1900_before_after.jpg (his two angles, floor + jet, + a wide; before | after).

## PAD RING: INNER (default) / OUTER + DEST SCREEN: ON (default) / OFF (both reload: jax.padRing, jax.destScreen)
Colin: the pads are "scattered round the perimeter, you wouldn't even know they're there"; "the hologram, you kinda miss it".
- PAD RING INNER: the four pads sit at 16.2 m round the central courtyard (just outside the dark deck), on the DIAGONALS, so the cardinal routes (portal north, stage south, east / west doors) stay clean:
  - HAZARD CITY 320°, BALL ARENA 40° (either side of the path to the portal)
  - CUBE ARENA 140°, CHARACTER 220° (by the stage)
  - The small floor clusters that stood at 17 m moved out to 21.5 m. OUTER = 1875's ring (24 m).
- DEST SCREEN: a showcase hung over the hologram (core at 12.6 m), clear of the sightline to the gate.
  - The CORE: a bolted housing, piston blocks, a hazard band, thick cables up to the rafters.
  - Two back-to-back FACES (north + south, so every pad sees one). Each has a big CURVED screen (11 × 4.6 m, bent on a 9 m radius) in a bolted rail frame with end posts and light strips, a NAME marquee under it, and two small data screens on brackets at its ends. Four hydraulic PISTONS between the core and the faces.
  - Idle it's FOLDED: the faces pulled in and tipped flat, dark.
  - On a destination pad: a clunk, a servo whine and clicks; the pistons push the faces out and they swing down into place (0.9 s, eased, a small overshoot); the faces sway; 6 light cones flood down in the place's colour.
  - The main screens play the place's gameplay loop: 08f placesCardTex, its poster shots until loop.mp4 plays, asked every 0.5 s only while a pad is pressed. The texture is dropped when it powers down.
  - The marquee GLITCHES IN the place's name in its palette (row slices jump, RGB split, settles in 0.9 s; one 1024×144 canvas redrawn per place).
  - Off the pad it powers down and folds (a softer clunk). The CHARACTER pad doesn't drive it. The 3-D hologram still rises as before.
  - Draws: core 1, per face frame + side screens + curved screen + marquee (4 each), pistons 1, cones 1 (only while lit). The four-way hub screen that hung there is dropped while DEST SCREEN is on.
- Debug: JAX.construct.fx().dest returns k (fold 0..1), p (power), D, vid (a video texture held).
- Evidence: images/feedback/hub_pads_inner_courtyard.jpg, hub_destscreen_live_wide.jpg, hub_destscreen_live_eye.jpg, hub_destscreen_folded.jpg.

## Pad reveal + hub core (PAD REVEAL CAM, HUB CORE)
- Stepping on a destination pad plays a short original jingle and the camera pulls back (0.7 s ease in, ~2.2 s hold, 0.6 s ease out; moving the stick cancels it) to frame the core, the hologram rising and the dest screen + portal behind. Switch: PAD REVEAL CAM (jax.padReveal, live).
- HUB CORE (jax.hubCore, reloads): a raised mechanical plinth (blocks, rim light, posts, cables) with a big iris hatch (kit irisHatch, r 3.4) in the middle. On a pad press it spirals open, a light column fires up and the hologram rises out of it to ~3.6 m (scaled ×1.25) in front of a dark translucent backing cylinder.
- Dest screen re-hung higher (y 18, z −22 from the set centre, one south-facing face) so it sits in the reveal shot.
- The 1909 iris hatch at (−13.1, −8.3) is 4.9 m from the story pad: no conflict, left where it is.
- Debug: JAX.construct.fx().reveal {on, ph, u, n}, fx().core {on, e, k}.
- Evidence: images/feedback/hub_pad_reveal_story_strip_phone.jpg, hub_pad_reveal_cube_strip_phone.jpg (pad step → wide hold → back).

## Gate flood (GATE FLOOD, jax.gateFlood) + iris hole visibility
- Arming: the rim's light slots CHASE round the ring (3 lobes, fastest while charging). At lock 1 a FLARE (gate glow 6.0 → ~8.4, decays over 0.6 s), then a 1 Hz pulse (6 ± 1.1) while armed. It's done by a per-material uniform (uGch) in the shared block program, which is 0 on every other material, so no new program.
- With the title worker's PORTAL IDLE: IRIS (placesIrisOn()), the hole stays fully visible from the arm, so their iris can be seen spiralling open during the charge.
- Debug: JAX.construct.fx().gate {flood, gk, ch, lock}. Evidence: images/feedback/hub_gate_flood_charge_flare_phone.jpg (charge, flare, from the courtyard).

## Colin on 1915: bigger set, tight stage rise, garage stays, reveal on every pad, mega screen
- SET SCALE (jax.setScale, BIG default / OLD, reloads): the hub's title-set root is scaled 1.3×, so the deck is 1.3× across. Everything above her head (chamber-local y > deck + 2.3 m) is stretched a further 1.15× in the hub build (conSetTall, in the conPlatGrow hook), so the ceiling and rig sit ~1.5× higher. World-space deck radii use conPlatW (deck colliders, steps, the stand rings, the chamber colliders' clear zone, the rise's ledge lift). The chamber colliders come from the scaled world geometry. The jack-in camera is unchanged, so her framing matches the title and the set reads bigger round her.
- STAGE RISE TIGHT (jax.riseTight, ON): stepping on the deck footprint (the rise mesh's max radius × S, 4.6 m) triggers a 0.3 s boot (the pieces' lights flicker, a buzz), then the lift. Leaving the footprint by more than 0.5 m lowers it at once. It's lit only while up. OFF goes back to the old 5.4 / 7.2 m hysteresis.
- GARAGE FOLD (jax.garageFold, OFF default): a pad no longer folds the title set away. ON restores the fold.
- REVEAL ON EVERY PAD: it was being cancelled when she was still walking as she stepped onto the pad. Now only walking more than 2.4 m off the armed pad cancels it.
- MEGA SCREEN (jax.megaScreen, ON, reloads): the dest screen rig is scaled 1.85× (~20 × 8.5 m screen) and hung above the portal (y 21.5, z −22.5 from the hub centre), facing the courtyard. Its light cones are cut to the floor. The reveal camera looks a little higher to frame it.
- Evidence: images/feedback/hub_set_big_jackin_old_vs_big_phone.jpg (OLD jack-in, BIG jack-in, OLD after swing, BIG after swing), hub_stage_rise_tight_strip_phone.jpg (off → on/boot → lifted + lit → stepped off, lowering → down), hub_reveal_mega_story_strip_phone.jpg, hub_reveal_mega_arena_strip_phone.jpg (the arena hold is from before the reveal camera's aim was raised to 15.6 m: the screen's top is cut there).

## Pad stations + loud centre hologram (PAD STATIONS, HOLO LOUD)
- PAD STATIONS (jax.padStations, ON, reloads): behind each pad, on the ring's outer side, 3.7 m out, a STAND: a plinth with a hazard band, a back plate with posts, the place's colour strips and small panels, and a TV (3.7 × 2.1 m) on top facing INWARD. The TV plays the place's footage (placesCardTex, asked within 16 m or when armed; dark tinted until it arrives). The CHARACTER pad's TV shows the hero cards. Between the pad and the stand is a small iris (kit irisHatch r .62): within 3.6 m of the pad it spirals open (whirr) and the pad's small hologram rises out of it to ~1.45 m; past 5 m it sinks and the iris shuts. The old card over each pad and the floating icon over the plate are gone. Standing on the plate arms it as before. Draws: stands 1, TVs 3, hero-card face 1, irises 2 each (+ their cones while open).
- HOLO LOUD (jax.holoLoud, ON, live): the centre hologram gets a dark body with cyan-white fresnel edges, thin moving scan-lines and a slow bright sweep up it. It also gets a cyan OUTLINE (the same geometry pushed out along its normals and drawn as back faces after the body, which now writes depth, so only the rim outside the silhouette shows), and is 1.2× bigger. The light column is cyan-white with scan rings, and the dark backing is denser and taller. The pad's own colour no longer tints it, so it contrasts with the magenta portal.
- fx(): stations {on, built, e[], tv[]}, loud.
- Evidence: images/feedback/hub_pad_station_arena_closed_open_phone.jpg, hub_pad_stations_wide_landscape.jpg, hub_centre_holo_before_after_phone.jpg.
- (z-fight pass, look worker's tools/zfight.mjs) gallery slabs: neighbours alternate +14 mm, and a room's arcs sit +30 mm where they meet the main circle's (conWallArc dy). The station plinth's hazard band is 2 cm proud. The stage-rise pieces are .5 mm apart per piece in its shader (the scan reads geometry, so it still counts them). Remaining in my meshes: the centre iris's down faces (inside the plinth, never seen), a 1 cm sliver strip in the hub mesh at (0.5, .24, 12.4), the scaffold facade (Mesh at z ~34), the districts' floor bits at y .33.

## WARP DE-RES (jax.warpDeres, ON / OLD, live)
- Colin on 1922: hub screens / TV clusters / a big pink plane lingered through the warp, the hub didn't break apart, the arrival cut in one frame, and there was a freeze on arrival.
- The dissolve is 1.2 s (was 1.7), so the warp tunnel (to 1.9 s) now runs over the arrival instead of ending before it.
- Every hub mesh WITHOUT the block dissolve (conMat / floor materials carry userData.dis or a uDis uniform; everything else: screens, signs, dest screen + marquee, holograms, cones, the title set's chamber materials incl. its big one-sided wall = the pink plane) breaks WITH the front. When the front (the same sphere from the gate) reaches its centre (+ up to .15 s), it stretches flat and sinks for .28 s, then is scaled to nothing and hidden. Everything is put back when the hall is hidden at the arrival (it stays resident).
- DEBRIS: 900 voxel cubes in one instanced draw with its own small shader (pre-compiled with the hall). They are born ON the front as it sweeps the room (hub white, cyan, pink), kick out, fall, shrink and sink into the floor.
- LAY-DOWN (the staged build, CONBW wave): pieces under 8 m (more than 6 m from her) drop from 15–40 m with a random tilt and settle with an overshoot. Huge pieces (>50 m) that don't contain her rise out of the ground into place. Ones round her still arrive with the sky.
- ARRIVAL FREEZE: the arena pre-warm (pad press) now also compiles each stadium piece, the arena's sky layers and everything else in the scene IN THE ARENA'S STATE (its environment + background, its lights on, the hub's off), one per frame budget, then uploads their textures. Objects the arrival itself CREATES (arnBoot: the ball, goal pieces) compile through compileAsync and show when ready. Measured headless (swiftshader): ~23 new programs still appear at arrival (the ball / arnBoot objects + state keys); worst frame ~1.0–1.7 s before and after. Swiftshader has no parallel compile, so the async path can't show a gain there. On-device numbers are needed. Debug: CON.goMs {arrive, st, frames[[ms, programs, textures, geometries]], newPr, newObj}.
- Evidence: images/feedback/warp_deres_arena_strip_phone.jpg (12 frames: de-res + debris → tunnel → arena; headless camera).

## Colin on 1924: ceiling, missing arms, rise walk-on, station TVs
- CEILING: the title set's halo rig sat 2.14 m over the deck (raycast up from the deck centre hit chb.hard at y 2.76). SET SCALE now LIFTS everything above 1.95 m (chamber-local) by 2.6 m (3.4 m world) before the 1.15× stretch. Clearance over the deck centre is now 4.8 m (first hit at y 5.42).
- STAGE ARMS (jax.stageArms, ON, reloads): the missing piece vs the title was the four ROBOTIC ARMS (05r). They hang only off the TITLE's chamber; now they're made on the hub chamber's ring anchors too (the anchors moved with the lift), idling. No hoses: 05r's single cable mesh is a city piece the Construct hides.
- STAGE RISE: rises only when she's ON the deck top (within conPlatW(1.72), feet within .35 m of its top), never from proximity. It lowers once she's .3 m past the deck edge.
- STATION TVs play within 10 m (or when armed). 08f loads a card only for the ARMED pad, so the station asks as if armed (CON.arm swapped for the call). That's why the story TV stayed dark before.
- Evidence: images/feedback/hub_stage_ceiling_arms_vs_title_phone.jpg (title, hub jack-in, hub stage with the lifted ring + arms), hub_stage_rise_walkon_strip_phone.jpg (6 m off, 3.2 m off: flat; on: up; off: lowering), hub_station_tv_story_9m_phone.jpg.

## Arrival pre-warm through the play path + gate disc
- (stability worker's finding) Every Construct pre-warm compile now goes through conPathCompile → 10_update wuPathCompile: the variant PLAY draws (the look's half-float target), not the canvas one. Hall build, ghosts, de-res debris, warp pieces, the pad pre-warm and the arena-state warm all use it.
- The arena pre-warm starts his textured ball GLB load (05yg ballModelTick) at the pad press and waits for it ('ballWait', up to 15 s), then compiles it in the arena state.
- Measured headless: new programs at arena arrival 23 → 5, and the ball is no longer created at arrival. The worst arrival frame is still ~0.95 s headless: +20 geometries upload on the first draws (compile doesn't upload buffers). Next: a draw-time warm (render the arena state into the warm target, spread across frames).
- No edit in 05y / 05yg: the ball load is triggered from 05za. arnBoot itself is the arena's UI rows (perf buttons, BALL CAM): left at arrival.
- Gate disc: the dissolve no longer cuts the gate disc / membrane (title worker: through a cut, the room behind the wall showed during the warp). The disc stays whole until the hall is hidden at arrival.
- DRAW-TIME WARM (with WARP DE-RES on): after the compiles, every mesh of the destination (arena: its pieces, sky layers, the rest of the scene; story: the hub slice, statics, streets) is drawn once into a 4 px target with ONE override material, 6 meshes per item in the 6 ms budget, lifted into a temp scene and put straight back. That uploads their buffers before arrival: geometries at arrival +20 → +6.
- Measured headless with the game's own CPU frame profiler (JAX.SYS.spikes), arena arrival. OLD (jax.warpDeres OLD): 188 ms (+11 compiles/uploads), 320 ms (+4), 550 ms (+9 arena programs); new programs at arrival 12. NOW: 151 ms (+5), 335 ms (+3); new programs 5, and the 550 ms frame is gone. Wall-clock headless frames (~1 s) are swiftshader drawing the arena, not representative.

## 1929 city regression (crane invisible / cargo ghosts) + stage pass
- CAUSE: the city's CRANE (a top-level 'crane' group) was handed back HIDDEN at arrival. The hub hides city pieces every render, storing each one's "own" visibility (CON.hidVis); the crane's stored value was false, so arrival restored it invisible. Its colliders stayed (he ran into it), and its cargo / load pieces, which live outside the group, still drew (the floating cyan frames). The same happens with WARP DE-RES OLD, so it is not the 1925 de-res.
- FIX: the city's own pieces (street_*, crane) are always restored VISIBLE at arrival (CON.cityOn), in all three hand-back paths. Headless: crane 31 meshes, 0 hidden after arrival (was 31/31 hidden).
- Also hardened: the draw-time warm puts each mesh's world matrix back exactly (static meshes don't recompute it). Not reproduced as a cause, but it was a real hole.
- ARRIVAL CHECK: 10 s after any arrival, conArriveCheck counts build-up ghosts still in the scene, hidden meshes of the place and meshes whose world matrix disagrees with their parent's. It logs "[construct] ARRIVAL CHECK" and pushes the line into the spike catcher (SYS.spikes). JAX.construct.arrCheck(id) runs it on demand. Headless story now: ghosts 0, misplaced 0 (hidden 94 = the city's own LOD / culled pieces; was 181 with the crane's).
- STAGE (Colin on 1929): the chamber's hanging CHAIN tubes (08e chbChains, simulated, not in the layer hook) are lifted with the ring, so they hang from it again. The ceiling lift is 1.3 m local, not 2.6: clearance over the deck 3.5 m (first hit at y 4.12; title stage ~1.65 m at its own scale). DECK GRID (jax.deckGrid, ON): a hex laser grid across the deck's centre hole (cyan lines, shimmer + sweep, a ripple from her feet, rides the rise; CONDG.open retracts it later).
- STAGE SIGIL: the title worker's sigilKit (08g) under her on the hub stage (r .95 × S, on the deck under the grid, rides the lift and the rise), gated on their SIGIL FLOOR switch (SIGF.on). Charge .35 calm, +.4 with the rise, +.25 surge on the rise's boot. Only in the hall.
- RING TEXTURE SWIM (Colin on 1933): conMat gets a per-material uLoc. With it set, the panel / grain / seam textures use the mesh's OWN space (vTp / vTn) instead of world space. The turning centre RING has its own conMat with uLoc (same program); the gate DIAL's material too. Its geometry is built in place, so own space = world there. Not done: the kit iris blades (instanced, small).
- Evidence: images/feedback/hub_stage_sigil_grid_phone.jpg.

## Hub → CUBE ARENA: one warp, no loader (Colin on 1935)
- The cube is a separate page (?zone=cube&hub=1&via=gate). It stacked three things: the boot loader card, 05za's old "conportal" spiral with "ENTERING CUBE ARENA", and the play loader's hero card + LOADING emblem, before the lay-down.
- Now: index.html has an early inline script (right after #load) with the WARP COVER (.cpw: a dark violet field with cyan/pink streak rays rushing out, no text, no bar). The hub page fades it up over the white for the last ~0.35 s of the dissolve (conGoTick → window.cpwCover) and navigates. On the cube page (?via=gate) the boot #load gets the same cover from its first paint, and a MutationObserver gives the PLAY loader's new #load the same treatment until she has arrived (CONVIA ph 2). Then the lay-down (levelWaveIn) as before. 05za no longer adds the rings / text.
- The ball arena trip is in place (no page load): no loader there.
- Evidence: images/feedback/hub_to_cube_warp_strip_phone.jpg (hub de-res → warp cover across the load → cube READY / lay-down).
- (Colin on 1938) STAGE SIGIL smaller (r .78: the whole circle inside the platform top) with half-weight lines (08g sigilKit gets an lw param, default 1, so the title is unchanged). PRESSURE-LIT: the sigil and the deck grid fade in over .4 s while she stands on the platform top and fade out when she steps off (the grid keeps a faint 18 %). The stand rings and the rise lights were already weight-driven.
- WARP LIMBO: she vanished because the gate disc (which since 1928 no longer dissolves) writes depth and she is through it while the camera is still on the hall side. At the crossing the disc + membrane hide (the hall's own tick restores them on return). Every gate trip now lifts her into the float at the crossing (page destinations like the cube too: she no longer walks on nothing).
- Evidence: images/feedback/hub_sigil_pressure_and_limbo_phone.jpg (stage off, on, the gate approach, the warp with her floating, the arrival).

## PORTAL: GATE / FLOOR (jax.portalMode, GATE default, reloads)
- FLOOR: the portal is the centre IRIS in the floor (the core's, r 3.4, on its .8 m plinth; closed = solid floor, the plinth's rim fences it). Arming a pad opens it and keeps it open while armed. When open, the plinth's middle colliders drop; a ring of 16 rim boxes (r 4.1) stays solid so she can stand on the rim.
- She runs and drops INTO it: within 3 m of the centre and below the plinth top → the warp starts (conWarpStart + conGo). She SINKS down the shaft through the limbo in the float (CONAR 'sink'), then arrives falling out of the sky (the arena: conArArrive hang + drop; Hazard City: its sky drop).
- The infinity TUNNEL shows down the open well: a disc just under the blades samples the hole's render target in screen space. conHoleRender gets a FLOOR camera: relative to the iris, turned 90° about x so DOWN is into the tunnel.
- The upright gate ring becomes the 3-D PREVIEW: the armed place's hologram stands in the ring (scaled to 1.55 × ri). The gate's walk-through and its disc are off in FLOOR; the dark backing cylinder at the centre is hidden.
- Evidence: images/feedback/hub_portal_floor_strip_phone.jpg (idle, armed: the iris open + the preview in the ring, the tunnel down the well, her on the rim, the drop → warp → the arena landing).

## visscan pass (look worker's tools/visscan.mjs) + Apple NaN guards
- STATION SCREEN CLUSTERS (hub.screens: the trio + the two kiosks; the four-way is off while the dest screen is on): the trio is lower and further out (x −16.5, y 6.6, z +9.5; was −12 / 11.2 / +6.5). The kiosks stand 1.4 m up on a base, so the centre core's rim no longer hides them across the court. Visible %: centre 46 → 75 (that spot's eye is inside the core plinth), N 83 → 88, S 71 → 96, E 71 → 92, W 46 → 96, NE 79 → 92, stage 67 → 92, pads 58–88 → 83–100. The "look-up" column uses the centroid incl. the trio's cables up to the rafters (y 28): the screens themselves are ~23° from court W.
- MURALS from the stage: 42 % (unchanged). The blockers per sample are the title chamber's wall (13), its sides (15), the hall's 8 m ledge / walls (26) and a pylon: the stage stands inside the chamber by design. Elsewhere 60–89 %.
- NaN guards (the look worker's finding: pow() of a negative base is NaN, drawn black on Apple GPUs): the deck grid's sweep, the scan band and the three hologram fresnels (pow(1 − |n·v|) now clamped) rewritten.
- (FLOOR) the closed centre iris wears the SIGIL as its idle face (sigilKit r 2.3, lw .6, on the blades). Arming charges it (.4 → 1), and it fades out as the iris spirals open. Evidence: images/feedback/hub_floor_iris_sigil_phone.jpg (idle; armed: open with the tunnel).
- CITY PRE-BUILD (the stability worker's CHSTG.prebuild, 02): at the STORY pad press, the arrival ring (5 × 5 chunks round SLICE.spawn, nearest first) is built over frames (6 ms each), already appeared (no drop-in), held 90 s. Headless: 25 chunks in 0.53 s. The arrival check after the trip: ghosts 0, misplaced 0. Debug: CON.chunkPre {n, ms, done}. Evidence: images/feedback/hub_to_city_prebuilt_arrival_phone.png.

## 1964 "desolate via the hub" -- the real causes (two, both in the hub path)
1. EMPTY CHUNKS: conChunkSkip makes every chunk generated while the hub is up (hall / dissolve), or past the build-up's radius, a registered EMPTY chunk (02 ch.skip) that is never regenerated. The 1955 pre-build ran in the hall, so it made 25 empty chunks right at the spawn (cells after arrival 9.9k and never growing, vs 45k on a direct boot). Now: the pre-build ring is allowed (CON.preAllow), any earlier empty chunk on it is dropped first, every skipped key is recorded (CON.skipped), and conChunkPurge drops the skipped empty chunks at the arrival and at the build-up's end, so updateChunks regenerates them (staged, from her outward).
2. HIDDEN STREETS: a pre-built chunk is finished "appeared", but its street LAY (02 layStreets) had already HIDDEN its street meshes, waiting on the lay compile queue (LAYQ), and is never called again: 207 street surfaces stayed hidden. conLayFix completes the lay at once for the pre-built chunks (the streets' own material back, visible, out of the queue).
- Diff vs a DIRECT boot (?w=city), top-level meshes hidden but not in the hub's hide map, by creator: after the fix the only extras are the Construct's own effects (warp, dome, grids, de-res debris, the dive warm, the portal ring: hidden by design) and the day sky fallback (a texture-load error in headless, time-of-day). streetGrid hidden 207 → 0. Visible meshes after the trip 530 → 1771 (direct boot at spawn: 1172; the hub trip also has the pre-built ring).
- Debug: JAX.construct.sceneStat(), topHidBy(), CON.chunkPre {n, ms, done, layFixed}, CON.purged.

## DROP POINTS (Hazard City via the hub)
- Same city: hub path and direct ?w=city share the seed (1337) and the spawn (0, -72.5); chunks both had loaded have identical contents.
- CONDROP.pts (offsets from SLICE.spawn): PLAZA (0, 0) = the direct spawn, NORTH (0, -64), EAST (64, 0), SOUTH (0, 64), WEST (-64, 0), NORTH-EAST (46, -46). DROP POINT switch (jax.dropPoint): RANDOM (default) / DIRECT / 1..6. Picked at the story pad press (the chunk pre-build rings the picked point). At arrival the point is snapped to open STREET-LEVEL ground (conDropGround: floor ≤ 1.2 m, 2.4 m head room, a spiral search to 30 m). Both arrivals use it (the sky drop and the ground arrival).
- Multiplayer API: JAX.construct.drop.forPlayer(k) → player k's point (k mod N); .ground(x, z); .D.last = the measured landing {name, at, grounded, floor}.
- Measured (headless): the NORTH trip landed grounded on floor 0. Each point, snapped: PLAZA floor .25, NORTH 0, EAST 0, SOUTH 1.0 (a plaza step), WEST 0, NE 0. Not done: minimap markers.
- Evidence: images/feedback/hub_drop_points_phone.jpg (the NORTH trip: sky + landing, then the six points on the ground).

## PLATFORM SWAP (slice 1)
- The stage deck is a live select screen. On the deck the SHARED interact prompt (05s ridePromptWant, the right-thumb ring) offers SWAP; hold it (right thumb down and still, G, pad X) → she turns to face the front, the camera glides (CONSW.glide .9 s, round her side) to the title select framing (conInPose: the jack-in pose), the sigil + deck grid come up, a faint platform BEAM stands round her.
- The select screen's OWN DOM shows live over the hub (body.conswap: #select with only the hero row + name card + #skbar, plus a BACK button). The hero arrows / skin bar are read first (capture phase) while the mode is up: CHARS / selIdx, hvarList for skins + variant models.
- A pick goes down the game's hero path: loadChar → heroWarm → warmP → useChar. The beam flares for the whole load; the new hero materialises (the title's reveal clip plane TW.clip scanned up from her feet, CONSW.scanT .6 s). heroKeep is wrapped so the hero mid-load is never freed; heroFree frees the old one later as usual.
- Out: the left stick (walking off), BACK, or pad B. Pad: LB / RB / d-pad ←→ = hero, d-pad ↑↓ = skin.
- Perf: PLATFORM SWAP: ON / OFF (jax.platSwap). Debug: JAX.construct.swap (enter, exit, step, skin, near, want, dbg, S.log).
- Measured (headless, iPhone 13 frame): CYAN → HONEY on the platform, the load 17.5 s under swiftshader (the beam flared all of it), no page errors. The hi-res pass crop box is re-measured from the posed camera (conInPose), or her top half was cut.
- Evidence: images/feedback/hub_platform_swap_phone.jpg (prompt, select framing, mid-swap flare, the scan, after, back in play).
- (follow-up, on 2008) No prompt on arrival: SWAP is armed only once she has left the deck, or after CONSW.armT3 (3 s) standing on it; exiting disarms it again. While the mode is up the pad's buttons + right stick are the swap screen's (readPad wrapped: the game sees them up; the left stick still walks her off). The game HUD fades out (.3 s) while the swap UI is up and back in on exit (top-level HUD elements marked data-cswh; the canvas, the select UI, loaders and full-screen look overlays untouched; the touch pads keep their input). Measured: 82 HUD elements faded, none left marked after exit; the prompt arms at 3.3 s on the deck after the jack-in (not before). Evidence: images/feedback/hub_platform_swap_hudfade.jpg.
- Hooks for later: CONSW.hook.onSwap (fn(id) after each swap), CONSW.parts (the slot for part-by-part customising: forearm, hat …).
- SWAP CARD: CURVED (default) / FLAT (jax.swapCard, live). CONSWC: the hero's name-card art (images/ui/heroes/<id>.webp, 08 NCARD's files, one texture per hero, mipmapped + max anisotropy) on a band bent round the deck's FRONT LIP: an open cylinder section centred on the swap camera's side. It's measured once by rays down the front (conSwCardRim): the lip face r 1.81 m plus the recess under it, from 1.5 cm under the deck top down to the rise ring's top, 0.23 m tall (width 3 × height). It rides the deck's rise (CONRISE.dy). The rise ring's own face (r 1.96) hides behind the stairs once the stage rises, so the card isn't put there. The card is OPAQUE + alphaTest: a transparent one joins the hi-res pass's fx layer, cropped to her box (it drew on her boots). polygonOffset, renderOrder 7, unlit at 1.15 brightness (+0.9 with the beam flare). A hero change flips it (squash to the line .12 s, the new art, back with an overshoot .2 s, a latch click), as the beam flares. The DOM card hides while it shows (body.conswcv); the hero arrows ride its projected screen position and width, flanking it; the skin bar sits under it. Heroes with no card art keep the DOM name.
- Swap framing (both modes): the title pose with the look point lowered 1.32 → .45 m (CONSW.look), so her feet + the lip card read.
- Evidence: images/feedback/hub_swap_card_curved.jpg (curved, flat (same camera), mid-swap flip with the flare, after).

## STAGE Z-FIX (on 2016)
- Colin saw shimmer on the rim blocks round the platform while it is DOWN. Measured (headless, every up-facing world triangle within 7 m of the stage, rise offsets applied): the chamber's floor plates round the stage (chb.hard, y .074, r 4.6–6.3 m) are separate pieces with their tops at the same height and overlapping footprints, 0 mm apart (64 coplanar pairs). The deck core's own pieces also met at y .377 under the deck lip, seen through the slot over the rise ring.
- Fix (conZfixPieces, in the hub's chamber layer hook, before the merge, every layer): each piece's up-facing levels are compared with every earlier piece's; a piece whose level meets an overlapping one is lifted by the first 1.2 mm step (local; 1.6 mm world) that clears all of them. Real geometry offsets, not polygonOffset.
- After: no coplanar up-facing pairs under 1 mm, lowered (rise 0) or risen (core .4, outer .28). Perf STAGE Z-FIX: ON / OFF (jax.stageZfix, reloads). The headless renderer's depth doesn't reproduce the phone's shimmer, so the before/after frame (images/feedback/hub_stage_zfix_lowered.jpg) is for the record; the measurement is the evidence.

## PLATFORM SWAP batch (on 2009 / 2016)
- CENTRE: the framing is the platform's centre (CON.sc). On open she walks to the mark (CONSW.walkT 0.4 s, facing her way, then she turns front). Measured: 0.000 m off centre, yaw π.
- BUTTONS: DONE (top-left; leaves the platform with the hero she is: no SELECT) + GEAR UP (top-right; a COMING SOON panel; CONSW.parts.open = the hook for part-swap customising). Plates images/ui/menu/plates/done.webp + gear_up.webp, generated (images API, the BACK / OPTIONS plates as the style reference, transparent). Labels in ONE place: CONSWB { done, gear }; the plate is looked up by the label's id (lower case, _), and a label with no plate shows as text.
- DANCE: the title dances on the platform: idleDanceTick wrapped to play her own heroDance (the select screen's per-hero choice, via ensureDanceAct 'groove'), once the walk is done. Perf SWAP DANCE ON / OFF. Not done: the title's DFEET foot lock (it is title-stage code).
- SKIN SELECTOR: the select screen's own #skbar restyled as a VERTICAL strip down the right edge (up / down chevrons, the name vertical, a pip per skin), clear of her.
- SWAP FX: TITLE (default): the title select's own hero REVEAL (08 twRevealFx: the scan ring, the laser threads, sparks, the start column, the end burst + clang), built once, moved into the hub, compiled at the swap's open, and driven round her with the title's timing + TW.clip. LIFT (prototype): the hex grid retracts off the deck's centre hole, the old hero sinks 2.4 m (0.45 s), the swap happens below, the new hero rises (0.6 s, a small settle), the grid closes. Her height offset is applied at render. Perf SWAP FX: TITLE / LIFT (jax.swapFx).
- GEAR: while the swap screen is up, everything mounted on her (the jetpack in her Spine2, whatever is on her weapon-root bones and her holster, the blade pivot) is hidden at RENDER and put back after each render, so the gear's own show / hide logic is untouched and nothing hangs in the air while she scans in. Measured: 8 mounts hidden on CYAN; after DONE all 10 weapon-root mounts visible again. Jet feet only show in flight; the helper robot is not attached to her (it follows) and is unchanged.
- Evidence: images/feedback/hub_swap_batch.jpg (centred + dance + side strip + DONE / GEAR UP; the COMING SOON panel; TITLE reveal mid-swap; LIFT going down; LIFT coming up; after) and images/feedback/hub_swap_gear_hidden.jpg (bare hands in swap mode at two dance frames; the gear back in play).
- (on 2016) PRESSURE PLATE: no prompt any more (conSwWant returns null). ARMED only after she has walked OFF the platform; never on arrival (the jack-in puts her on it), and disarmed again after each swap screen until she leaves. Back on, entering the centre zone (CONSW.zoneR 1.0 m) starts it: the plate clicks (SFX.mech.lever); she WALKS to the exact centre (0.45 s, eased, her velocity set from the walk so the locomotion plays); she TURNS to face front (CONSW.turnT 0.5 s, smoothstep, shortest arc from the yaw she had, never snapped); while armed the deck is HELD DOWN (CONSW.holdRise in the rise tick), released once she is at the mark facing front, so it RISES under her with its own motor sound; once risen (and the camera glide done), the swap UI appears. The stick that walked her on must be let go before a stick push counts as walking off. LIFT fx uses SFX.mech.liftDown / liftUp. Measured: no trigger on arrival; armed after leaving; triggered at 0.8 m; 0.000 m off centre, yaw π; risen dy 0.40 before the UI. Evidence: images/feedback/hub_swap_pressure_plate.jpg (walk on, the glide + walk, centred facing front with the deck still down, the rise, UI up; headless pacing bunches the last frames).
- (on 2018) SWAP DANCE FEET: the title's own foot lock (08 dfeetLock) on the swap dance: selDanceW wrapped to report the dance weight in the swap mode too, and dfeetLock run once a frame at render, on the pose the mixer just made, before the camera pose. Perf SWAP DANCE FEET ON / OFF. Measured (her left foot, 10 samples over 1.2 s of groove): lock ON x 0 / z 0 / y 6 mm drift; OFF x 36 / z 41 mm. Evidence: images/feedback/hub_swap_dance_feet.jpg.
- (on 2020) EASED EXIT TURN: leaving the swap screen she turns from the front-facing pose to where she walks over CONSW.exitT (0.45 s, smoothstep, shortest arc toward her travel direction), with the game's own facing chase (MV.faceRun, an exponential that starts at full speed) calmed to 2 meanwhile and restored after. Measured (walking off sideways): yaw π → π/2 in even eased steps, no jump.
- (on 2021) BUTTONS in the PANEL family (Colin: "we're using a different style"): images/ui/menu/panel/done.webp (+ done_lit.webp) made FROM the title's BACK art (back_btn_new.webp: the lettering box masked and re-lettered "✓ DONE" by the images edit API, then the original frame pixels pasted back outside the box, so frame / plate / strip are BACK's own); done_lit = BACK's lit colour lift (a per-channel fit back→back_lit) applied to it. gear_up.webp made the same way FROM the STORY panel. DONE shows at the title BACK's size (106 px) with its lit art on the press; GEAR UP at 128 px. The plates/ versions are gone.
- (on 2021) SKIN CONTROL redesigned (the vertical strip "looks bad"): the select screen's own #skbar as a compact HUD control centred UNDER the curved name card (‹ SKIN n/N NAME ›): a thin glass frame (1 px cyan, dark translucent fill, no CSS filter), small chevrons, the HUD type (system-ui 800, tracked), a hairline pip row. Skins move into GEAR UP later.
- Evidence: images/feedback/hub_swap_panel_buttons.jpg (the title BACK / DONE / GEAR UP art at the same scale; the swap screen, then mid skin change).
- (on 2023) HAZARD CITY plate (the QUICK PLAY ring's first tile, 08 MMS.quick): images/ui/menu/panel/hazard_city.webp, made from the STORY panel the same way as GEAR UP (re-lettered box, the original frame pixels kept). The ring finds it by id (hazard_city): 08 mlabUrls tries plates/ (none) and then panel/. A stand-in. In the comparison frame, images/feedback/hub_swap_panel_buttons.jpg.

## Swap screen fixes (on Colin's 2028)
- ONE-TAP MUSIC: 00's FTU eats the first tap (stopImmediatePropagation on the window capture), so 10's pointerdown music starter never saw it: the hub song started on the SECOND tap, which also jumped her. 05za wraps audio(): inside FTU's eaten gesture it calls musicStart() (iOS: play() in the touch). Measured (FTU forced to its eating state, one real touchscreen tap): 4 events eaten, music playing, never left the ground.
- ARMING: only after she has WALKED off: > 1.5 m past the platform's edge, grounded, for 1 s (CONSW.armOff / armT); the centre trigger also needs 0.3 s grounded. A jump from it, or the arrival / rise, never triggers it. Measured: not armed after a jump, not at 0.3 m past the edge, armed after 1.1 s far, then triggered at the centre.
- UNARMED DANCE: the gear is hidden on the swap screen, so she is HOLSTERED (HOL.on) while it is up: no gun-hold grip / arm layer, normal dance hands; restored on exit. Perf SWAP UNARMED DANCE. (The select screen's exact pose chain comes with the title worker's shared heroTitlePose / heroTitleScale / heroSwap.) Evidence: images/feedback/hub_swap_unarmed_dance.jpg.
- CARD CENTRED: the title pose looks across (camera x -0.43 → look +0.21), which put the stage-centred card 0.14 m off the camera's centre line at the rim; the card turns round the rim onto that line (rotation.y = asin(-x/R)). Evidence: images/feedback/hub_swap_card_centred.jpg.
- CARD HI-RES: the card was drawn in the main buffer (pixel ratio 0.625 on a 3x phone: 164 css px → 102 buffer px for 1200 texels, 11.7 texels per buffer pixel, then upscaled 4.8x to the screen). It now joins the HERO HI-RES pass (hiRoots wrapped): 205 buffer px, 5.9 texels per pixel, 2.4x upscale, then the CRT like everything else. Texture: the full 1200x400 art, mipmapped, max anisotropy, sRGB. Perf CARD HI-RES ON / OFF. Evidence: images/feedback/hub_swap_card_hires.jpg (top OFF, bottom ON).
- MEMORY: a flick loads only the hero it stops on (350 ms debounce); the old hero is disposed (08 heroFree) 1.5 s after the new one is built and on exit; heroKeep keeps the one loading; only the current card texture is kept. Measured, 6 quick flicks: before, peak 4 heroes loaded, +13 textures, still on the old hero; after, peak 3, +4 textures, on the target. Two laps of all 17 heroes: geometries plateau at 363, heroes 1–2, programs +5 over lap 2, textures +1 a swap on lap 2 in both builds (a leak outside the hub: passed to the perf worker).

## Swap screen on the select screen's pipeline + iOS fixes (on 2036)
- SHARED POSE (perf SWAP SHARED POSE, default ON): the select screen's own functions (08, 2035): heroTitleMode(true, her root, scene) from the moment she stands at the mark (animate plays her SELECT dance + layers, the title gun in hand), heroTitleGround(deck top, her root) + heroTitlePose(dt) once a frame at render (her title SCALE, soles, head lift, title gun arm, free arm, dance feet, gun clear, grip), heroSwap(old, new, root) for a hero change (the select screen's swarm out / in, or its reveal). The hub's own dance / foot lock / holster / reveal driver stand down while it is on. Stopgap: PLANT off around heroTitleGround (its plant branch floors her on the TITLE stage's meshes and ignored floorY: she sank into the deck) until 08 honours floorY there.
- DOM CRT: the swap screen counts as a MENU for the DOM CRT overlay (vflOverlay wrapped): DONE / GEAR UP / the skin bar get the title's scanlines + mask + rolling band; the 3-D pass drops its own lines meanwhile (not doubled).
- iOS MUSIC: iOS unlocks a media element only in touchend / click; FTU eats the down events and stops at the first up event, so the music is also tried from the same tap's touchend / click (capture listeners) -- every play() attempt + its result logged.
- ARMING: reset while the jack-in is pending or running (CONIN.want / ph): her spawn before the jack-in places her could have armed it. Arm events logged.
- HUB LOG: conLog() -> the black box (SYS.spikes, "HUB ...") + localStorage jax.hubLog (last 16 lines): music attempts + results, swap ARMED (distance, time), swap OPEN (distance, armed), the swap card's screen x vs the hero's + the screen / canvas size. JAX.construct.swap.log().
- (on 2040) SHRUNK / CROUCHED HEROES fixed at the root: her select dance ('groove', heroDance) is BUILT on the freshly loaded hero (bind pose, unscaled, before she is ever drawn), as the title builds it. Built later in play (by title mode's animate, while she was scaled + moving), its grounding (07 danceGround) came out crouched: ROBOT's clip hips 30.8 vs the title's 45.6, posed hips 0.44 vs 0.74 m, shoulders 0.186 vs 0.357 m. conSwDancePrep runs between heroWarm and useChar.
- Measured, every hero, select screen vs swap screen (images/feedback/hub_swap_vs_select_all_heroes.jpg; values under each): scale within 0.008, shoulder width within 1.3 cm, head + hips within a few cm (the dance moment differs). The headless frames catch the swarm still forming on both screens.
- PLANT stopgap dropped: 08 2041 plants her on a flat floor at floorY outside the title. Foot bones 4.6–5.4 cm above the deck top (soles on it).
- (08 2047 / 2060) RIM SKIN CONTROL: the select screen's own #skrim (chevrons + the skin name etched along the front arc) on the hub deck: skinRimAnchor(anchor at the deck centre riding the rise, SKUI.r 0.42 x the set scale, the posed swap camera clone kept current each render), null on close. Its chevrons are caught on the window capture while the swap screen is up and routed to the swap's skin step (08's hvarPick is title-only). The old bar only in SKIN UI: BAR. #skrim / #crtov are kept out of the HUD fade. Measured: chevrons on the deck either side of her feet; a real tap on the right chevron stepped the skin. Evidence: images/feedback/hub_swap_rim_skin.jpg. The hub log's card position is taken once the select framing has settled (at 393x852 @3 the settled card is centred under her).
- (Colin: after a reset, title -> jack in put her UP ON THE RAFTERS) a hub already built and entered again (title START / pause RESTART) ran 05's portalArrive (the city's start-portal point, under the hall's overhead structure: the collision lifted her onto the rafters) and the jack-in was one-shot. portalArrive is wrapped: every arrival into a BUILT hub lands her ON THE STAGE (the stage spot on the deck, the STAGE jack-in replayed, the swap screen disarmed); any carried position is ignored; logged ("respawn on the stage"). Measured: from 24 m up, the arrival put her at the stage centre on the deck (y 0.62), grounded.

## SKY DIVE: hero invisible for most of the fall (Colin on 2309)
- Cause: not a hide. The dive camera (conDiveCam) is applied at RENDER, after 10's hiresTick measured the HERO HI-RES pass's crop box from the follow camera; with the dive camera far behind / above, the box missed her and she was not drawn, until the dive camera blended back near the ground. (The same as the swap camera's half-cut hero, fixed there in conInPose.) Every flag said visible (in scene, opacity, no clip plane, swarm off).
- Fix: conDiveCam measures the crop box again from the dive camera (heroBoxCalc) once it is placed. All sky-drop entries use it: QUICK PLAY's trapdoor (08 qdLand), World 1's pads / level drop-in (12s), the story dive.
- Framing: the dive camera looks CONSD.lookDn (8, was 14) m under her, so she rides the middle of the frame, not the top edge under the HUD.
- Black box: "HUB drop START" / "HUB drop LANDED" lines (visible, opacity, in scene, clip plane, alt / y) in SYS.spikes + jax.hubLog. Opacity = her BODY (skinned meshes); her X-RAY see-through-walls silhouette (0.55 by design) and the shadow / shell layers are left out (they read as 0.55 in 2315). Measured: opacity 1 at START and LANDED.
- Evidence: images/feedback/skydive_hero_visible_before_after.jpg (World 1 drop, two moments: before = no hero, after = her), images/feedback/skydive_hero_framed.jpg.

## THE SIGIL PAD (src/12u_sigilpad.js, sandbox ?sb=sigilpad)
A real platform built from the loading sigil's pieces (refs images/reference/sigil_pad/), not a decal. Reusable: `sigPadMake({ seed, R, colA, colB, beads, dots })`
returns a pad object (`root` to add to the scene, `col` a STATIC box that rides the dip, ticked by `sigPadTick(pad, dt, player)` for every pad in `SIGPAD.list`).
- Pieces: deck (her floor), 3 outer bars, 3 corner triangles, tick band + rune ring (counter-rotating groups), bead ring, outer dot ring, pink reticle (6 arcs,
  4 studs, hub), one LineSegments of lasers (inner triangle, corner tethers, spokes), 3 additive thruster cones under the corners. All repeats instanced;
  4 materials + 1 line material, compiled at build (`renderer.compile`), ~17 draws.
- Land: a damped spring (k 45, c 5: one visible bounce) kicked by her fall speed x RECOIL, tipped toward the landing point; thrust flares with the dip. Then EXPAND (staggered per
  piece, `delay` table, a small overshoot); step off -> close after .35 s, over `closeT`. Sounds: imp_metal + servo + liftUp on the land, liftDown on the close.
- Perf SIGIL PAD: RE-LAND, EXPAND SPEED (.6/.9/1.3 s), RECOIL (SOFT/MEDIUM/STRONG), STATE (AUTO/CLOSED/OPEN). Debug `JAX.sigpad` (stat, reland, cam, state, make).
### 2nd pass (Colin on 2386): glowing blocks, no triangle outline, a real sink
- The laser triangle (inner + corner tethers) is gone; the only lines left are 8 faint spokes.
- Every sigil piece is a GLOWING BLOCK: one unit-cube geometry (`spBlockGeo`: a subdivided core lit from its edges in to a dark centre + an outset bright
  edge frame, all vertex colour on one MeshBasic) instanced for the bars (3 rows of 5), ticks (they tick round in steps), runes, beads, dots, reticle arcs,
  studs and hub, tinted per instance. The corner triangles are glowing prisms (`spPrismGeo`). 7 draws.
- The sink: `sigPadLand` sizes the spring's kick so its first minimum = SINK x clamp((v - 1.5) / 12.5) for a normal landing, SLAM SINK x clamp(v / 26, .6, 1.3)
  for a slam (`player.slam` seen in the fall), and a slam uses .72 x the damping (a bigger rebound). She rides the bounce (pinned to the deck for 1.6 s unless
  she jumps). Perf: SLAM LAND, SINK (.2-.6 m), SLAM SINK (.6-1.2 m), REBOUND (LOW / MEDIUM / HIGH / BOUNCY = damping .4 / .25 / .15 / .08).
- The sandbox pad hovers 2.2 m over the slab (room for a slam), two steps up to it.
