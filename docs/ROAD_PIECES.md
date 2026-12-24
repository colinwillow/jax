# ROAD PIECES: the shape vocabulary (Colin's racetrack video)

Source: `images/reference/roads/racetrack_01/sheet_01..06.jpg` (one frame every 3 s). Read for SHAPES, not layout: we lay our own track.
Code: `src/12z_roads.js` (the piece turtle `rdPath`, the catalogue `RDPC`), sandbox `?sb=roads`, the drive lot's test track. Frames: `node tools/rdlook.mjs` + `tools/rdside.py`.

**EVERY ROAD IS SOLID** to grenades, shots, mines, dropped guns and debris: they all ask `roadSolid(x, y, z)` (12z_roads), which holds for any road that answers `rdGroundAt` (and `rdBarAt` for its walls).
A new road: answer those two, never write a collider of its own; prove it with `node tools/roadthrow.mjs <sb>` (drops one of everything on each road there).

## What the frames show

- **Proportions.** The road is about 4 car widths wide (~7-8 m at our scale: 8 m, half-width 4). The kerb tube is ~1/12 of the width. The road is a raised slab
  (~0.5 m), its side a clean vertical face. Corners are much tighter than a real circuit: the inside edge of a square corner has a radius under one road
  width, so the corner reads as a SQUARE with a rounded inside, not a sweep.
- **Square corners.** Straight, then a short tight 90, then straight again. No long transitions. The outside of the corner BULGES (a wide apron): the inside
  edge keeps its tight radius, the outside edge swings wider, so the road is ~1.4x as wide at the apex.
- **Hairpins pinch** round a thin divider wall: the two legs run side by side, ~1/2 a road width apart, a rounded wall between them, and the kerb tube
  wraps round the wall's end. The turn itself is a tight semicircle.
- **Radius changes.** Some corners TIGHTEN (enter wide, finish tight) or OPEN (the reverse); the long sweepers are the only big radii.
- **Chicanes kink.** A quick sideways jink and back inside ~3 road widths, kerbs both sides, no walls on the insides (you clip them).
- **Widen / narrow.** Wide at the start / grid and at the aprons, narrow on the kinks.
- **Walls.** A low rounded rim wall on the outside of most bends, carried along the straights; open (kerb only) on the insides.
- **Joins.** Straight-to-curve joins are clean (no easement): the kerb tube is one continuous run round the whole shape. The T / Y splits branch off at
  an angle with the kerb opened over the mouth. The raised sections end in a DROP (a ledge onto the lower road); one road passes over another on a deck.

## The catalogue (a 12 m grid cell, the road 8 m wide)

```
  STRAIGHT        CORNER 90 (apron)     HAIRPIN 180 (pinched)      TIGHTEN 90 (2 x 3)       S-BEND (1 col over 2)     KINK (chicane)
  |  |  |         |  |                  .-----.                    |  |                      |  |                      |  |
  |  |  |         |  '--.__             | .-. |  <- divider wall    |   \                     \  \                      \  \
  |  |  |         '-.      ==           | | | |                     |    '._                   \  \                     /  /
  |  |  |           '------==           | | | |                     '-.     '-----==            |  |                   |  |
  1 cell          R 6 centre, 1 cell    R 6, legs 12 apart         R 38.5 -> R 9.5           2 x R 15, 53 deg          +-4.5 m over 2 cells
```

