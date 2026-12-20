# CITY: METRO -- districts + a sky section (PLAN, Dec 20 2026, step 1, nothing built)

Colin, after falling off a World 1 sandbox into the city: "holy shit, there's a whole earth down here ... we have a pretty well developed city.
Keep developing the city: urban areas, an underground area, a race track or highway system, a city centre."
The shape is a Metroidvania:
- you jack in and explore while the city lays itself out;
- you SEE a whole floating section in the sky (several platforms, a ball, connective pieces, like World 1's propeller);
- you drive, fly or skate over, can't reach it, spot a LAUNCHER, climb a building to it, and it fires you up to the section's start.

Map sketch: `images/metro/metro_plan.png` (1 px = 1 m, N up, the hub at (0, 0), with an elevation of the launch route on the right).

## Where it lives

- **A separate city mode, `?sb=metro`** (SANDBOXES / DEV PLACES row "CITY: METRO"). It uses the same copy-and-swap as CITY 2:
  - a copy of the chunk generator takes the `genChunkG` binding only under `?sb=metro`;
  - the story city (`01_world`, `02_mega`) stays byte-for-byte.
- **Every district reuses what exists:**
  - the story city's generator for towers and blocks;
  - the CITY 2 tile registry (13 tiles) as each district's lot pool;
  - the jump kit, rails, vert walls, skyways and tunnels;
  - World 1's sector builder for the sky.
- Breakable blocks everywhere, as now.

## The districts (one page)

| district | where (m) | size | what makes it distinct | its lot pool (CITY 2 tiles + the city generator) | verbs | landmark | enemies |
|---|---|---|---|---|---|---|---|
| **CITY CENTRE** | the hub, \|x\|,\|z\| < 176 | 11 x 11 chunks | the densest, tallest blocks round the hub plaza and its 4 avenues; the jack-in courtyard on its N edge | the city generator in SKYLINE mode (cityBlock, maxT 6+), OUTPOST, TOWER | wall-run, roof to roof, the avenues | the hub plaza + its towers | golems at street level, wasps high |
| **SKYLINE** | north, z -560..-256 | 14 x 10 | tower canyons, narrow gaps, sky rails tower to tower | the city generator (tall), TOWER, ROPE | wall-run chains, rails, jet | the tallest crowned tower | snipers / wasps |
| **SKATE YARD** | east, x 256..560 | 10 x 14 | wide open lots, lines to ride | SKATE, BOWL, ROADWAY, STAIRS, the jump kit x3, street rails | skate, kick, grind, bike | a big bowl + launch set piece | light ground |
| **FACTORY / WORKS** | west, x -560..-256 | 10 x 14 | belts, smelters, collapsing walkways, hazard tape | CONVEYOR, COLLAPSE, BREAK, MOVPLAT, STAIRS, the city's industrial theme | ride the belts, cross the breakaways | the smelter stack | robots, spiders |
| **PARK + WATER** | south, z 256..560 | 14 x 10 | low, green, water, wind turbines, open sky; **the sky section hangs over it** | POND, WIND, ROPE, TOWER, low blocks | climb, walk, look up | the LAUNCH TOWER | flyers circling the section |
| **URBAN RING** | between all of the above, to \|x\|,\|z\| 480 | the rest | today's Hazard City mix (WORKS) | the city generator as today | everything | today's landmark grid | today's mix |
| **RING HIGHWAY** (race track) | a square loop at \|x\| or \|z\| = 384, round corners | ~2.6 km a lap | elevated 10 m, 16 m wide, on-ramps at the 4 avenue crossings, the 4 avenues as spokes | the skyway builder (`HW`) widened, + a lap timer | ride, drive the truck, skate fast | the 4 on-ramp gantries | none on the deck |
| **METRO** (underground) | under the 2 avenues, 5 stations | 2 x 1.3 km | the tunnel builder (`01b_under`, ugChunk) grown into a line: platforms at the stations, a manhole stair down at each | tunnels + station rooms | drop down, run, come up elsewhere | station signs | a few in the dark (x-ray) |

The pace rule (Mario Galaxy: quick varied beats): each district is about a minute across at a run. A landmark every 160 m cell. Its verbs change
at every district edge. A seam chunk blends two pools, so there's no hard wall.

## The sky section + its launcher route

- **What she sees:** World 1's **PROPELLER** sector (four 64 m gravity blades round the 48 m gravity cube, the sphere off the orange blade) floating
  **130-250 m** over the PARK district, about 550 m south of the jack-in.
  - She spawns facing south, so it's straight ahead on the first frame.
  - It draws with its own long fog curve (a silhouette with lit edges from anywhere in the centre). The city's 110 m fog would hide it otherwise.
- **The route:**
  - She heads south (on foot, skates, bike, truck or jet), past the ring highway, into the park.
  - She can't reach it on her own: the jetpack tops out at 46 m. **The jet vehicle has no altitude cap that I could find**, so in metro mode it
    needs a ceiling (a stall at ~60 m, the engines sputtering) or it skips the launcher. Colin's call; my default is the ceiling.
  - She spots the **LAUNCH TOWER**, a 40 m tower at (96, 300) with a pink beam pointing up at the section.
  - She climbs it: a switchback scaffold stair (CITY 2's stair kit) to 20 m, then two wall-run faces with ledges to the roof (sized from
    MOVE_TABLE).
  - On the roof, World 1's own **LAUNCHER** (`12s_w1launch`) fires her on a real arc (apex +18 m, ~4.5 s, the steer + barrel roll + speed lines
    as in World 1) onto the section's START pad at +130 m.
