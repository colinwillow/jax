# TILES: the world as modular squares (Colin, Dec 18 2026)

The world is made of big modular **TILES**. Colin calls them voxels: "a plot of existence", not necessarily land. A tile can be pure air, a cloud, a
pond, a grassy knoll, one building or four, or one road segment running side to side. Each tile is like one cube of a Rubik's cube: it has **6 faces**
you can enter or exit through. Tiles have no walls; they slot together. **For now only the bottom layer is used (2-D).**

> "Don't plan the grid out at all. Work on ONE piece at a time." A logic pass, then an organisation pass, then a look pass. One tile, his notes,
> then the next.

**Where:** `?sb=city2` (DEV PLACES: CITY 2 (TILES)), `src/12q_city2.js`. It is a **duplicate** of the story city.
- The story city is NOT touched. `01_world.js` and `02_mega.js` are byte-for-byte unchanged.
- `12q_city2.js` holds a verbatim copy of the city's chunk generator (`c2GenChunkG`). Only under `?sb=city2` does it swap in for `genChunkG`.
- A tile then takes over its chunk's lot; every other chunk is the story city as it is.

## Size: 32 m (one streaming chunk)

| | |
|---|---|
| footprint | **32 x 32 m**, exactly one city chunk (`CH.size`), so tiles stream, unload and seed like chunks do |
| streets | the city's streets run on the tile EDGES (5 m road + 1.6 m sidewalks), so the buildable interior is ~25 x 25 m |
| height band | 32 m a layer (later layers stack on top: layer 1 = 32 - 64 m) |

Why 32 m, from the move table:
- a run is 6.8 m/s, so 4.5 s to cross;
- a single jump is 2.4 m up and ~5.6 m across at a run;
- a double jump is ~5.6 m up and ~9 m across;
- skates are 18 m/s with a 3.9 m ollie;
- a KICK ramp's flight is ~12 m, a LAUNCH ~13 - 26 m;
- the bike and jet are faster still.

A tile has room for a **gap she can't jump** (> 9 m) *and* the thing that gets her across, a run-up for a skate launch, or a 2 - 3 storey building
with its approach. One verb per tile, sometimes two.

## Faces: how each is tagged

Each face (W, E, N, S now; TOP and BOTTOM when layers come) carries:

```js
W: { open: true, path: 'jump', h: 2, w: 8 }
```

| tag | values | meaning |
|---|---|---|
| `open` | true / false | can she pass through this face at all |
| `path` | `walk` / `jump` / `ride` / `skate` / `climb` / `fly` / `none` | the VERB that crosses it (what the tile next door must accept) |
| `h` | metres above the tile's floor | the height she enters / leaves at (a ledge, a deck, the street = 0) |
| `w` | metres | how wide the opening is (centred on the face) |

## How tiles snap

- Two tiles snap on a shared face when both sides are `open`, the `path` verbs agree (a `jump` face takes `jump` or `walk`), and the heights
  match within reach: the receiving side's `h` is within a single jump (2.4 m) above, or anything below.
- A run is a chain of snapped faces. For example: STAIRS (`E: walk, h 0 -> 6`) + MOVING PLATFORM x 3 (`W / E: jump, h 6`) + BUILDING (`W: jump,
  h 6`). She enters left, exits right.
- **Later**, a generator lays a PATH across the map, then fills each square with a tile whose faces match the path (enter W, exit E). Squares
  off the path take any tile whose closed faces face the path.
- The streets on the edges stay walkable either way: a `closed` face only means the tile's *content* has no way through on that side.

## The palette: his sheet's tiles A - F (`images/reference/tiles/voxel_system_concept.jpg`)

His sheet ("Modular voxel environment system: bottom layer slice, 6-face connectivity") draws each tile as a **glass cube** with 6 faces (N / S / E /
W / TOP / BOTTOM). It shows a bottom-layer slice snapped together with an **ENTRY FACE**, an **EXIT FACE** and arrows of the path flowing through.
The single-tile palette, with the faces each would carry (proposed; we build them one at a time, his notes between):

