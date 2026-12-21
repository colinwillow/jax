# SEWERS: a main system of the world (PLAN, for Colin to approve; nothing built yet)

His go (Dec 21): "a long time ago we started working on a sewer system. I think we need to pick that back up and make it highly complex, one of the main aspects of the world and the dynamics of the game."
His vibe (Dec 8): a little hole in the street leads to a whole hidden world. Arches, very cool lighting, HOMEY, as if someone lives there. Warm local lights in the dark. Go down in one place, pop up somewhere else.

Sketches (top down): `images/feedback/sewer_plan_1_network.png`, `sewer_plan_2_first_descent.png`, `sewer_plan_3_junction.png`.

## What exists
- `01b_under.js` (build 958, `docs/TUNNELS.md`): the real subsurface under the street grid. Holes in the ground and road shaders, `ugHole` / `ugAir` / `ugFloor`, breakable manhole plugs, and a run planner keyed to chunks.
- `01c_sewer.js` (build 1486, `?sb=sewer`): one authored section. A manhole drop of 13 m, 64 m of arched tunnel with a water channel, a junction chamber with the lived-in pocket and the crystal, an aimed exit pad 80 m away, the sewer camera, and lamp light in its own shader. 6 draws.

## His answers (Dec 21)
1. The hives from below are **not** the main reason. The sewers are a complex part of the city with **many** reasons to go down: routes, hideouts, secrets, loot, enemies, puzzles, shortcuts. The roots below are one of those reasons.
2. It is basically an **entire level under the city**, not a few rooms.
3. Lamps: **both** cyan and warm. Cyan is the enemy's or the construct's, warm is the people's (the hideouts).
4. Start with the **kit pieces**, built on the two sandboxes we already have (`?sb=sewer` 01c, `?sb=tunnel` 01b). No third one. Fix the tunnel bug as part of it.

## The big idea: the city has two layers
Above is the machine's city: hives, screens, gawkers, cyan. Below is a whole second level of the city: its wiring, its hideouts, its secret roads. You go down for many reasons:
- **Routes and shortcuts:** in here, out there, behind a hive.
- **Hideouts:** the warm, lived-in pockets (the Burrow).
- **Secrets and loot:** galleries up a wall-run face, dead ends, stashes.
- **Enemies:** the horde in the tunnels; spiders on the ceilings later.
- **Puzzles:** flood gates, valves.
- **The roots:** the machine's cables down to its hives.

The three below are the big systems, not the only reason.

1. **THE ROOTS (one reason among many).**
   - Every hive above already has cables that "elbow down into the ground" (HIVES.md). The goggles' wires already run under the streets (`gogRoute`, y −1.4).
   - Below, those cables become fat cyan trunks along the arch ceiling. Each one ends at a ROOT node in a chamber under its hive.
   - Kill the root and the hive above goes dark: its shield drops and it stops spawning. Then you go up through the nearest manhole and finish it.
   - The kill method is the PLANT BOMB: vines burst out of the root, the cable dies, and that stretch of tunnel turns green. It is the World 1 "back to nature" reward, seen underground.
   - Some cables also feed the gawkers' SCREENS. Cut a feed cable and a whole block of screens goes dark above.
2. **THE BURROW (home).**
   - The lived-in pocket grows into the home of the pink side: string lights, a couch, a resident who talks, a chalk map board of the network, heal and a stash, music from the boombox.
   - It is a safe CALM beat. Pink and warm light always means safe down here.
   - It grows as you play. Gawkers you wake up above (by killing their screens) walk off to a manhole and turn up later in the Burrow pockets. More people means more lights, more stalls and more shortcuts opened.
3. **THE NETWORK (shortcuts and ambushes).**
   - TRUNKS (big arches with water) run under the avenues, BRANCHES (small tunnels) run under the side streets, and a CHAMBER sits under each junction. OUTLETS are storm drains that open to the canal or the city edge.
   - Go down in one place and pop up 100 m away behind a hive. You come up from below, so you get the first shot.
   - Speed down there: a GRIND PIPE runs along the trunk wall (the 07c rail ride). The fastest way across town is under it.