- **Falling off the section** lands her back in the city: the PARK is the floor, and she glides down in the launcher's glide. No death.
- **Coming back down:** the section's EXIT lift, retargeted to the city centre's plaza. Or just jump.

## Step 2 (one build, after the OK)

1. `?sb=metro`, the mode with:
   - a copied generator;
   - the district map above, with only the **CITY CENTRE** district filled (its pool and recipe);
   - every other district stays today's city mix for now.
2. The **LAUNCH TOWER** (built at the CENTRE's south edge for step 2) + World 1's launcher on its roof.
3. **World 1's PROPELLER sector** instanced over it at +130 m (`secBuild(W1T, { origin, rot, story: false })`) with a new **sky mode**:
   - the city stays on (no chunk skip, no void floor, no space look);
   - a fall lands in the city;
   - the section's own long fog.
   - This is the risky part: World 1's systems key on `W1.on`. They need a `W1.sky` path that keeps the city. It's gated on its own switch, and
     the World 1 sandbox stays as it is.
4. Frames:
   - the first frame at jack-in (the section in the sky);
   - the tower from the street;
   - the climb;
   - the flight;
   - the landing on the section;
   - a look down at the city.
   - Draws, both in the city and on the section.

## Later builds (one district each)

SKATE YARD → FACTORY → PARK (+ the tower moves to (96, 300)) → RING HIGHWAY (+ a lap timer) → METRO → SKYLINE, then more sections (Sector 02 above the
first, one over the skate yard).

## Step 2: BUILT (`?sb=metro`, `src/12t_metro.js` + World 1 SKY MODE)

- **The mode:** CITY 2's copied generator, with its lot hook replaced by the metro district picker. The story city is untouched.
- **CITY CENTRE** (chunks within 176 m of the hub): the SKYLINE recipe (towers 4-7 tiers), and one lot in four an OUTPOST or TOWER tile. The hub plaza
  stays authored.
- **LAUNCH TOWER** at chunk (1, 4) = world (32, 128): a 40 m tower with a stair wrapped round it twice (8 flights of 5 m, corner landings), and a
  pink beam up at the section. Measured heights: 2.5 / 7.5 / 12.5 / 17.5 / 22.5 ... 40.04 (the roof).
- **The LAUNCHER** on the roof is World 1's own (`lchMake`), aimed at the section's START pad. That pad's position is read from the propeller's live
  data, so the layout worker's resizing carries through.
  - Measured: from the roof (y 40) it lands on the pad at (32, 130, 228.5), grounded; peak 148 m.
- **THE SECTION:** World 1's PROPELLER in SKY MODE (`W1.sky`, `12s_world1.js`):
  - the city's chunks stay, the floor is the city's off the sector's floors, enemies spawn as usual;
  - no space look, no skydive, no fall-death, nothing culled.
  - It draws without the city's fog (any material the city shares is cloned first). Perf MISC: METRO SECTION LOOK.
  - Every other World 1 mode is unchanged (all the changes are behind `W1.sky`).
- **A fall off the section** lands her in the city: measured from the start pad, on the street in ~9 s game time.
- **One shared fix** (`03_fx groundUnder`): the ramp-surface hook now gets her y, so a stair lap stacked above her no longer hides the one she's on.
  Ramps on the street are unchanged.
- **Cost:** about 400-420 draws at the jack-in with the section in view (the section isn't culled: it's the landmark), ~210-240 at the tower, ~150
  on the start pad.
- **Frames:** `images/feedback/metro_step2_route.jpg`.

## Build after step 2 (b2377): the section's FAR version, the EXIT lift, the jack-in spot

- **FAR VERSION:**
  - Past 240 m from the section (20 m of hysteresis), the detailed sector is hidden and a one-draw impostor shows instead. It's every solid box of the
    propeller's own data, plus the cube and the sphere, merged and vertex-coloured, with no fog.
  - The sector's objects are collected exactly at its build (`secBuild` → `w1PropBuild`), so no city mesh is ever hidden with it.
  - Measured at the jack-in: 259 draws with the far version vs 272 with full detail. **The section was never the big cost:** the 400+ came from the
    view through the story gate, and the city view alone is ~230 there.
- **EXIT lift:** in sky mode it lands on the hub plaza (world 0, 0, 14). Measured: grounded there.
- **The jack-in** in metro is south of the story gate at (0, 0, -36), facing the section down the avenue. The gate's arch and walls blocked the low
  view, and the start view went from ~420 draws to ~260.
- Frame: `images/feedback/metro_section_lod.jpg`.

## The CLEAR look (b2378+, Colin: "everything is washed out grey-purple, as if there's fog but you don't see the fog, you see its effect")

Measured at the jack-in (his settings: TOON+CRT, curve off; the phone's CHEAP atmos fog), 5th-percentile luminance (the darks) / contrast (std) /
saturation:

| variant | darks p5 | contrast | saturation |
|---|---|---|---|
| OLD (his) | 0.088 | 0.172 | 0.493 |
| OLD, atmos fog OFF | **0.043** | **0.198** | **0.554** |
| OLD, scene fog pushed far only | 0.087 | 0.172 | 0.488 (the street is the same; the mid-distance buildings clear) |
| OLD, filter OFF | 0.132 | 0.154 | 0.479 (the TOON+CRT filter *adds* contrast; it isn't the cause) |
| **CLEAR** | **0.042** | **0.219** | **0.557** |

- Most of the milk is the **ATMOS FOG** (05zj): a 4 m-deep height fog at ~0.05 / m, its colour lifted toward the lavender scene fog by day. That's
  ~60 % at 20 m along the street.
- Next is the close camera's scene fog: 22 → 72 m in the light sky colour, which turns the buildings 30-60 m out milky.
- **CLEAR** (default in metro):
  - the atmos thinned to 15 % and deep violet, not lifted;
  - the scene fog from 80 → 260 m (110 → 380 cost ~70 more draws for little), darkened toward deep navy-violet by day and near-black violet by night.
- **Perf MISC: METRO FOG: CLEAR / OLD.** Metro only; the story city's look is unchanged.
- Draws / tris at his three spots (day, OLD → CLEAR):
  - A, the jack-in avenue: 245 → 294 (235k → 248k tris);
  - B, by the tower: 203 → 228;
  - C, a curved street: 222 → 223 (184k → 175k).
  - At night: A 232 → 335 (it sees more of the centre), B 230 → 228, C 214 → 238.
- Frames: `images/feedback/metro_look_clear_vs_old.jpg` (3 spots × day / night, OLD | CLEAR).