| tile | what it is | faces (bottom layer) | status |
|---|---|---|---|
| **A** | MOVING PLATFORM: a sliding mechanism, hazard stripes | W / E open, `jump`, h 2. N / S closed | **built** (tile 1, below) |
| **B** | STAIRCASE + BREAKAWAY PLATFORMS: stairs up to a deck; platforms that crumble a beat after she lands | W open `walk` h 0, E open `jump` h 6 (up and out); or the reverse | next, after his notes on A |
| **C** | DARK STRUCTURE + PORTAL: the arc + cables megastructure (the target accent look), a glowing portal to walk through | W / E open `walk` h 0; the portal links to another tile's portal (a jump across the map) | wants the Tripo arch (prompt 7) |
| **D** | MODULAR ROADWAY + BRIDGE: a road segment side to side, a bridge deck over a gap / under-road | W / E open `walk` / `ride` / `skate` h 0 (or a raised bridge at h 6); N / S closed | the city's street kit (`streetGeo`) |
| **E** | NATURAL: pond + hill | open on all four, `walk` h 0; the hill top a `climb` | the nature pieces (pond stones, garden trees) |
| **F** | OPEN AIR / SKY: no ground, clouds, a floating ship | W / E open `fly` / `jump` at height; BOTTOM open (a fall) | the ship as a moving platform (A's mechanism) |

The sheet also shows a **beacon** (a red light on a post) at a junction: a waypoint marking where the path turns. That's worth a tiny tile prop
later, for wayfinding.

Debug view idea (from the sheet): draw each tile's glass cube + its open faces as arrows (a perf switch in `?sb=city2`), so a laid path reads at a
glance.

## Tile 1: MOVING PLATFORM (built)

```js
MOVPLAT: { faces: { W: { open: true, path: 'jump', h: 2 }, E: { open: true, path: 'jump', h: 2 }, N: { open: false }, S: { open: false } } }
```

- Two **LEDGES** sit inside the sidewalks, 4 x 8 m, **2 m up**, a single jump onto them from the street. They are our blocks, breakable: hollow,
  with hazard-striped sides, a magenta rim and pink / black hazard tape on the faces toward the gap.
- The ledges are **17 m apart**, out of reach of any jump (a double jump at a run is ~9 m).
- The **DECK** is a 5 x 5 m plated platform, flush with the ledges (2 m). It has hazard tape on its edges, a cyan glow and pink thruster pods under it.
- It **rests 0.8 s** at each face and **glides 6 s** (eased) between them. It carries her, on foot or on skates, while she stands on it. It is a
  real collider (a STATIC box that moves with it).
- **Measured** (headless): she rides from the W stop (x 186.8) to the E stop (197.1) at deck height (2.04 m) the whole way, both day and night.
  At the tile the cost is 246 - 278 draws and 139k - 170k tris. That's the whole streamed city around it; the tile adds 4 meshes and ~1.1k cells.

## The look (his screenshots: `images/reference/tiles/`)

- The base is our blocks, the new breakable real buildings, platforms and hazard-tape blocks.
- The target accent style is `look_accent_arch_TARGET.png`: the huge dark curved structure with the pink arc and hanging cables, behind the hero in
  the rain. Many accent pieces like it come from Tripo: platforms, building parts, ships, gateways.

## Tripo prompt list (first batch: accent pieces)

Style line for every prompt: *hand-painted stylized game asset, cyberpunk, dark violet-grey metal and stone, magenta / hot-pink neon trim and cyan
accent lights, chunky readable silhouette, clean low-poly topology, no ground plane, no characters, single object centred.*

**Landforms (bare, to dress tiles)**
1. A floating rock island, flat walkable top (about 12 m across), jagged hanging underside, a few glowing cyan crystals in the cracks.
2. A grassy knoll with an exposed rock shelf on one side, a small cave mouth.
3. A stepped mesa: three flat terraces, ochre rock with violet shadows.
4. A shallow pond basin: a rock rim with a lip, a stepping-stone path across (stones separate).
5. A cliff edge slab with a waterfall notch: a flat top and a sheer face.
6. A cloud bank chunk: a soft stylized cumulus, pink-lit underside (for air tiles).

**Structures (the accent pieces)**
7. A huge curved megastructure ARCH, dark ribbed metal, a pink neon arc along its inner curve, heavy cables hanging off it (the TARGET look).
8. A gateway / portal frame: two tall pylons and a cross-beam, hazard-stripe bands, a magenta energy seam.
9. A hovering platform: a hexagonal deck plate, under-thrusters, a railing on one side, pink running lights.
10. A moving cargo platform: an industrial deck with a hazard-taped edge and four corner thrusters.
11. A broken skyway segment: a road deck snapped at both ends, rebar and cables dangling.
12. A tower top crown: a cyberpunk roof cap with antennae, satellite dishes, a pink-lit billboard frame.
13. A catwalk bridge: a narrow truss with grated floor and cable handrails, 20 m long.
14. A staircase tower: a square stair core climbing 3 storeys, open sides, neon step edges.
15. A wrecked dropship hull, nose down, panels missing, pink interior glow (a landmark).
16. A docked hover-freighter: a long boxy cargo ship with engine pods, parked (an accent for a roof).
17. A hive-pod cluster: organic-mechanical pods on struts, magenta glow (for combat tiles).
18. A billboard gantry: a large frame spanning a street, a blank screen panel (we put our art on it).
19. A pipe and vent bundle: industrial pipes bending over an edge, steam vents.
20. A ruined monolith: a tall cracked slab with engraved panels and a dim pink core.

**Next** (after his notes on tile 1): STAIRS (street to 6 m), then a BUILDING-TOP tile, then the first hand-placed run (stairs, 3 platforms, a
building) before any generator.