Picked to support those three, kept small:
- **LIGHTS OUT (stealth).** The machine's lamps down here are cyan, the people's are warm. Shoot a cyan lamp out (the night alley's shoot-out lamps). Enemies only spot you in light. This is how you take a root room.
- **WATER (one puzzle type).** A flood GATE in some chambers. Drain a flooded branch to open it, or flood a tunnel to wash the horde out. One gate per chamber at most.
- **ENEMIES.** The HORDE (`?sb=horde`) in the root rooms and branches, where the tunnels make chokepoints. Spiders on the ceilings come later.

Left out for now: food and water supply (folded into the screen feed), mutants (the horde covers it), and digging anywhere.

## From her eye, beat by beat (the first time down, about 60–70 s; sketch 2)
1. **The tell (CALM, ~5 s).** In the street, one manhole grate glows warm from below, with steam rising through it. It is the only warm light on a cyan street.
2. **The drop (~5 s).** Shoot or stomp the plug and fall 13 m. The camera follows her down the shaft. Then the splash and the high landing. The city noise cuts to drips and echo.
3. **The first tunnel (TRAVERSE, ~10 s).** Arches, bulkhead lamps every 8 m, the water running beside her. At the far end, warm string lights pull her forward.
4. **The pipe (TRAVERSE, ~10 s).** A pipe on the wall: hop on and grind it down the trunk, sparks, the lamps flicking past. A fat cyan cable comes down through the ceiling and runs along the arch beside her.
5. **The Burrow (CALM, ~15 s).** A chamber with a rug, a couch and a shack with a lit door. A resident waves: "they feed the hive from down here." The map board shows the network. Heal.
6. **The root (FIGHT + PUZZLE, ~20 s).** Follow the cyan cable down a branch into a cold, cyan-lit room. The root pulses and 3 horde guard it. Shoot out the cyan lamps and they lose her in the dark. Plant bomb the root: vines burst, the cable dies down its whole length, the room goes green.
7. **The way up (~5 s).** Chevrons on the floor lead to an aimed pad. It launches her up a hole onto the street right beside the hive. The hive is dark and its shield is down. Ambush.

Rhythm: CALM, TRAVERSE, CALM, FIGHT, then up. There are never two fights in a row.

## Built from our Lego set
- The sewer section (01c): stone panels, ribs, the water shader, the lamp shader, the camera, the pads. It is cut into KIT PIECES: straight trunk, branch, bend, T, cross chamber, drop shaft, outlet.
- The subsurface core (01b): holes, air boxes, floors, the planner on the street grid.
- The night alley (12x): lamps you shoot out (ray against the lamp head, flicker, pop), rain cones under the open holes, wet streak reflections on the walkway floor.
- The hives (05d) + the goggles' wire table (10c `gogLink`): the cables down to the roots.
- The plant bomb + the 12m nature look: the root kill and the tunnel going green.
- The gawkers (12z): screens, wake-ups, residents (the same body, standing up straight).
- The horde (`?sb=horde`): the root guards.
- The grind (07c): the wall pipe.
- The camera handoff + pads (hubPad): ways up.

## Perf: it must be cheap
- **Stream by section.** A section is a kit piece on one 32 m chunk. It is built with its chunk and freed with it. Only sections within about one chunk of her are built.
- **Shared draws.** All loaded sections share ONE set of instanced meshes (stone, floor, trim, props, glow, water). The draw count stays at about 6 however many sections are loaded; only instance ranges change as sections stream.
- **Shown only when it matters.** Nothing is drawn above ground unless the camera is within about 16 m of an open hole, or the goggles are up (outline only). Below ground the city above is culled by the camera pitch and the ceiling mass (the TUNNELS §7 trick).
- **Per pass.** The sewer meshes get real bounds (not `frustumCulled = false`), so the extra look passes don't draw them three times.
- **Light.** The 12 nearest lamps as uniforms (the existing shader), with no scene lights and no recompiles. Every program is compiled at build.
- **Collision.** Per-section box lists asked only near her, not pushed into the global STATIC list.
- **Targets per frame underground:** ≤ 8 draws for the sewer, ≤ 60k tris, 0 programs compiled in play. Checked with `tools/cityperf.mjs` and a sewer route.
- **Switches** (perf panel): WORLD > SEWERS > NETWORK / GRIND PIPE / ROOTS / LIGHTS OUT / WATER / BURROW. LOOK keeps SEWER LAMPS / DARK / CAM. The story city stays unchanged until SEWERS: CITY is switched on.

## Logic tags (for the budget worker's BLOCKOUT / LOGIC VIEW, `src/12y_blockout.js`)
Agreed Dec 21: we use the budget worker's format.
- The 01b underground is already drawn by the view with no work from us: `UG.holes`, `UG.air`, and the links between a run's two holes. The sewer pushes its holes and air boxes into those, so the existing section already shows.
- Everything else comes from a provider in the sewer part: `if (typeof LOGIC !== 'undefined') LOGIC.provide('sewer', () => [ ...tags ])`. It is called from a `setTimeout` and returns tags in world metres:
  - `{ k: 'hole', x0, z0, x1, z1, y }`
  - `{ k: 'air', min, max }`
  - `{ k: 'exit' | 'pad' | 'spawn', p, to }`
  - `{ k: 'link', a, b }` (manhole to tunnel, tunnel to junction, root to its hive)
  - `{ k: 'enc', c: [x, z], r, y }` (root rooms)
- Valves, gates, roots and the Burrow go under their own `k` (`valve`, `gate`, `root`, `burrow`). Unknown kinds draw white until the view gives them colours. An optional `state: 'shut' | 'dead'` draws dimmer.
- The provider is called every 1 s while the overlay is on: return only what is loaded. No version counter.
- Mesh names for the flat clay view: `sewer floor`, `sewer water`, `sewer pad`. `userData.noFlat` only on glow / light cards. Dressing is named to match DRESSING OFF (lamps, cables, vines, plants, signs, neon, clutter), so it hides with the rest.

## Known bug, to fix in slice 1: `?sb=tunnel` builds no manholes (found by the blockout worker, Dec 21)
Probe (headless, after jack-in + 8 s): `UG.on` true, `UG.holes` 0, `UG.air` 0, 11 chunks loaded, none in column cx 0.
`ugStart` picked a run from the PLAN: ax z, line −16, segments cz −4..−2, so chunks (0, −4..−2). Those chunks never load (none of column 0 is in `chunks`), so `ugChunk` never builds the run and she stands beside a manhole that isn't there.
Likely cause: the plan search in `ugRun` / `ugStart` doesn't skip the chunks the hub / spawn area owns (TUNNELS §5 says no tunnels under THE PLUS hub strips).
Fix: `ugRunRaw` rejects segments on chunks that are never generated. Then `ugStart` only picks runs whose chunks will exist, and it falls back to the first hole that gets built.

## Order of builds (one slice ≈ 10 s of play, refined until he signs off)
1. **KIT.** Fix the `?sb=tunnel` manholes (above). Cut 01c into kit pieces placed from a list. `?sb=sewer` looks the same at the same 6 draws. Frames before and after.
2. **THE TELL + DROP (beats 1–2).** The warm glowing grate, steam, the fall cam, the splash, the sound cut.
3. **THE PIPE (beat 4).** The grind pipe along the trunk wall.
4. **A SMALL NETWORK (`?sb=sewernet`).** A 3 × 3 block patch: one trunk, 2 chambers, a branch, 4 manholes, streamed by section. Top-down map frame + perf numbers.
5. **THE ROOT (beat 6).** A hive above, its cable down, the root room, plant bomb it, the hive goes dark.
6. **LIGHTS OUT.** Cyan lamps you shoot out; the horde sees her only in light.
7. **THE BURROW (beat 5).** The resident, the map board, heal and stash.
8. **WATER.** One flood gate.
9. **WAKE-UPS.** Freed gawkers move in below.
10. **INTO THE CITY.** The network under the story city behind SEWERS: CITY, with a phone perf pass.

## Slice 1 as built: THE KIT (`src/01d_sewkit.js`, `?sb=sewer`)
- **The grid.** A tile is 16 m with its centre at (16 i, 16 j), so every street line and chunk centre is a tile centre. Sides: N = −z, S = +z, E = +x, W = −x.
- **The pieces,** made from 01c's own parts (stone panels on the arch profile, ribs + neon, walkway tiles + curbs, the water shader, the bulkhead lamps, the plug, the drop, the aimed pad):
  - **straight:** 16 m of the 10 m arch.
  - **room:** a 12 × 12 m junction with an arch mouth on each open side (bend = 2 sides, T = 3, cross = 4). The channel comes in from every mouth to a basin.
  - **shaft:** a room with the manhole: the plug, the 13 m column, the exit pad + chevrons.
  - **chamber:** 2 × 2 tiles, 28 m inside, up to 8 mouths, 4 pillars, a basin.
  - **ledge:** water wall to wall, chest deep, a ledge on brackets along one wall.
  - **grate:** barred grate in the crown up to the street (stand on it), a cold light down, a floor grate across the channel.
  - **wallrun:** a room with a gallery 6 m up. Its flat faces, marked with hazard stripes + up-chevrons, are the ladder-free way up.
  - **lamps:** warm (bulkhead, string lights, candle niche, work lamp, fungus) and cyan (bulkhead, neon strip with sensor eyes).
- **A side nobody joins** ends in a capped stub, so any piece also stands on its own.
- **THE RUN:** 17 pieces joined, starting under THE PLUS's east arm (a manhole at (32, 0), a grate at (64, 0)) and coming back up at (0, 32). It goes: drop in, first tunnel, grate, T, ledge, bend, machine stretch (cyan), chamber, plus the T's branch: wall-run, cross, the homey stretch (warm), a dead end, 4 straights, way up.
- **THE GALLERY:** every piece on its own, in a row under z = 160. It is off by default (SEWER KIT: GALLERY, or `?sb=sewer&kit=gallery`).
- **Cost:**
  - **Draws:** no draws of its own. Everything goes into the sewer's 6 shared draws (same materials, same programs), plus a kit pad on each live shaft.
  - **Triangles:** SEWER LIGHT GEOMETRY (default on) makes the shared bases 18 / 18 / 12 tris instead of the chamfered box's ~60. A panel is only ever seen from the tunnel side.
- **Logic tags:** each piece, the links between joined pieces, and the wall-run faces, via `LOGIC.provide('sewer')`. Holes and air go in UG.holes / UG.air, pads in SL.pads.
- **Perf panel, WORLD 1 / SEWERS:** SEWER KIT: RUN, SEWER KIT: GALLERY, SEWER LIGHT GEOMETRY (reload), SEWER KIT: GO TO (puts her in each piece).
- **Measured** (headless iPhone 13, LOW):
  - **Draws:** the sewer stays at 6 draws (the original section + the run + the gallery all in them). 0 programs compiled for it in play.
  - **Triangles, original section + the run:** 90k with LIGHT GEOMETRY, 258k without. With the gallery: 153k (it was 444k before LIGHT).
  - **What's still over the 60k target:** every piece is drawn wherever she is. The fix is the next perf step: STREAM BY SECTION, drawing only the pieces near her.
  - **The frame's total draws underground, 90–240:** the city above is still drawn. Culling it while she's below is also a later perf step.
- **Frames:** `node tools/sewkitshot.mjs <label> [--kit=gallery] [--map=1]`.
- **The tunnel bug, fixed:** `ugRunRaw` rejects a segment whose building chunk is one of THE PLUS's strip chunks, because those are never generated.

## Questions for him
1. Is the ROOT (kill the hive from below with a plant bomb) the right main reason to go down?
2. Should the Burrow be one big home, or small pockets spread out that grow?
3. Are the down-there lamps right: cyan = the machine's (shoot them out), warm = the people's?
4. Should slice 1 (the kit, same look) come first, or should we start at slice 2 (the tell + the drop), which you can feel right away?