| piece | cells | shape | edges |
|---|---|---|---|
| `S n` | 1 x n | straight | kerbs both sides |
| `L` / `R` | 1 x 1 | 90 deg, centre radius 6 m (inside edge 2 m), the outside widened +1.6 m at the apex (apron) | wall on the outside |
| `HL` / `HR` | 2 x 1 | 180 deg, centre radius 6 m, legs 12 m apart (a 4 m gap): the legs' insides get the DIVIDER walls (1.5 cells back) | wall outside, divider inside |
| `TL` / `TR` | 2 x 3 | a TIGHTENING 90: 45 deg at R 38.5, then 45 deg at R 9.5 (lands on the grid exactly) | wall outside |
| `OL` / `OR` | 3 x 2 | the OPENING 90 (the same, reversed) | wall outside |
| `SL` / `SR` | 2 x 2 | an S-bend: one column over in two rows, two 53 deg arcs at R 15 | kerbs only |
| `K` | 1 x 2 | a KINK (chicane): 4.5 m out and back, narrowed to 7 m | kerbs only |
| `D` | 1 x 4 | a DROP: up 2.6 m over 2 cells onto a raised deck (walls, pillars), then a 1.5 m ledge-slope back down | walls on the deck |
| `Y` | - | a branch splitting off at 30 deg (its mouth under the main road, the kerb opened) | |
| overpass | - | where the loop crosses itself, the later pass lifts onto a deck | walls both sides |
| `flyAdd` | any gap, 200 m+ | THE FLIGHT (`src/12zzv_flight.js`): a ring gate at the lip turns any car or the bike into a jet, rings to follow, the last one folds it back over the catch road. `flyAdd({ r, lip, land, end, rings: [{ f, u, h, r, hard, mv, last }] })`: r = the road, lip / land = its samples (`GP` between them, its `Y` = the line to fly), f = metres past the lip, u / h = beside / over the line. Needs the page in `FT.res` for the drone, or its own `onFail(T, why)`. A gap without it stays a plain jump. | catch road half-width 15+ |
| `launchAdd` | the end of any ramp | THE LAUNCH PAD (`src/12zzx_launch.js`): plates, rams and two arms that cock as she comes and throw her along an authored arc to a named landing, folded to hover by itself on the way, back on wheels just before it. `launchAdd({ r, lip, to: { r, i }, h, T, turn })`: road + sample of the lip, road + sample of the landing, metres over the straight line, seconds, how wide it swings in. Any speed over 1.5 m/s does; a faster one flies higher. Leave the ground under the arc clear: she rides up over a hillside, but looks silly doing it. | lip 4+ m high, landing road half-width 12+ |

Every piece starts and ends on a cell edge, heading N / E / S / W, at the same half-width, so they snap together like toy track and a closed
layout closes exactly.

## She takes the cars' jumps (`src/12zzzzzz_herjumps.js`)

One rule: what throws a car throws HER, on blades, on a board or on foot, along the same arc onto the same landing. A new `launchAdd` / `flyAdd` / road gap behind a rising lip needs nothing more.
- Covered: the launch pads (one shared test, `lpdHit`), the ring gate, road gaps (`hjGaps`), the cube race's edges + shortcut, the throwers, the Mother's plate, plain ramps (the cars' `CTR.ramp` lift).
- Too slow: the throw brings its own speed. The stick moves her across, flips and shots go on, the jetpack lifts her off the arc; she always comes down on the road, never a hard fall.
- Debug `JAX.herJumps`, perf PLAYER & MOVES "SHE TAKES THE CARS' JUMPS".

## The layout: Colin's LAP STUDY 02 (build 2522)

`images/reference/roads/lap_study_02_colin.webp` is THE layout. `RDLAP` in `src/12z_roads.js` traces it in the plan's own pixels (70 px = the 8 m road, so
the lap is ~240 x 165 m, 1.55 km) as the kit's pieces at his radii: straights (`L`), square corners and U-bends and pinched hairpins (`A`, constant radius:
the switchbacks' hairpins are R 47-50 px = 5.4-5.7 m, legs 95 px = 10.9 m apart, a ~3 m divider gap), and the drift ring's teardrop (`P`). Its sections:
01 pit straight, 02 bridge over the pond (a deck) + the grey side road (T'd in at both ends), 03 switchbacks, 04 tyre-lined mud (dirt: brown, no kerbs,
tyre walls, dirt grip), 05 the upper deck (a dirt loop climbing to +6.2 m), 06 the underpass (05 crosses OVER the lower road on a deck), 07 the lower dirt
bend, 08 lagoon jumps (3 GAPS over water channels, orange LIPS that kick +.55 m), 09 the drift ring (its teardrop crosses itself: an auto overpass, +3.4 /
-2.4 m), 10 the rail return (a rail line across it). Frames: `node tools/rdlap.mjs <dir> [sb=drive]` + `python3 tools/rdlapside.py <dir>` (his plan | our
top-down, and a sheet of the 10 sections + the chase cam).

## The race track's size (Dec 23)

Perf VEHICLES/ROADS: **TRACK SIZE** (next load; `?rds=1|2|3` for a test). One traced plan (`RDLAP.path`), scaled by `rdSize()` in `src/12z_roads.js`:

