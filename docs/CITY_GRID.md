# CITY GRID: the city laid out like a real one (Colin, Dec 18 2026)

The city is still procedural, but it is generated from a single **plan**: a seeded road network, the city blocks between the roads, and the lots inside
them. It is built in its own sandbox first (`?sb=citygrid&seed=N`, DEV PLACES: CITY GRID). It replaces today's chunk-aligned 32 m street grid
once Colin likes it. Code: `src/12m_citygrid.js`.

## 1. Road classes

| class | lanes | carriageway | median | sidewalks | total width | lamps | where |
|---|---|---|---|---|---|---|---|
| **AVENUE** | 4 (2 + 2) | 2 x 7 m (3.5 m a lane) | 1.6 - 6 m, raised | 3 m both sides | 22 - 26 m | every 16 m, both carriageways | 2 - 3 each way across a patch, + 1 diagonal |
| **STREET** | 2 | 7 m (3.5 m a lane) | none | 2.5 m both sides | 12 m | every 20 m | every 55 - 85 m between avenues |
| **SIDE STREET** | 2 narrow | 5 m (today's road) | none | 1.6 m both sides | 8.2 m | every 26 m | short connectors inside big blocks, ending at a T |

- **Markings:** the road shader's existing neon edge lines and a dashed centre line, per carriageway. An avenue is two carriageways, which gives
  four lanes, each dashed down its middle, with the median between them. A street's centre dash splits its two lanes.
- **Kerbs:** every road has kerbs both sides (the street kit's kerb face + lip, SW.h = 9 cm).
- **Crossings:** zebra bars on every arm of a four-way intersection, 1.5 m outside the junction.
- **Intersections:** the two roads' bands are intersected exactly: a carriageway x full-width cross of plain asphalt, with sidewalk-coloured
  corner pads. Oblique crossings, such as the diagonal avenue, get true parallelograms.
- **T-junctions:** side streets end at the next road's carriageway edge, and the main road's sidewalk runs on across the mouth (a dropped kerb).
- **Not a perfect grid:** every avenue and street wanders a little (a gentle bend of up to 15 m over the patch). About 1 street in 3 has a real
  CURVE (a 10 - 25 m S-bend). Spacings are jittered, so blocks vary in size and shape, and one diagonal avenue cuts across at 35 - 55 degrees.

## 2. Blocks and lots

- The roads' footprints (half-width + a 1.5 m setback) are rasterised at 2 m. Whatever is left between them is the city's blocks.
- **Lots** are packed into the free space in a seeded order. Each holds one block building (`02_mega` megaPlan / megaEmit: polyomino tiles of
  3 m, levels of 2.5 m). The footprint is 9 or 12 m (3 - 4 tiles), with a 1 - 5 m gap to the next building. Lots are packed FRONTAGE FIRST (a distance transform from the roads), so buildings line the streets behind the sidewalk and the middles of the blocks stay open (back lots, courtyards): the city is **spread out** without looking empty.
- **Heights** depend on the class of the nearest road: on avenues the levels are 3 - 7 with tall towers, on streets 2 - 5, and on side streets 1 - 3.
- **Empty lots:** 22% of the lots that fit stay empty.
- **Plazas:** 2 - 3 PLAZAS (an 18 - 28 m radius, kept clear) are reserved as open COURTYARD blocks for landmark buildings later.
- Buildings are the game's destructible blocks, so everything that works on them still works (smash, slam, wall run, rails grown from roofs).

## 2b. Two kinds of building on a lot: BLOCK or PRE-FRACTURED

Colin likes the pre-fractured house tech (`?sb=fracture`, `src/12n_fracture.js`, assets from `tools/fracture/houses.py`) for the spread-out city. A lot is
therefore a **slot with a kind**. The plan stores `{ x, z, w, d, yaw, kind, type, seed }`, and the chunk build hands the lot to that kind's emitter.

| | **BLOCK** (today's cells, 02 megaPlan / megaEmit) | **PRE-FRACTURED** (12n FRX house: intact / big / small meshes + a support graph) |
|---|---|---|
| look | blocky cyber towers, any size, procedural shapes | real houses (colonial, bungalow, brick townhouse); a fixed catalogue, Blender-built |
| footprint | any multiple of 3 m (9 - 12 m now; towers up to 15 m) | the asset's own box (read from its json at load), plus a 2 m yard |
| height | 1 - 7 levels, set per lot | the asset's (2 - 3 storeys); a lot asks for a type, not a height |
| on a slope | yes (the base is buried; the hill adds levels) | **flat lots only** (grade under 3% across the footprint; no foundation fill yet) |
| draws | **0 new** (the shared block-family instanced meshes) | **1 intact**; once broken **2 + up to 6** (big, small over the opened ranges) |
| tris | ~2 - 6k a building once culled | intact 1.7 - 2.6k; broken big 7.4 - 9.2k + small up to 56 - 92k (only the opened chunks draw) |
| memory | cells: 1 - 4k a building against the **14,000-cell cap per block family** | per HOUSE TYPE once: glb 0.76 - 1.1 MB + json 0.28 - 0.40 MB (3.7 MB for the 3 types), the shared 12-layer surface atlas; per placed house a pose texture (2 texels a chunk: 484 - 609 chunks) |
| physics | the block system (smash, collapse, Rapier debris family caps) | FRX's own (Rapier hulls for big chunks + islands, the light solver for small ones), under its ACTIVE BODY + DEBRIS caps |
| breaks | cell by cell, collapses by support (structs) | blast core to small, the ring to big chunks, the support graph walked from the ground |
| game systems | wall run, rails grown from roofs, vert walls, slam dig: all work today | needs wiring: her collision with the intact / standing chunks (hull boxes into STATIC or a query), wall run, the jump kit's clearance tests |

**Rules for the plan:**

- **Which kind goes where:** AVENUE frontage stays BLOCK (towers, tall, any shape). STREET and SIDE STREET lots in a RESIDENTIAL district roll
  PRE-FRACTURED (seeded, ~60%) when the lot is flat and fits the asset's box plus its yard. Everything else is BLOCK. Plazas stay open.
- **Facing:** a pre-fractured house is turned to face its nearest road (yaw from the road's normal), its front yard on the sidewalk side. BLOCK
  buildings stay grid-aligned (cells).
- **Variety:** the 3 house types, mirrored, rotated in 90 degree steps on corner lots, and tinted per lot (the atlas layer + a per-house tint).
  Later, more types from the same pipeline.
- **Streaming:** the house types load once (the first time a residential chunk is in range, staged). Each lot makes an instance (its own pose
  texture and chunk state) when its chunk builds, and frees it on unload. A broken house that streams out comes back intact (no saved damage in
  slice 1).
- **Budget in view (phones):**
  - at most **12 intact pre-fractured houses** drawn (12 draws, ~30k tris);
  - at most **2 broken at once**, each under its FRX caps (ACTIVE BODIES / DEBRIS). A third break freezes the oldest's rubble first (its small
    mesh stays at its opened ranges);
  - a broken house adds at most **~100k tris** while its small pieces fly, and they sink after DEBRIS LIFETIME;
  - BLOCK buildings stay under the **14,000-cell cap per family** (hollow interiors, `MEGA.cgHollow`).
  - Together with the streets (~150 - 200 draws), that keeps a residential street inside **<= 250 draws / <= 400k tris**.
- **Fallback:** if the house assets haven't loaded, or the budget is full, a PRE-FRACTURED lot builds as a low BLOCK building of the same
  footprint (so a lot is never empty by accident).

## 3. Vertical

- **HILLS:** a smooth bump h(x, z) = H (1 - r^2 / R^2)^2, with H 6 - 8 m and R 75 - 90 m. The steepest grade is about 1.54 H / R, which is
  11 - 14%. Roads that cross it climb and fall with it (the street kit's height profile, sampled from h). The ground is a draped terrain mesh
  per chunk. Feet, skates and wheels stand on it through `ugFloor`, which returns the plan's ground. Buildings on the hill keep their bases
  buried (the block columns start below the terrain), so nothing floats.
- **OVERPASS:** one straight STREET is lifted over an AVENUE: a 6 m deck over the avenue and 50 m approach ramps (a 12% grade). It uses the
  street kit's raised look (Jersey parapets, fascia, underside, pillars every 8 m). Its walking / riding surface is analytic (the same
  `ugFloor` hook, only from above, `h <= y + 0.35`), so the avenue underneath stays a normal street. The parapets and pillars are STATIC
  colliders. The street meets no other road along its lifted span.
- **HIGHWAY later:** the plan keeps a reserved corridor (no lots, a 30 m band along one avenue) for a highway on pylons at 12 m (slice 2+).

## 4. Streaming

- The plan is built once per seed for the patch, in ~30 ms. Chunks stay 32 m. Each road is cut into **pieces** of up to 24 m, and each
  piece, intersection, crossing and lot belongs to the chunk that holds its middle.
- `genChunkG` hands a chunk inside the patch to `cgChunkG`, which builds only that chunk's share. It does roads, crossings, terrain, lots,
  faces and appear, staged with yields like today's chunk build. It is unloaded like any chunk (decor, cells, statics).
- Outside the patch, in the sandbox, there is plain ground.
- On the real map, the plan would be generated per 400 m patch (one seed per patch). Patch edges connect through a fixed set of avenue
  crossing points on each side.

## 5. Perf budget (phones)

- **Draws:** road pieces are merged per chunk and per width class (two road widths: 7 m and 5 m), so a chunk's streets cost ~10 - 20 draws
  (road, walk, kerb, lip, lamps, glow). The block buildings are the shared family meshes (instanced, no new draws). The terrain is 1 draw a
  hill chunk. The target is **<= 250 draws and <= 400k tris** in view, the same budget the city has now (2006 draw budget).
- **Cells (the real limit):** each block family's instanced mesh holds 14,000 cells (`addCell`'s cap), and the walls / floor slabs family `pj0` fills
  first. City-grid buildings are emitted **hollow**: no inner floor slabs between the ground and the roof (`MEGA.cgHollow`; the facade floor bands stay),
  which roughly halves a building's cells. If the cap is reached, new buildings silently lose cells, so the lot density is tuned under it.
- **Cells:** the lots are sparser than today's 4 x 4 slots (about 3 buildings a chunk, against 5 - 8 pieces), so the cells per chunk stay
  under today's.
- **Plan:** ~30 ms once (at load / NEW SEED). A chunk build is staged across frames (CHSTG).
- The measured numbers are in the slice's report (frames: draws / tris / fps).

## 6. Slices

1. **(this)** The plan, the generator for a 400 x 400 m patch, the road classes, sidewalks, kerbs, crossings, curves, a diagonal, plazas, lots
   with block buildings, one hill, one overpass, and the sandbox with NEW SEED. Frames: a top-down map + an avenue, a curve over the hill, and
   under / on the overpass.
2. A highway on pylons over the reserved corridor, with its on / off ramps.
3. Landmark blocks in the plazas (courtyards).
4. A drivable car on the lanes.
5. Districts: a stadium, a hangar, a skate park (12l's block drops into a lot).
   **Pre-fractured lots** (section 2b): a RESIDENTIAL district whose street lots take FRX houses, with her collision wired to their standing chunks.
6. The jump kit, grind rails and vert walls re-placed on the new roads. Then the grid replaces the old city layout.
