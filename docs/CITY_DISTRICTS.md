# CITY DISTRICTS: block styles, jumps, rails, curved streets (Hazard City generator)

Status: PLAN (slice 0). Colin's direction, Dec 14 2026, condensed:
- "Develop different city BLOCK STYLES." Procedural district types, each with its own feel: a jump-heavy block, a flyer-heavy block (big flying enemies), a tall skyscraper block, more to come.
- "Skate JUMPS everywhere, get fat air", on rollerblades and the motorcycle: launch, flip, shoot the big flyers mid-air.
- "We never really finished GRIND RAILS": how they work, what they look like, where they are. Maybe flying rails.
- "A more complex city grid, not a perfect grid": streets that curve, so skating around is interesting.

Build order, one build each, every new thing behind a perf switch, frames from above + at her height, perf numbers, `check.sh --boot`:
1. JUMP KIT in today's city
2. GRIND RAIL KIT in the city
3. DISTRICT TYPES
4. CURVED STREETS

## 0. What exists today (the facts the plan builds on)

| Piece | Where | What it does now |
|---|---|---|
| Chunk | `02_mega.js genChunk` (a generator since 1925, built in ≤8 ms/frame slices in play) | 32 m square. Theme from `themePick` (weights `THEME_W`: megablock 4, megaplex 4, megaport 3, industrial 2.5, outpost .5, town .4, ruins .25, forest .2). A 4×4 slot grid of 8 m; 5–8 PIECES; a superstructure (`cityBlock` for mega themes, `megaBuild` satellite 30%); barrels, crystals, lamps, golems, sky routes, a hive sector roll (38%), beacons, rails. |
| Streets | `01_world.js streetGrid` / `cityAt`, `GRID = { road 5, side 1.6 }` | A rigid neon avenue grid on chunk edges. Every road is straight and axis-aligned. |
| Landmark grid | `01_world.js LMG / lmCell / lmSpot` (1945, 1966) | 5×5-chunk cells. One guaranteed set piece per cell on a seeded chunk near its centre, built early (≤160 m, along her velocity). The cell lookup is the hook for districts. |
| Heights | `megaBuild(x, z, R, { box, minT, maxT, towerP, style })` | Tiers and towers per piece; `cityBlock` for the mega themes. |
| Movement | `07_player.js`, `05z_blades.js`, `05m_bike.js` | On foot: `GRAV 28`, `JUMPV 11.6` (apex 2.4 m, double jump 4.8 m). Skates: `g 20`, `jump 12.5`, push up to 27 m/s (max 42). Bike: `grav 21`, `top 24` + boost, flips (`fx`) and barrel rolls (`rl`). |
| Ramps | `05m_bike.js bkRamp` (bike sandbox only) | Analytic sloped surfaces the wheels read exactly (`BIKE.ramps`); she walks them on invisible 20 cm steps. None in the city. |
| Rails | `07c_grind.js` (+ `docs/GRINDS.md`) | The ride is built: lock-on, keep speed + catch boost + slope, jump off, launch off the end, procedural grind stance. Two kit pieces: FLOAT (hovering S-rail on jet pods, LOW 1.9–2.2 m / HIGH 3.2–3.6 m) and ON-RAMP (street up to a roof, ≤22°). Placed per chunk where the corridor is clear. **OFF in the city by default** (`GRIND.city = false`, density .5). |

## 1. District types

A DISTRICT is a recipe: theme weights, a height profile, a prop kit, an enemy spawn mix and a landmark. A chunk takes its district from its landmark cell (below), so a district is a 5×5-chunk neighbourhood (160 m), big enough to feel like a place.