| | scale | road | lap | tightest centre line | autopilot lap, truck / rambler | Ramblers (2.6 m) / trucks (4.2 m) abreast, .8 m apart |
|---|---|---|---|---|---|---|
| NOW | x1 | 16 m | 3.10 km | 10.7 m | 2:13 / 2:09 | 4 / 3 |
| BIGGER (default) | x1.35 | 20 m | 4.18 km | 14.4 m | 2:44 / 2:38 | 5 / 4 |
| BIGGEST | x1.6 | 24 m | 4.95 km | 16.2 m | 3:06 / 2:59 | 7 / 4 |

- Stay in metres at every size: kerbs, walls, props, heights, the jumps' lips and gaps (their channels shrink in the plan).
- Go with the size: camber radius, rim-wall and paint thresholds, the overpass's deck + ramps, the side road, tree / rock / shrub counts (area).
- Drawing: the roadside, neon and ground are cut into squares (they were one mesh each, drawn whole, the roadside again in the mirror); road tiles past `RD.ribD` (110 m) use a flat 5-strip cross-section (`rdRibLod`).

## Handover (Dec 23): who built what here, and where it is written down

- **Race track** (`12z_roads`, `12zr_trackassets`): this file. Sizes: `RDSZ`, perf TRACK SIZE. Waiting for Colin: which size he keeps. The last long straight before the drift ring is the one that may bore (375 m at BIGGER).
- **Fun track**: `docs/FUN_TRACK.md`. It reuses this kit through four hooks that do nothing elsewhere: `rdSize`, `rdLayout`, `RD.carve`, `RD.after`.
- **City streets** (`12z_street` and on), **tram** (`docs/TRAM.md`), **water** (`docs/WATER.md`), **the city's plan** (`docs/CITY_GROWS.md`).
- Kit facts that bite: a point's flags hold from it to the NEXT point; `GP` = no road there; `BR` = a deck (no ground pulled up); `RD.G` children are cut into squares, so nothing may look for "the" road mesh; the mirror draws layer 9 again; road tiles past `RD.ribD` are a flat copy named 'far road'.
- Measure upright (390 x 844): the landscape default reads differently. The puddle mirror makes readings swing by about 25 draws / 9k triangles.
- Waiting for Colin from before: the road outside the mart at night (bright or darker), the Nap Yard as the next space, the old city below, the two new city loops.

## NIGHT: the road's own lights (`src/12zzz_nightroad.js`)

Race track, fun track, drive lot; never the city. Colin: "at night it's kinda hard to see".

- **Lines**: a white one down each edge (a slow pulse runs along it the way she drives), the pink one down the middle over the dashes. In the road's shader, on the finished colour, so puddles and the look's dark steps can't dim them. Never thinner than a pixel. Broken on the mud and across a junction.
- **Kerbs** burn in their own red and white: the flat far ones (road shader) and the modelled near ones (kerb shader).
- **Markers**: one instanced mesh (48 at most, ~50 triangles each), every 6 m on both sides. A hatch comes up, the mast swings up, the blade slides out and lights; pink left, white right; on a bend's outside it breaks into an arrow. On walls they stand on the top, on the lake they float along the buoys' line.
- **How much**: `NRD.U.uNr`: night 1, dream .72, evening .6, day 0. Perf VEHICLES/ROADS: ROAD LIGHTS AT NIGHT, ROAD LIGHTS BRIGHTNESS. Debug `JAX.nightRoad`.
- Cost upright, night, on against off: -8 to +2 draws, -22k to +0k triangles (the old night line mesh is not drawn any more).

## SHOWPIECES (corkscrew, half pipe, tube, more)
Roads that leave the ground plane, each fits a gap in a straight: `docs/TRACK_PIECES.md`, test strip `?sb=pieces`.

