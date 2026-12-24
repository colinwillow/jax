# BUDGET -- find the phone's limit first, then build inside it

Colin, Dec 19 2026: *"the game keeps getting slow and hot because we add things and then chase the cost. Flip it."*
The tool is the **BUDGET SANDBOX**, `?sb=budget` (DEV PLACES: BUDGET), `src/12t_budget.js`.

**What was already cut, how it is measured (`tools/route.mjs`) and what is next: docs/SPEED.md.**

## How to use it (on the phone)

1. Open DEV PLACES -> **BUDGET**. She stands on the bare base, 4 km out from the hub, so none of the hub's buildings can draw (they're past the 700 m far plane): the ground + its texture, the sky / HDR, 6 block buildings. No city chunks, enemies, hives, rain or sky life.
2. The **BUDGET chip** (top left) updates every 0.5 s:
   `fps / frame ms / cpu ms`, `draws (peak)`, `tris`, `programs` + `in play` (shader programs linked after the loader fades: 12f CPROG, the perf worker's counter; with the last one's gl ms / frame ms / name), `tex MB` (12f GMEM) + texture count, `geos`. **Green** = under the cap below, **red** = over. Any compile in play is red.
3. Perf panel -> **PERFORMANCE** -> the **BUDGET:** rows are the stress steps. Each tap = one step: it does the thing, waits 1.5 s, samples 2 s, and logs a row. **Tap the chip** to show the step table (fps, ms, draws + the delta, ktris, programs, **+new programs**, tex MB, geos).
   - BUILDINGS +10 (MESH = one draw each; tap MODE for INSTANCED = one draw for all), BACK TO 6
   - SPIDERS / FLYERS / WALKERS (cube golems) / OCTO / BOSS (robot): each tap steps 0 -> 5 -> 10 -> 20 -> 40 -> clear
   - FIRE <weapon> 2 s (then the next weapon; the row's `shots` proves it fired)
   - BLASTS x5 + debris, WEATHER CLEAR / RAIN / STORM, SKY LIFE ON / OFF, CLEAR
   - RUN ALL STEPS (~4 min on the phone)
4. **Colin:** screenshot the chip with the table open after RUN ALL (or after the steps you care about) and send it. The phone column below gets filled from those.

Headless: `node tools/budgetshot.mjs [--tag=bNNNN] [--desktop] [--steps=base,bld10,en_spider]` prints the one-frame **draw census** (every draw by its owner -> part:line), the render passes, texture owners, every step row, every in-play compile, and saves frames to `images/feedback/budget_<tag>_*.jpg`. It uses the iPhone 13 descriptor (touch, phone defaults) unless `--desktop`.

> **SWIFTSHADER WARNING.** Headless numbers come from a software GPU. **Draws, triangles, programs, compiles, textures, geometries are real** (the same scene, the same three.js calls). **fps / ms are NOT the phone's** (headless runs ~4-5 fps everywhere), and compile ms are swiftshader's, not Metal's. Only Colin's phone gives the ceiling in ms.

## THE MEASURED CEILING

| | phone (Colin) | headless (swiftshader, iPhone 13 emulation) |
|---|---|---|
| bare base: fps / frame ms | _to fill_ | not meaningful |
| bare base: draws | _to fill_ | **156-227** (one frame: 156; the 2 s average 227 -- the view / time of day moves it) |
| bare base: tris | _to fill_ | **~93k** |
| bare base: programs live | _to fill_ | **356** at the loader, **316** after STALE PROGRAM DROP (8 s in) |
| bare base: texture MB | _to fill_ | **143-153 MB** |
| bare base: geometries | _to fill_ | **~360** |
| draws where fps drops below 30 | _to fill (BUILDINGS +10 until red)_ | -- |
| spiders until < 30 fps | _to fill_ | -- |

## THE PROPOSED SAFE BUDGET (BUD.cap, the chip's green / red line)

Starting numbers, to be replaced by the phone's measured ceiling minus ~25% headroom:

| line | cap | why |
|---|---|---|
| frame | **33.4 ms** (30 fps) | his phone's frame cap is 30 |
| draws | **150** | build 94: 441 draws = 18 fps, 252 = 42 fps on his phone (shadows on / off) |
| triangles | **300k** | |
| programs live | **120** | see PROGRAM BUDGET |
| compiles in play | **0** | the hard rule |
| texture MB | **120** | tools/budget.json stress ceiling is 150 MB; iOS dropped the tab at ~200-230 MB |
| geometries | **600** | tools/budget.json: 1400 for the full game |

## THE PROGRAM BUDGET (shader programs)

**Hard cap: 120 programs live for a scene, 0 compiles after the load screen.** Today the bare base already holds **316-356** programs (the warm-up compiles the whole game's set at load, every mode: the base shows the cost of *everything*, not of the base).

Rules:
1. **Every new system reuses a shared material** (or one of a short list of shared shader families). A new `ShaderMaterial` / `onBeforeCompile` patch is a new program *per light / fog / skinning / shadow variant*.
2. **Everything is prewarmed at load.** A system that can appear in play must be in the warm-up (10 WARMUP) **with the exact variant it will draw with** (instanced vs not, skinned vs not, its shadow / depth material).
3. A stress step that shows **+new > 0** is a bug: its row names who compiled (`newWho`, from 10 CUPL). Fix it before adding anything.

Systems that compiled a program IN PLAY in the headless run (each is a REMAKE item -- prewarm the variant or share the material). **Measured on the 2291 code**; build 2292 (the perf worker) warmed flame / water (now sharing the rifle's patch chain), the late guns and the mech breakup under the loader -- re-run RUN ALL to see which lines are gone:

| system | what compiled in play (CUPL names) | step |
|---|---|---|
| sky env at play start | `EquirectangularToCubeUV`, `SphericalGaussianBlur` (PMREM re-run when play starts) | every load |
| spiders | `leg*_claw/walker` (+ desktop: `04_enemies:604` ShaderMaterial at 40) | SPIDERS 5 |
| flyers | `<mk>` MeshDepthMaterial (its kill / drop: a shadow variant) | CLEAR after flyers |
| walkers (cube golems) | `mech batch torso/MeshDepthMaterial` (the batch's shadow variant) | WALKERS 10 |
| octo | `<spawnOcto>` SkinnedMesh material, `<kasaHurt>` material, `dropCore` x2 (desktop run) | OCTO 5 / its CLEAR |
| robot boss | `body/tripo_mat_...` + 2 ShaderMaterials (its kill / pieces) | CLEAR after robots |
| flamethrower | `flame_scorch/ShaderMaterial`, `rifle/MeshStandardMaterial` (the stand-in rifle model) | FIRE FLAME |
| water jet | `water_wet`, `water_jet` ShaderMaterials | FIRE WATER |
| MG | `rifle_auto/MeshStandardMaterial` (the gun model's first draw) | FIRE MG |
| RPG | `<fireRocket>` MeshStandardMaterial (the rocket) | FIRE RPG |
| homing | `<homingTick>` MeshStandardMaterial | FIRE HOMING |
| rain | 2 weather ShaderMaterials (`10b_weather:76`, `:95`) + `wet puddles` (desktop run; prewarmed on the phone run) | WEATHER RAIN |
| budget buildings, INSTANCED | `budBldI` + its depth material (the instanced variant of the sandbox's own blocks: expected) | BUILDINGS INSTANCED |

Swiftshader compile frames for these: 200-1200 ms each (not the phone's ms; the phone's are in the chip's `in play` line).

## THE BUDGET SHEET (one line per system: what it costs on top of the bare base)

Headless, iPhone 13 emulation; "draws" = the averaged delta of the step (it includes the shadow pass); per-unit = delta / units added.

| system | step | draws | tris | programs | tex / geos | per unit |
|---|---|---|---|---|---|---|
| bare base (ground, sky / HDR, backdrop, 6 blocks) | BASE | 156-227 | 93k | 316-356 live | 143-153 MB / ~360 | -- |
| block building, MESH | +10 x3 | +2-6 per 10 (in view) | ~0 (12 tris) | 0 | +4 geos per 10 | ~0.5 draw (only the ones in view) |
| block buildings, INSTANCED (36) | MODE | **-11** (36 -> 1 draw) | 0 | +2 (instanced variant) | -20 geos | 1 draw total |
| spider | 5 / 10 / 20 / 40 | +76 / +58 / +159 / +250 | +18k / +14k / +36k / +60k | 0 (prewarmed) + first-use legs | 0 | **~13 draws, ~3.2k tris each** (desktop: ~22 draws) |
| flyer | 5 / 10 / 20 / 40 | +20 / +61 / +24 / +27 | ~+1.4k each | 0 | +2 geos | ~5 draws each to 10, then ~1-2 |
| walker (cube golem, batched) | 5 / 10 / 20 / 40 | ~0 / +10 / -1 / -2 | ~+1.1k each | +1 (batch depth) | +6 geos | **~0 draws, ~1.1k tris each** |
| octo | 5 / 10 / 20 / 40 | +5 / +4 / +8 / +21 | ~+2.1k each | 0 (+ first spawn on desktop) | 0 | ~0.5 draw, ~2.1k tris each |
| robot boss | 5 / 10 / 20 / 40 | +52 / +19 / +14 / +161 | ~+4k each | 0 | +20 geos per 5; CLEAR leaves +115 | ~6-10 draws, ~4k tris each; **geometry leak** |
| each weapon, 2 s of fire | FIRE x14 | -11 .. +31 | <+6k | 0-2 each (see compiles) | 0-1 MB | the weapons are cheap in draws; their cost is the **first-use compiles** |
| blasts x5 + debris | BLASTS | ~0 (pooled) | 0 | 0 | 0 | pooled: OK |
| rain / storm | RAIN, STORM | +8 / +1 | +6k | 0 phone (+3 desktop) | 0 | 2 draws (+ the wet floor) |
| sky life (6 squids) | SKY LIFE ON | +3 .. +9 | **+34k** | 0 | +1.5 MB | ~1 draw per row, ~5.7k tris per squid |
| W1 street props + breakables (docs/W1_PROPS.md, ?sb=w1props) | the parts sheet | **2 per part type** (body + glow; holo 3; vent +1 fan; cables 2 + beads 1), however many are placed; bricks 1 per 32 m square | lamp 1.0k, crate 1.5k, bollard .7k, vent 1.8k, rubble 1.7k, holo .4k, brick 108 each | **0 in play** (warm-up group) | +3 textures (1024 atlas + 2 x 512) | LINE: <= 30 draws, <= 60k tris for Sector 01's street |
| W1 building kit (Sector 01 part 2, src/12s_w1bld.js, ?sb=w1bld) | parts sheet (30 parts) + ONE BREAKABLE BLOCK (6 buildings, ~56 x 38 m footprint: shells of 0.5 m 'w1stone' cells (its own family, the kit cells' one program) + dressing hung on them; the layout's w1bBlock(rows, opts) API) | block: **16** = 6 cell shards (1 per 32 m square, the stone family) + 10 dressing (7 merged buckets + fan / dish / shutter instanced) | block: **84k** intact (2-step plinths, cornices, belts + back pipes / water towers / cables / back signs: his 'just cubes' note; was 68k) = cells 56k (19.4k cells) (2 per exposed face; 5 of 6 shells SEALED via 01 bfSeal { plug }: no inside faces until the first carve -- 70k unsealed) + dressing 23k (lean windows + neon); after 3 blasts 86k (blasted shells unseal); FAR LOD past 110 m: the dressing drops to its glows (632 pieces: 251 windows + 251 glass, 72 neon segments, 17 floors, 16 roof units ...) | **0 kit compiles in play** (loader warm-up group 'w1b warm': stone / metal + shadow, metal instanced, glow + additive spill, the stone cell family instanced) | +3 textures; block: 15.4k cells, build 220-290 ms, blast (explode R 3.2: carve + collapse + dressing detach) 7-25 ms, 49 ms on the first carve into the sealed tall (its one-time re-face) | LINE (proposed): a 6-building block <= 20 draws, <= 60k tris -- 79k intact: over in tris; next cuts: window dressing (251 x ~130 tris), a far LOD, or the fallback (cells only where she can reach) |

### The bare base, draw by draw (one frame, headless)

The base frame is drawn in several **render passes** (look.js postDraw: the main scene into a target, the hero pass, an ink / mask scene pass, the bloom chain). Every object with `frustumCulled = false` (the FX pools, the trails, the sky sheets) is drawn in **each** scene pass even when it shows nothing: that's why so many lines below are exactly **3 draws**.

Phone defaults, 156 draws in one frame; render passes: main scene -> 528 x 244 target **79 draws**; hero pass 2; a second scene pass -> 528 x 244 **33**; a third scene pass -> 527 x 243 **33**; ~8 full-screen quads (bloom chain, composite).

| draws | owner (part:line) | what |
|---|---|---|
| 42 | 00_core:470 | **SUN SHAFTS**: 7 double-sided additive cards |
| 13 | Array.map (unnamed) | to name in pass 2 |
| 13 | 00_core:301 | the night sky group (stars / moon / aurora) |
| 10 | Mesh / BackgroundCubeMaterial | the sky background, per pass |
| 9 + 3 | 05zs_skstreak:82, :24 | sky streak sheets + the skate streak ribbon |
| 6 | 00_core:351 | far mountains |
| 6 | dropCore | drop cores (always drawn) |
| 6 | skdMesh | |
| 3 each | 03_fx:204, 04_enemies:636 (SPARKS), 05g_loot:46, 09_combat:463 (TRAIL), 04_enemies:1467, 05_props:352 (FLAME), 09g_wmel:146 (sword ribbon), `new` LineBasic | **always-on FX pools, empty, drawn in all 3 scene passes** |
| 2 | rbkBuild | (22.9k tris) |
| 2 | 00b_gravity:84 | her body (GFROOT) |
| 8 | hzn.* | the horizon (edge, terrain, floor, 3 cloud rings, mark) |
| 4 | gscat_* | ground scatter (pebbles, scrap, tufts, crystals): instanced |
| 2 | budBld | the 6 blocks in view |
| 1 | 01_world:138 | the ground plane |
| 1 | armCables | |
| 3 | 00c_backdrop | backdrop sheets |

Texture owners (JAX.mem: grouped by what drew them, MB):

Phone defaults (~143 MB): the ShaderMaterial 512 x 512 group **42.7 MB**, 512 x 169 8.8, 768 x 1024 8 + 8, 256 x 256 7.9, 506 x 506 7.8, the post targets (1055 x 487) 7.2 + 5.2 + 5.2, StandardMaterial 512 x 512 6.7, the env cube map 5.3.
Desktop defaults (~457 MB): ShaderMaterial 2048 x 2048 **106.6 MB**, 1024 x 1024 **93.3**, StandardMaterial 1024 x 1024 26.7, the env cube map 2048 21.3 -- the phone defaults already cut 2/3 of it.

## THE REMAKE LIST

Ranked by what it would buy.

1. **SPIDERS: ~13 draws per spider at phone defaults, ~22 at desktop** (40 spiders = +550 / +900 draws). Every leg segment is its own mesh + its shadow. Remake: one InstancedMesh per part for all spiders (legs as instanced segments), or a baked low-poly skinned spider in one draw; shadows off past ~15 m. Instancing candidate #1.
2. **THE SCENE IS DRAWN 3x for always-on objects.** ~40 of the base's ~160 draws are FX pools / trails / ribbons / sky sheets that are `frustumCulled = false` and drawn in every scene pass with nothing in them. Hide each pool when empty (`visible = live > 0`), and keep them out of the extra passes (a layer the ink / hero pass doesn't render).
3. **SUN SHAFTS: 7 double-sided additive cards = ~42 draws** (2 sides x ~3 passes). Merge the 7 into one geometry (one draw), `side: FrontSide` facing the camera, and only in the main pass.
4. **THE NIGHT SKY: 13 draws** (00_core nightG: stars, moon, aurora...) + **far mountains 6** + **sky streak sheets 9 + 3** + **horizon (hzn.*) 8** + **tripo_backdrop 4 (58k tris)**: the backdrop is ~45 draws before anything is built. Merge into 2-3 meshes sharing one shader; the backdrop's 58k tris -> a low-tri remake (~10k) or a far impostor card.
5. **TEXTURES: the base holds ~450 MB at desktop defaults** (**~150 MB** at phone defaults: already at tools/budget.json's 150 MB stress ceiling with nothing built). The sky panos / backdrop sheets (2048 x 2048 and 1024 x 1024 ShaderMaterial maps, the 2048 cube map from the equirect) are most of it. Remake: one sky texture set at 1024, the others as compressed KTX2; share one cube map.
6. **ROBOT BOSS: geometries leak** -- 40 robots added ~80 geometries at phone defaults (~400 desktop) and a CLEAR left them behind (robot pieces). Pool the pieces / dispose on clear.
7. **FLYERS: ~5 draws per flyer** for the first 10, then ~1-2 (the shadow distance). Merge the flyer body into one mesh + instancing for the swarm.
8. **WALKERS (cube golems) are already batched** (mech batch): ~0 draws per golem, ~2-4k tris each. This is the model to copy for the other enemy types.
9. **OCTO: ~0.5-1 draw each**, but its skinned material compiles on first spawn and its kill / drop core compile 3 more programs (see the compile list).
10. **FIRST-USE COMPILES (the weapons):** flame, water, MG, RPG, homing each compile 1-2 programs on their first shot -- the gun model's material, the projectile, the scorch / wet decals. Prewarm them (or draw the gun models once under the loader). Same for the enemy shadow / kill variants in the compile list.
11. **BUILDINGS: MESH = ~1 draw each in view (+ its shadow); INSTANCED = 1 draw for all 36.** Every block / prop that repeats should be instanced (one material + a per-instance tint / UV offset for variation).

## LATER PASSES (not this build)

- Make the bare base feel populated *inside* the budget: silhouettes (big / medium / small), shared textures with per-instance variation, instancing, far impostors.
- Then add systems back **one at a time**, each with its line on the sheet measured here before it ships.

## THE PROGRAM GATE + THE CITY'S PROGRAMS BY FEATURE (b2440 crash: progs 366 vs 250, died 84 s after jack-in)

`bash tools/check.sh --progs` (also in `--full`): boots the story city the way his phone does (iPhone 13, LOW by phone default). It **fails** when the programs at jack-in exceed the LOW loader budget (`10_update LDB.progs` = 250). The check uses the peak at jack-in and the count 15 s later, whichever is higher. `node tools/progfeat.mjs <label>` gives the same breakdown without failing: who **created** each live program (warm = the loader, draw / shadow = first use in play) and who still **uses** it. Output: `tools/progfeat_<label>.json`.

Headless b2440 (swiftshader; the program COUNT matches the phone's): **407-413 at jack-in, 363-365 at +15 s** (his phone: 366). Of the 363: 168 are used by one feature, 61 are shared, and **134 are used by nothing in the scene**.

| programs | feature (who created them) |
|---|---|
| 54 | **TITLE STAGE** (the select screen's hero / arms / pads / sprites): still live in play |
| 40 | **ENEMY prewarms** (walkers, flyers, mech, golem, wasp, octo, robots, helper robot, puck) |
| 26 | streets + street kit |
| 24 | loot / drops / canisters (lootDrop, pickWarm, dropGreen, dropCore) |
| 23 | sky / backdrop (night sky 00_core:329, far mountains :379, sun shafts :498, sky freighter, horizon, backdrop) |
| 21 | HER (GFROOT: body, gear, guns) |
| 15 | beat 1 (b1Sky, b1Add) |
| 13 | other scenes (post / PMREM / look quads) |
| 10 | **LOADER ZOO** (10_update PLOAD.zoo; 9 of 10 are used by nothing after the warm) |
| 9 | city bikes / truck / jet |
| 8 + 2 | **WORLD 1 kit warms in the CITY** (w1 kit warm, w1b warm, w1k warm) |
| 8 | goggles (10c) |
| 8 | beacons (05k) |
| 5 | hub slice |
| 97 | 73 smaller owners (Array.map 8, arrMake 3, shardOf 3, weather 3, barrels, scatter, ...) |

Where most of the 134 unused programs came from: the title stage 21, other scenes 11, the loader zoo 9, streetGrid 8, her body 8, `T` 5, lootDrop 5, w1 kit 3.

## MAIN VIEW: THE PER-SYSTEM BUDGET (Colin, Dec 21: "~15 FPS just running round the city -- make it light", ~60 fps of headroom under the 30 cap)

The table lives in **`tools/sysbudget.json`** (the source of truth; this section is its picture). Measure: `node tools/sysbudget.mjs <label> [--raw]`. Gate: **`bash tools/check.sh --sys`** (opt-in like `--progs`, also in `--full`, ~4 min).

**How it measures.** The headless run is an iPhone 13 at LOW (phone default) in the story city, on **the same fixed route as `tools/cityperf.mjs`**: 60 s of a 12 m/s lazy S down the streets, with a fight beat every 2.5 s (a spawn, a blast, a kill).
- Every **draw** is credited to its owner: the scene's top-level object (its name, else the function that added it), or a post pass for draws in other scenes; shadow draws are marked.
- Every **program** is credited to whoever first compiled it (the loader's warm or a first draw).
- Every **texture** is credited to the first material that holds it, using its GMEM bytes.
- Every **SYS timer** (the sysW-wrapped ticks) is credited by its name.
- Owners go into systems by the regex rules in the json.

Draws, tris, programs and texture MB are the phone's numbers. **JS ms are swiftshader's: compare them between runs, never against the phone.**

**Two numbers per system:**
- **TARGET** is the line we build to. Draws sum to **150** and tris to **~300k**, the main view's budget; programs sum under the LOW cap of 250.
- **CAP** is the **creep guard** the gate fails on: measured + 15% (JS: x1.3). It is **only ever lowered**. After a cut lands, run `node tools/sysbudget.mjs caps --set-caps`; raising one needs `--raise` and a reason in the commit.

The gate passes today, so it can't be ignored, and no new feature can grow a system past its cap without failing it.

**Agreed with the perf worker (Dec 21).** The targets stand as written. Sky 12 is realistic only after the shafts merge into one mesh and the backdrop layers into one mesh per material; the realistic range is 12-20. City 50 is plausible. The perf worker MERGES (same look, fewer draws); LEAN HIDES (the look changes, Colin's choice).

**Re-measured on b2467**, after the court pad batch (2461) and the additive single pass (2462), caps ratcheted down: **232 draws** (was 352) · 448k tris · 293 programs · 137 MB. Sky **26** (was 94), courtyard **15** (was 54), city 66, enemies 45, props 28, fx 24, post 10, landing 6 draws but 97k tris.

### The table (b2456, headless, before those cuts; value / TARGET; current caps in tools/sysbudget.json)

| system | what's in it | draws | ktris | programs | tex MB | JS ms* | biggest owners |
|---|---|---|---|---|---|---|---|
| **her** | body, gear, guns, wall-run fx | 2 / 6 | 14 / 30 | 20 / 20 | 9 / 12 | (no timer) | GFROOT |
| **city** | chunks, streets, blocks, shards, street kit, ground scatter | **63 / 50** | **163 / 120** | 38 / 30 | 20 / 20 | 8 | shardGrow 15, shardOf 12, put 5, slm kit 17, streetGrid 3; JS updateAppear 3.4 + updateChunks 3.1 |
| **hub / courtyard** | the staging courtyard, hub sump / spire | **54 / 10** | 1 / 5 | 2 / 4 | 0 / 2 | 0 | **crtPad 39 (every pad its own mesh)**, crtSign 6, hubSump 5 |
| **props** | loot, drops, barrels, beacons, bikes / truck / jet, drone, power orbs | 26 / 15 | 46 / 30 | **62 / 30** | 10 / 10 | 2.5 | dropCore 5-8, loot 5, beacon 3 |
| **enemies** | golems / walkers / mechs, flyers, octo, wasps, robots, hives, bots | **41 / 25** | 68 / 50 | 34 / 30 | 13 / 10 | 7.6 | spawnWasp 5, golem shadows 4, kasa 4, octo 3, bots 3 |
| **fx** | sparks, puffs, fire, trails, ribbons, streaks, blasts, rockets | **33 / 12** | 18 / 15 | 12 / 12 | 4 / 4 | 3.2 | skstreak 9, skdMesh 6, empty FX pools 3 each (drawn in every scene pass) |
| **debris** | debris families, chunk pieces | 4 / 4 | 11 / 10 | 2 / 3 | 0 / 2 | 1.0 | famDeb 4 |
| **landing / beat 1** | the city's first beat | **23 / 8** | **99 / 30** | 5 / 6 | 1 / 4 | 0 | b1Sky 15 draws, ~100k tris |
| **sky** | sky / pano, night sky, mountains, sun shafts, horizon, backdrop, sky life, weather | **94 / 12** | **65 / 15** | 27 / 15 | 14 / 40 | 3.7 | **sun shafts 42** (00_core:498), mountain / backdrop layers 19, night sky 13, far mountains 6 |
| **post** | the look's scene passes, bloom, hero / ink passes, screen targets | 11 / 8 | 0 / 0 | 13 / 15 | ~14 / 15 | 22 (lookRender) | other-scene quads |
| **ui** | title-stage leftovers, goggles, HUD 3D | 0 / 0 | 0 / 0 | **59 / 10** | 0 / 2 | 0 | the select stage's programs stay live in play |
| **other** | no rule names it yet; unheld textures | 0 / 0 | 0 / 0 | 15 / 15 | **~52 / 6** | 0.3 | textures no live material holds (sky sheets 512 x 169, 506 x 506, the 768 x 1024 card, ...) |
| **TOTAL** | | **352 / 150** | **484 / 300** | **289 / 250** | **136 / 120** | 49 | |

\* JS ms: swiftshader, per frame, SYS timers overlap (nested calls count twice): relative only. `updatePlayer` / input / audio have no SYS timer, so "her" shows none.

**Where the 200 draws come from** (to reach 150 from 352): the sky (-82: merge the 7 sun-shaft cards into one, the mountain / backdrop layers into one or two), the courtyard (-44: its pads in one instanced mesh, the signs in one), fx (-21: hide the empty pools, keep them out of the extra scene passes), enemies (-16: shadows past ~15 m off, instanced parts), landing (-15), city (-13).

### THE RULE FOR EVERY WORKER ADDING CONTENT

1. Name your new objects (a `.name`, or add them from a named function), and add their owner names / timer names to your system's rules in `tools/sysbudget.json`. Anything unnamed lands in **other**, and other's lines are near zero.
2. Run `node tools/sysbudget.mjs <label>` before and after, and put **your system's line** in the build report: draws, ktris, programs, tex MB, JS ms, with the delta vs before.
3. `bash tools/check.sh --sys` must pass. A new feature fits **inside its system's cap**, by cutting something else in that system if it has to. Raising a cap needs the orchestrator's OK and a reason in the commit.
4. When a cut lands, lower the caps: `node tools/sysbudget.mjs caps --set-caps`.

## LEAN: the structure-and-logic baseline (Colin, Dec 21: "strip everything except the structure and logic, then introduce one thing at a time")

A switch on the REAL game (`src/12y_lean.js`), not a copy: **perf PERFORMANCE > LEAN: ON / OFF** (`jax.leanbase`, default OFF; reload to apply). LEAN ON keeps the story city's structure and logic: the streets, blocks and buildings, her, the controls, enemies, the core loop. **Every frill is held OFF.** Each frill is one row: **LEAN > ADD: <frill> ON / OFF**, live, no reload, so he can switch them back one at a time. The **BUDGET chip** (fps / ms / draws / tris / programs / compiles in play / tex / geos) shows in the game whenever LEAN is on.

How LEAN holds a frill without breaking it:
- **Objects:** a held frill's objects are only skipped by the render. Their own `.visible` is saved before each `lookRender` and put back after it, so their systems keep their state and adding a frill back is instant.
- **Settings:** the frills that are settings (post extras, shadows, sky life, weather, cloth, fog) are held from LOAD, before the loader's warm-up, so the warm compiles the lean variants. Shadows and the post extras use a **gated property**: anyone's write (the perf panel, HOT SHADOWS) is kept as his wanted value, and LEAN reads "off" until he adds the frill.
- **Why this matters (measured, b2459):** an earlier try that turned post / shadows off after the warm recompiled every material in play (97 compiles, 416 programs). One that turned `KL.on` off drew straight to the screen and compiled a second, tone-mapped set of everything (414 programs).
- **Now: LEAN = 302 programs at the loader fade, 260 steady, 0 compiles in play** (the full game on the same build: 305 / 264). The hero hi-res pass stays on: its 'off' (10 HIRES) also moves her back to layer 0, and gating its knob alone drew her nowhere. Adding a frill back in play compiles its variants then (shadows +36): that's the price of a measuring tool.

**The ticks of the hidden frills mostly still run.** LEAN cuts draws and GPU first; a frill's JS goes in a later pass, one system at a time.

### LEAN COST TABLE (b2460 headless, iPhone 13 LOW, `node tools/leanshot.mjs <label> [--shots]`)

She stands at ONE spot 120 m down cityperf's route (a 10 s chunk settle, then no streaming), 3 camera yaws per segment, no enemies. Each frill is measured alone, between two LEAN segments, and its cost = it minus their mean (the 14 LEAN segments agree to 134-141 draws). Draws and tris are the phone's numbers; ms are swiftshader's (relative only).

**LEAN alone: ~155 draws · ~160k tris** (with the hero hi-res pass, which LEAN keeps). **LEAN + ALL: ~275 draws · ~238k tris** (the frills interact: post multiplies the others). The rows below come from the b2460 run with the hero pass held; the POST row is re-measured without it.

| frill (row) | +draws | +ktris | programs it compiles when added | note |
|---|---|---|---|---|
| POST EXTRAS (ink mask pass, FXAA) | **+16** | +7 | 6 | the ink mask pass redraws the scene |
| FAR BACKDROP (mountains, horizon, backdrop layers, bluffs) | **+15** | +16 | 0 | |
| SUN SHAFTS (7 cards) | **+14** | 0 | 0 | 7 double-sided cards |
| NIGHT SKY (stars, moon, aurora) | **+13** | +17 | 0 | drawn by day too |
| FX EXTRAS (skate streaks + dust, saber trail, sword ribbon) | +8 | 0 | 0 | |
| GRASS / GROUND SCATTER | +4 | +13 | 0 | |
| SHADOWS | +3 | +8 | **36** | + the shadow pass's GPU fill (ms +20 even headless) |
| CLOUDS, SKY LIFE, SKY TRAFFIC, SHIPS, FREIGHTER | +2 | +7 | 0 | |
| LANDING / BEAT 1 SET DRESSING | +2* | +2* | 0 | *by the spawn: 23 draws / ~100k tris (sysbudget, before 2457's lean pass) |
| WEATHER + PUDDLES | +2 | +1 | 3 | while CLEAR, only the puddles |
| FOG EXTRAS (atmos fog) | 0 | 0 | 0 | uniforms only: GPU fill, not draws |
| LIVE CLOTH + HAIR (her) | 0 | 0 | 0 | JS only |
| CITY KIT + COURTYARD DRESSING | 0* | 0* | 0 | *out of view at this spot; by the spawn the courtyard is ~48 draws (sysbudget) |

\* Spot-dependent. Next pass: a second spot at the spawn / courtyard.

**What LEAN still costs is the city's STRUCTURE**: 139 draws at this spot, ~150-160 on the route. The structure is the next budget line (streetGrid ~28 draws, shards ~38: one material per street / shard family -> merge).

## BLOCKOUT / LOGIC VIEW (Colin, Dec 21: "switches to turn the heavy stuff off ... so we can walk through logics and blockouts live")

**Perf > BLOCKOUT VIEW** (its own section, `src/12y_blockout.js`): one MASTER and five live switches, saved (`jax.blk`), no reload. It is not a parallel system: it holds LEAN's rows (a LEAN row is held when LEAN holds it OR the blockout asks), flips NO ROBOTS (`NOROB.on`) live, and shows the BUDGET chip.

| switch | what it holds |
|---|---|
| ENEMIES OFF | `NOROB.on` (no spawns), the ambient spawners quiet, live enemies killed (again every 1 s: the octo's homes skip NOROB), hives / gawkers / hub NPCs / bot players not drawn, hub NPCs off |
| FX OFF | LEAN's post extras, fx extras, weather, sky life + clouds, sun shafts; plus the particle pools (puffs, sparks, flame, debris) and decals |
| DRESSING OFF | LEAN's city kit + courtyard, landing dressing, ground scatter; plus signs, neon, lamps, banners, plants, cables, vines, posters. The structure stays. |
| FLAT MATERIALS | clay by type: **walkable** grey, **wall** dark grey, **breakable** tan, **water** blue, **hole** red, **pad** green. Swapped only around the render (each mesh's own material put back), so nothing leaks when a chunk frees its meshes. Her, the sky and custom-shader meshes keep their own look. First switch-on compiles ~10 programs. |
| LOGIC OVERLAY | one line draw on top: manhole holes (red), tunnel air boxes (cyan), each run's hole-to-hole link (white), encounter areas (orange), spawns (magenta), pads + a line to where they send her (green), exits (yellow) |

**For any system with logic to show** (the sewers, World 1, sandboxes): `LOGIC.provide('name', () => [tags])`, or `userData.logic = 'pad' | 'exit' | 'hole' | 'spawn'` (+ `userData.logicTo`) on a top-level object. Tag shapes are in the file's header. Built in: the 01b underground (`UG.holes` / `UG.air`), `ENC.list`, `SL.pads`, the city spawn.

Measured (b2468 + this part, headless iPhone 13 LOW, she stands still; `node tools/blkshot.mjs <label> [--sb=sewer]`):

| | city normal | city blockout | + flat | + overlay | sewer normal | sewer blockout + flat + overlay |
|---|---|---|---|---|---|---|
| draws | 207 | 202 | 199 | 191 | 193 | 149 |
| ktris | 368 | 254 | 252 | 223 | 299 | 221 |

In the city at the spawn, the blockout cuts tris more than draws: most remaining draws are structure. **`?sb=tunnel` builds no holes today** (UG.holes 0 there; the sewer sandbox has them), so its overlay shows only the spawn.

## MATRICES ONCE A FRAME (the fresh-eyes frame audit, Dec 22)

`node tools/frameaudit.mjs <label> [--secs=30] [--fight] [--uploads] [--ab --out=<dir>]` follows one city frame: every `renderer.render` (target, draws, tris), the shadow passes, the whole-scene matrix walks, side rAF loops + timers, layout reads, a CPU profile and an allocation profile. `--ab` draws the same instant with the switch below OFF / ON and compares the pixels. Its ms are Chrome's on a server: shares, not the phone's.

three re-computes every object's matrices at the start of each `render(scene)`; the look draws the scene 2-3 times a frame. The later passes now reuse the first one's (look.js `passAgain`). Perf PERFORMANCE: MATRICES ONCE A FRAME (`jax.mwonce`). `KL.mwHold` (12h) keeps the old way in the hub, dives, launcher flights and the planet, which pose things from inside a render. **Any new hook that moves an object inside `scene.onBeforeRender` must either call `updateMatrixWorld(true)` on it or be added to `KL.mwHold`.**

| headless, LOW, city | before | after |
|---|---|---|
| whole-scene walks a frame (~3,700 objects each) | 2.49 | 1 |
| JS ms a frame in those walks (separate runs) | 5.77 | 1.91 |
| JS ms for one look frame, all passes on (same instant, median of 30) | 5.7 | 3.8 |
| pixels that differ (same instant, 844 x 390) | -- | 0 |

## A sandbox on its own (SBISO, Dec 22)

A sandbox that floats names itself in `SBISO.list` (src/00_core.js). Then the city under it is not built, streamed, ticked or spawned, and the hub's hand-made pieces leave the
scene before the loader warms anything (src/12zz_sbiso.js). Switch: perf PERFORMANCE > SANDBOX ALONE (`jax.sbiso`, next load). `JAX.cityState()` says what of the city exists.
Colin, Dec 23: "falling through the floor, there's an entire city being built under the sandbox." Fourteen more float alone since then: arena, armlab, cuberace, world1, w1parts, w1props, w1street, cubebase,
cubepaint, puzzles, voxel, board, ckit, zone=cube, dummy. `SBISO.city` names those that stand IN the city: they use its streets, its ground or its chunk builder.
**Every sandbox is in one of the two; `tools/check.sh` fails if not.**
- Built low but far out (the stadium, World 1's kits): only the hub's own square (220 m each way) is cleared.
- Off the edge: the street plane (y 0) is still a floor, now one nobody can see. On foot down there she goes back to where she first stood (`sbIsoKeep`, `JAX.sbiso().back`), if the sandbox was not quicker.
- `jet`, `robot`, `puck`, `rubik`, `cubehive`, `w1tiers`, `beacon` ... are set down in the hub's street itself. To take the city from them they need a pad of their own first. `construct` opens the city from inside
  its page. `chamber` is the title's set: START leads into the city.
- World 1 dropped her in the city street, not on its sector: `W1.sky` meant "METRO's sky mode" and also held the star dome. The dome is `W1.dome` now.
The drive lot and the road kit are now built under the loader (they used to wait until it was gone: the camera was seen in the city, then flying up).

Measured with `node tools/sbprobe.mjs drive,horde,workshop` (headless: counts are real, ms are shares, never the phone's), city OFF <- ON:

| sandbox | draws | k tris | scene objects | geometries | textures MB | programs | script ms / frame |
|---|---|---|---|---|---|---|---|
| drive | 190 <- 210 | 356 <- 376 | 1077 <- 3649 | 164 <- 499 | 131 <- 151 | 232 <- 295 | 17.2 <- 29.1 |
| roads | 182 <- 200 | 288 <- 310 | 1121 <- 3364 | 146 <- 471 | 127 <- 150 | 231 <- 290 | not paired |
| horde | 75 <- 106 | 112 <- 170 | 955 <- 3261 | 260 <- 301 | 115 <- 125 | 215 <- 239 | 11.7 <- 17.8 |
| workshop | 100 <- 112 | 89 <- 110 | 1133 <- 3441 | 283 <- 307 | 124 <- 130 | 223 <- 237 | 10.1 <- 11.7 |

### What nobody can see: tools/hidden.mjs

`node tools/hidden.mjs arena,city,menu [--v] [--walk] [--iso | --city] [--cpu]`: about 100 s a page, one page at a time. It turns the view once round with an occlusion query on every draw. One line a page:

- **no pixel** (in the menus it waits for the title's warm-up, which draws everything on purpose): went to the GPU and never showed a pixel in that turn (`empty` = a draw of 0 triangles). It is measured from one spot: a thing behind a wall counts too, so read the names (`--v`) before taking anything out.
- **below**: its top more than 60 m under her, no pixel. **tex unseen**: on the GPU, used by nothing that showed (pickups and guns waiting for their turn are in there too).
- **CITY**: what `JAX.cityState()` finds, hives, colliders, and what stands over 150 m away. `--iso` / `--city`: the page as if it were / were not on the list. `--walk`: walk, jump, off the edge, back?

Dec 23, `now <- before` for the sandboxes that joined the list. iPhone 13 upright, LOW, headless software drawing: draws, triangles and MB are what a phone gets too, the ms are this machine's script time (good for comparing two rows, not a phone's frame time).

| page | draws | k tris | texture MB | script ms a frame | things in the world | k tris standing 60 m+ below, never seen (before) |
|---|---|---|---|---|---|---|
| arena | 92 <- 108 | 177.3 <- 227.1 | 128 <- 135 | 12.3 <- 14.0 | 1459 <- 2411 | 0 |
| armlab * | 89 <- 187 | 79 <- 239.8 | 118 <- 137 | 11.7 <- 19.4 | 1301 <- 3571 | 0 |
| world1 * | 123 <- 212 | 149.4 <- 251.3 | 122 <- 138 | 14.0 <- 23.7 | 1516 <- 3747 | 0 |
| w1parts | 79 <- 103 | 55.1 <- 129.8 | 117 <- 120 | 10.6 <- 16.2 | 1473 <- 3516 | 398 |
| w1props | 115 <- 121 | 137.5 <- 169.2 | 114 <- 118 | 10.7 <- 10.8 | 1581 <- 2427 | 0 |
| w1street | 71 <- 194 | 47.1 <- 186.2 | 119 <- 131 | 9.6 <- 21.0 | 1420 <- 3542 | 0 |
| cubebase | 86 <- 95 | 149.9 <- 172.9 | 125 <- 128 | 11.3 <- 12.8 | 1396 <- 2467 | 344 |
| cubepaint | 89 <- 101 | 160.6 <- 184.8 | 124 <- 128 | 10.5 <- 13.0 | 1398 <- 2463 | 344 |
| puzzles | 117 <- 129 | 99.7 <- 125.5 | 126 <- 131 | 11.4 <- 16.4 | 1538 <- 3102 | 346 |
| zone=cube | 98 <- 118 | 116.5 <- 157.8 | 131 <- 134 | 12.8 <- 18.6 | 1713 <- 3303 | 488 |
| voxel | 78 <- 100 | 73.9 <- 128.3 | 119 <- 123 | 12.4 <- 20.9 | 1338 <- 3583 | 393 |
| board | 71 <- 94 | 207.7 <- 259.3 | 121 <- 136 | 9.8 <- 11.9 | 1254 <- 2255 | 0 |
| ckit | 92 <- 98 | 74.7 <- 106.4 | 112 <- 115 | 9.5 <- 12.4 | 1423 <- 2269 | 0 |

\* Before, these two started her in the city street by mistake, so their "before" is the street's picture: World 1's star dome took the name of its sky object, and the arm lab was built after she was placed.

### Work nobody sees, on every page (src/12zzzz_unseen.js, Dec 23)

- **Empty pools**: a pool with nothing in it (draw range or instance count 0) is not sent to the GPU, 15 draws a frame in the city. Each still goes through once every 2 s, so its program stays built. Not in the menus or under the play loader. Perf PERFORMANCE: EMPTY POOLS (`jax.emptypools`), debug `JAX.unseen`.
- **Arm cables**: 7,392 triangles, drawn with no arm in the world. Hidden then; back under the play loader. IDLE ARM CABLES (`jax.idlearm`). A chamber screen has arms, so they are still drawn there.
- **Arrival platform**: over 40 m away AND outside the picture its mesh is not skinned; its clock runs on. ARRIVAL RESTS (`jax.arrrest`).
- **Off the picture, not drawn**: the octo (4.3k triangles), jet pickups (2.3k each), the robots' link rods (2 x 1.4k), the hero wheel's side holograms past the screen's side. Their balls were measured against the posed mesh: a reaching octo fills 70 % of its ball at most.
- Left alone on purpose: the city built behind the title (PLAY needs it at once), textures waiting on the GPU (40 to 60 MB; freeing and loading again crashes iPhones), side holograms that LOOK hidden (four of the eight do show between the chamber's struts, and others come round when the wheel turns).

`now <- before`, same machine and settings as above. The script ms did NOT change: switching it all on and off inside one run gave 13.1 ms on, 13.0 off (cube track) and 16.0 on, 15.8 off (drive lot), so the differences in that column are noise. The triangles move with the enemies.

| page | draws | k tris | draws without a pixel | texture MB | script ms |
|---|---|---|---|---|---|
| START screen | 128 <- 136 | 117 <- 117.3 | 38.8 <- 46.4 | 52 <- 53 | 36.8 <- 35.7 |
| hero wheel | 129 <- 138 | 117.1 <- 117.4 | 38.5 <- 44 | 52 <- 53 | 26.3 <- 30.0 |
| ring menu | 169 <- 177 | 123.2 <- 123.3 | 43.5 <- 53 | 54 <- 54 | 26.6 <- 27.7 |
| city, LOW | 149 <- 162 | 229.2 <- 240.4 | 45.7 <- 59 | 144 <- 143 | 22.8 <- 23.2 |
| night alley | 84 <- 95 | 106 <- 106 | 39.8 <- 51.2 | 160 <- 159 | 13.7 <- 18.2 |
| street | 98 <- 111 | 137.1 <- 140.8 | 26 <- 38 | 154 <- 154 | 21.2 <- 22.6 |
| fun track | 122 <- 122 | 147.5 <- 147.3 | 21.2 <- 19.8 | 136 <- 136 | 29.2 <- 28.6 |
| drive lot | 114 <- 126 | 155.1 <- 154.8 | 26.9 <- 38.3 | 141 <- 141 | 33.5 <- 25.4 |
| cube track | 67 <- 83 | 184.5 <- 183.5 | 13.3 <- 29.8 | 136 <- 136 | 14.9 <- 11.5 |