| District | Feel | Height profile (megaBuild / cityBlock) | Prop kit | Spawn mix | Landmark |
|---|---|---|---|---|---|
| **SKATE YARD** (jump-heavy) | Wide open streets and plazas, low blocks, lines to ride | Low: minT 1, maxT 2, towerP .05; slots left empty 40% (room to ride) | Jump kit heavy (kickers, quarter pipes, launch ramps, gap jumps); street + stair rails; FLOAT rails in chains | Light ground (golems, robots), few flyers | A big launch ramp / bowl set piece, or a pipe-base hive on a plaza |
| **FLYER NEST** (big flyers) | Mid blocks under an open sky, flyers circling, things to shoot from the air | Mid: minT 2, maxT 4, towerP .2; roofs flat (landing pads) | Launch ramps aimed at the sky lanes; sky rails linking rooftops; jet pickups | Flyers ×3 (and their bases), wasps, few ground | A FLYER BASE (existing hive style `flyerbase`) |
| **SKYLINE** (tall skyscrapers) | Canyons between towers, vertical, wall-runs, roof-to-roof | Tall: cityBlock with maxT 6+, towerP .7; narrow gaps | ON-RAMP rails up to terraces; sky rails tower to tower; few ground jumps | Snipers / wasps high up, golems at street level | The tallest tower with a crown (a pipe-base beacon on the roof) |
| **WORKS** (today's industrial + mega mix) | The current Hazard City feel | Today's mix | Today's props + a few jumps | Today's mix | Any hive sector (today's roll) |
| later: RUINS, MARKET, PARK… | (Colin picks) | | | | |

Implementation: a `DISTRICTS` table in `02_mega.js` with these fields. `genChunk` reads `distOf(cx, cz)` before `themePick` and uses the district's theme weights, `megaBuild` options and slot emptiness. Hive sectors and enemy spawners read the district's spawn mix (weights, not new enemies). No new art: districts recombine existing builders, with new props only from the jump and rail kits.

## 2. Picking districts + the seams

- `distOf(cx, cz)`: the landmark cell `lmCell(cx, cz)` → a seeded pick `rng(LX, LZ, 7331)` over weights (WORKS 3, SKATE 2, FLYER 2, SKYLINE 2 to start), with a rule that two neighbouring cells aren't the same district (re-roll once). The arrival cell around the spawn is always WORKS, so the start stays familiar.
- Voronoi later (Colin's call): replace the square cell with the nearest of seeded points per cell. The lookup stays `distOf`, so nothing downstream changes.
- **Seams**: a chunk on a cell edge (its neighbour across the edge is another district) is a SEAM chunk. Its theme weights are a 50/50 mix of both districts, heights take the lower profile, and the street is never interrupted. The kit density fades over the seam chunk. No hard wall between neighbourhoods.
- Landmark: each district names its landmark kind (`LMG.kind`, today always `hive`): SKATE = the launch / bowl set piece (slice 1's kit, big), FLYER = `flyerbase`, SKYLINE = the roof beacon. It's built early exactly as today.

## 3. Curved streets (not a perfect grid)

Goal: streets that bend and branch, still continuous across chunks, still placed deterministically by coordinates.

- **Road network per landmark cell, anchored on the cell edges.** Each cell edge carries 1–2 ANCHORS (crossing points) seeded by the edge's own coords (`rng(edgeX, edgeZ, edgeAxis)`), so both cells sharing that edge agree on where the roads cross it. Inside the cell, anchors are joined by 2–4 SPLINES (centripetal Catmull-Rom through 1–2 seeded control points: gentle curves, a radius of 25 m or more so the bike and skates carve them).
- **Chunks rasterize the roads.** A chunk asks for the road segments of its cell (computed once per cell and cached), then marks its 1 m cells by distance to the nearest spline: < road/2 = road, < road/2 + side = sidewalk. Kerbs, lamps, neon edges and dashes follow the spline's tangent. Blocks, slots and props avoid the road mask, as they avoid the avenue grid today.
- **Junctions**: where splines meet, a round plaza (r 8–12 m): the natural place for a kicker or a quarter pipe.
- **The authored hub cross (`hubStrip`) and the arena / construct skips stay as they are.** The spawn cell keeps today's straight avenues (WORKS district), so the first look is unchanged.
- Switch: STREETS: CURVED / GRID (today's).

## 4. The jump kit (slice 1)

Ramps must give real air on skates and the bike, and be built and destroyed like the rest of the city.

**Sizing from the movement numbers.** A ramp at angle θ launches at speed v with vertical speed v·sinθ:
- height `h = (v sinθ)² / 2g`, air time `t = 2 v sinθ / g`.
- Skates (g 20) at 18 m/s:
  - 25° kicker: h 1.6 m, 0.64 s
  - 35° launch: h 2.7 m, 1.03 s
  - add her jump at the lip (+12.5 m/s): h 4.8 m+, ~1.6 s, the "fat air"
- Bike (g 21) at 24 m/s:
  - 25° kicker: h 2.4 m, 0.97 s
  - 35° launch: h 4.5 m, 1.31 s
  - 70° quarter pipe: straight up ~11 m, then comes back down onto the pipe
- So: KICKER 25° (1.2 m tall, 2.6 m long), LAUNCH 35° (2 m tall, 2.9 m long), QUARTER PIPE (2.5 m radius, to 70°), GAP JUMP (a launch + a landing ramp 10–16 m apart, sized for 18–24 m/s).

**Landings.** Every kit piece books a LANDING ZONE: the parabola's footprint from v 14–26 m/s, kept clear of blocks and props, plus a down-slope landing ramp for the gap jump. The generator only places a piece where its run-up (12 m straight) and its landing are clear, the same corridor test the rails use (`grClear`).

**Physics.** The ramps are the bike sandbox's analytic sloped surfaces (`bkRamp` / `BIKE.ramps`), generalised into a world SLOPE list per chunk:
- the wheels and the skates read the exact surface height and normal (the skates' ground query and the bike's both look up `slopeAt(x, z)`);
- on foot she walks them on invisible 20 cm steps, as in the bike sandbox;
- leaving the lip keeps the surface velocity, so the launch is just physics.

**Look + destruction.** Each ramp is a mesh in the block style (painted panels, a neon lip strip, hazard chevrons) with block cells underneath as its support. A blast takes it apart like a hub (`hiveShatter`-style pieces), and it regrows with its chunk.

**Placement (slice 1, today's city).** 1–3 per chunk on open street stretches and junctions, facing along the road; density by district later (SKATE ×3). Every piece is tagged `{ jump: 1, kind, lip, dir, v0 }` so other systems (rails, tricks, AI) can find them.

**Measured in slice 1:** air time and apex on skates and on the bike over each piece (headless: a scripted run-up at fixed speeds), frames from above and at her height, Chunks ms, draws.

## 5. The grind rail kit (slice 2)

What exists (`07c_grind.js`): the ride (lock-on, speed, slope, jump off, launch, stance), FLOAT and ON-RAMP pieces, the corridor test, and per-chunk placement. All OFF in the city.

What's missing:
1. **Placement in the city by default** (a switch, ON), with sensible density (today .5 per chunk; per district later).
2. **Street pieces**:
   - STREET RAIL: a low handrail along a sidewalk or over a kerb, 0.6–0.9 m, straight or following a curved street's tangent;
   - STAIR RAIL: down a stair block or a terrace edge, sloped;
   - LEDGE: a grindable kerb, a box edge or a planter.
3. **Sky rails (flying rails)**: FLOAT rails chained into LINES, roof to roof, from a jump's apex to a rooftop, along the sky routes. Each link's gap is sized for her launch speed (the jump kit's numbers), so a line can be ridden end to end.
4. **Ends**: a KICKER at a rail's end (a small up-curl that throws her higher), and the LOOP Colin described (a vertical loop, pinned).
5. **Feel**: sparks pour from the contact point (shaped, moving sparks, no glow balls), a bright streak behind her, a loop screech, a clank on the catch, a whoosh off the end. Tricks on the rail and flips off the end, from docs/GRINDS.md §3. The grind clips when they land (today it's a procedural stance).
6. **Tags**: every rail is `{ grind: 1, kind, pts, len, loop }` (today's format), so districts and jumps can request one.

Placement rule (shared with jumps): a CORRIDOR test (clear body room over the whole path), a reason to be there (a roof edge, a stair, a gap, a jump's landing), and nothing on the authored hub cross.

## 6. Perf budget

- Every kit piece is built inside the staged chunk build (≤8 ms/frame), merged per chunk and material where static (as the hive merge does), and warmed on the look path (`wuPathCompile`) when its chunk builds.
- Targets per chunk: ≤ +4 draws for jumps, ≤ +3 for rails; Chunks ms within the current budget; 0 in-play compiles.
- Curved streets: one spline cache per landmark cell (a few KB); the rasterization runs inside the chunk build's existing street stage.

## 7. Switches (perf panel)

- JUMP KIT: ON / OFF
- GRIND RAILS IN CITY: ON / OFF (exists, today OFF) + density
- DISTRICTS: ON / OFF (OFF = today's single city mix)
- STREETS: CURVED / GRID
- per-district kit density (later)

## 8. Bigger ideas: PLAN ONLY (Colin, Dec 14 evening; nothing built)

Status after slices 1–4 (builds 1999–2030): districts, curved streets, the jump kit (curved transitions, facing out), street + float rails (jump height), vert walls at building bases, the LOW draw budget.

### 8a. Arterials + elevated highways: tight neighbourhoods, wide roads for vehicles

What exists: every road is 5 m + 1.6 m pavements, on every chunk edge (a 32 m grid); skyway rows (`HW`, 6 m up, 40% of rows) are raised copies of the same street.

Idea: a two-level hierarchy. ARTERIALS are wide (3 lanes a side, ~16 m kerb to kerb) and run on the landmark-cell edges (every 160 m). LOCAL streets stay narrow and bent inside a cell. Some arterials are ELEVATED (a viaduct 8–12 m up, ramps at the cell corners). Bike and jet traffic belongs on the arterials.

| Slice | What | Cost / risk |
|---|---|---|
| A1 | ARTERIAL on cell edges: the chunk-edge road on a landmark-cell line widens to 16 m. Blocks next to it pull back (the curved-street mask, wider). Junction squares grow. | Low. Streets are paint plus a mask; the junction kit pieces need a wide variant. |
| A2 | ELEVATED arterial: the skyway builder at 10 m with wider decks, on-ramps at the cell corners, pillars. Colliders reuse `hwStatic`. | Medium. Deck colliders and pillars; the underground must stay clear of pillar feet. |
| A3 | Lighter render: an arterial is one long merged strip per chunk and no buildings in its 16 m, so the street view through a cell edge costs less. Expect −10 to −20 draws in an arterial view. | Positive for perf. |
| A4 | Traffic / vehicle lanes (later): spawns for bikes and jets on arterials. | Separate job. |

### 8b. Procedural generation UP and DOWN: sky blocks, floating layers, "inside a Rubik's cube"

What exists: sky routes (jet platforms, `skyRoute`), FLOAT rails, flyer bases, the cube planet (`?zone=cube`, its own gravity per face, `CZ`), the freighter, hive sectors.

Idea: the city has LAYERS. The street layer (today) is joined by SKY layers (floating city blocks 30–60 m up: platforms, small towers, their own hives) and UNDER layers (the tunnels, grown into caverns). They're linked by chained grind rails (§5.3 sky rails), launch ramps, jet pads and flyers. The far horizon: other worlds on the other faces of a giant cube (the cube planet idea, at city scale).

| Slice | What | Cost / risk |
|---|---|---|
| B1 | SKY BLOCKS per landmark cell: one or two floating blocks (16–24 m square, 30–50 m up) built in the chunk build like a hive sector. They're just block cells, so they break and regrow. Pad / rail links down to the street. | Medium. +cells in the air (tris), and they need a LOD (the draw budget already hides far chunks). |
| B2 | RAIL LINES between layers: FLOAT rails chained from a launch ramp's apex to a sky block's edge, gaps sized from the jump-kit numbers (measured air at 18–24 m/s). | Low–medium. Corridor tests in 3-D. |
| B3 | A FLYER layer: flyer bases on the sky blocks (district FLYER NEST); enemies patrol between layers. | Low (the existing kinds). |
| B4 | UNDER layer: tunnels widen into caverns under some cells (the underground builder). Exits up through manholes. | Medium–high. Collision + light under the street. |
| B5 | The CUBE horizon: the city sits on one face of a huge cube, the other faces visible far off (the backdrop), and a portal or long rail line takes her to a face with its own gravity (`CZ` per-face gravity, at city scale). | High. Gravity-frame code at city scale, streaming per face, big perf questions. Prototype in a sandbox first. |

Perf: each sky layer is roughly +1 chunk's worth of cells per cell (~+15% tris near it). The LOW draw budget (2006) and SHARD FREE (2004) keep it bounded; B1 ships behind its own switch with before/after numbers.

Suggested order: A1 → B1 → B2 → A2 → B3, then decide on B4 / B5 from what plays well.