## BROKEN EDGES (`src/12zzzzzz_edges.js`, `EDG`, Colin's rule in docs/PAINTED_STYLE.md)
Every map on the kit gets it by itself. Debug panel VEHICLES/ROADS: BROKEN EDGES NEW / OLD (reload), `?edges=0 / 1`, `JAX.edges`.
- **Where** (`rdEdge(r)`): an END of an open road with nothing but ground behind it; a SIDE without a kerb (`NK`) that meets ground. Not: junction mouths, decks, gaps, jump lips, walls, city streets, dirt tracks' sides.
- **A side without a kerb over water or air** (`EDG.rim`, build 3; decks, quays, showpieces): plates that have broken loose in groups, half over the edge and sinking outwards, plus a little dirt on the tarmac. Looks only, near version only.
- **1. Shader** (`EDG_GLSL`, hung on `RD.mudX`): earth, cracks and plates. No new attribute: the distance to the end is the fraction of `aWet`, "this side meets ground" the fraction of `aEx.y` (both up to .4 on top of the old whole numbers). `edgT()` is the same sum in JS, so turf and paint agree: change both.
- **2. Turf** (`edgTurf`): sheets in the ground's own mesh. **3. Slabs, stones** (`edgLoose`): in the road's own mesh, near version only.
- **Kerbs**: one stone in about 30 may be missing (`EDG.kerb`), and the last one at an open end.
- Colliders never ask this file. Proof: 60,000 ground heights and the solids' count are equal with it on and off.
- Cost in the Battleground, upright: no draws, 1.5k to 6.6k triangles a view. No texture.
- Turf that lies where she stands or drives stays within about 8 cm of the real ground, so feet and wheels don't sink in. Broken faces are paler than the worn top, so slabs read at night.
- Numbers to turn: `EDG.end.deep`, `.corner`, `.slabs` (big, tilted), `.small`, `.stones`, `EDG.side.deep`, `.gap`. LONGWAVE: off (`EDG.lw`). The two-sided arena: off.

### Floors, pads and gutters (build 2, same file, same switch)

- **A floor made of slabs** (`edgTile`): draw a border slab with `edgTile(k, x, z, half, y, cell, turn, open, seed, sideCell)` instead of one square; `open` = its sides without a neighbour (1 +z, 2 +x, 4 -z, 8 -x).
  FEW AND BIG (many small bites vanish at phone size): whole corners up to a metre broken off, shared by neighbours, or one wide bite in a side; its thickness, a slipped piece. Never larger than the square, so the floor she stands on stays as it was. The core is two big triangles: far away the arena kit draws only triangles
  above `TS.big`, and a fan of thin ones then leaves holes. No triangle without an area: that is a black pixel.
- **Which slabs lie** in a Battleground yard: `bgSlabs(i)` (12zzzzz_bghomes). **Turf over a floor's border**: add rows to `edgFloors()`; they go into the ground's own mesh (no draw).
- **A floor that ends at a wall, a kerb or another floor, in ANY kit** (build 3): `edgDrifts(path, o)` lays long low drifts along the border, with gaps: high only right at the wall, thin after a hand's breadth, a torn rim whose narrow tongues run along the floor's joints (`o.snap`), crumbs in front, a few lumps. It returns quads; put them into a mesh that is there already (no draw).
  `edgDriftFloor(floorMesh, size, [[path, o]], o)` = into the floor's OWN mesh, so it has the floor's material, picture and light (drive lot, wreck yard, breakaway lot, dummy yard). Chip yard: loose stones only (`only: 1`, material 8; its material 44 grows moss, and a heap there looked like creased card). `edgDriftGeo(path, { only: 1 })` = loose stones alone, for the box kit (bike track). `edgBox(x0, z0, x1, z1, y)` = a room's four walls.
  LEARNT: a smooth oval, or a colour that is not the floor's, is WORSE than the straight line: the eye goes right to it. Look at it from her own camera, by day and by night.
- **A sheet that lies on a floor** (a dirt patch): `edgRag(geometry, w, d)` lets its rectangle's rim wander. In use: the drive lot's dirt. The grip still asks the old rectangle.
- **Left to do (broken edges)**, worst first: the bike track's kerb line; metro's straight neon kerbs (old city style); the floors of mech and home portal, which stop in the air; painted lines and neon island kerbs in the drive lot; lone square slabs inside the Battleground yards; the lake bridge's landings; the food pit's threshold; street corners without a kerb; far away every broken rim is straight again. Not seen: the new hub's floor, `sb=construct`.
- **City streets** (`EDG_GUTTER`): dirt of changing width along the kerb, in the road's own shader. The flat violet strip at the kerb's foot is tarmac now.
- **The Pit**: dust and rust swept against the wall and the ramps' feet, painted into the floor's own picture (`bpqFloor`).
