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

## What makes a good tile (Colin, Dec 18: the sheets are loose ideas, not a list to build)

The concept sheets below are **things to draw from, not a spec**. Pull what's good, leave out the rest; we are not building every tile on them.
We work one tile at a time. Each new tile should earn its place by:
- **looking like it's in the game** (our blocks, buildings, hazard tape, the accent pieces);
- **having a function**: a verb, a challenge, a way through;
- **fitting modularly**: its faces snap to the tiles we already have;
- **being interesting**: it adds dynamics or breaks the linearity, it adds something new;
- **working with the others**: a good tile can also be a secondary tile that makes an existing one better.

Tile 1 (the moving platform): Colin's note, "looks fine" (from the frames, not yet checked in game).

## The palette: his sheet's tiles A - F (`images/reference/tiles/voxel_system_concept.jpg`)

His sheet ("Modular voxel environment system: bottom layer slice, 6-face connectivity") draws each tile as a **glass cube** with 6 faces (N / S / E /
W / TOP / BOTTOM). It shows a bottom-layer slice snapped together with an **ENTRY FACE**, an **EXIT FACE** and arrows of the path flowing through.
The single-tile palette, with the faces each would carry (proposed; we build them one at a time, his notes between):

| tile | what it is | faces (bottom layer) | status |
|---|---|---|---|
| **A** | MOVING PLATFORM: a sliding mechanism, hazard stripes | W / E open, `jump`, h 2. N / S closed | **built** (tile 1, below) |
| **B** | STAIRCASE + BREAKAWAY PLATFORMS: stairs up to a deck; platforms that crumble a beat after she lands | W open `walk` h 0, E open `jump` h 4 | **built** (batch 1: `STAIRS`) |
| **C** | DARK STRUCTURE + PORTAL: the arc + cables megastructure (the target accent look), a glowing portal to walk through | W / E open `walk` h 0; the portal links to another tile's portal (a jump across the map) | wants the Tripo arch (prompt 7) |
| **D** | MODULAR ROADWAY + BRIDGE: a road segment side to side, a bridge deck over a gap / under-road | W / E `ride` h 0 (ramps up to a 3 m deck); N / S `walk` h 0 (under it) | **built** (batch 1: `ROADWAY`) |
| **E** | NATURAL: pond + hill | open on all four, `walk` h 0; the hill top a `climb` | **built** (batch 1: `POND`) |
| **F** | OPEN AIR / SKY: no ground, clouds, a floating ship | W / E open `fly` / `jump` at height; BOTTOM open (a fall) | the ship as a moving platform (A's mechanism) |

The sheet also shows a **beacon** (a red light on a post) at a junction: a waypoint marking where the path turns. That's worth a tiny tile prop
later, for wayfinding.

Debug view idea (from the sheet): draw each tile's glass cube + its open faces as arrows (a perf switch in `?sb=city2`), so a laid path reads at a
glance.

## The long palette (his six further sheets, `images/reference/tiles/voxel_*.jpg`; ideas to pull from, not a build list)

All the sheets use **32 m cubes** (our tile size). Two of them stack **3 tiers**: Z = -1 (a lower chasm, below the street), Z = 0 (the street /
mid level) and Z = +1 (the upper sky level). So layers run -1 / 0 / +1, each 32 m, and a TOP / BOTTOM face joins tiers. `grid_layout_AtoG` lays
tiles A - G on the floor grid with a valid route (IN -> A -> B -> C -> D -> E -> OUT, entry W, exit E).

**How to read this list:**
- Faces are written as `side: verb @ height` (h in m above the tile floor); `-` means closed.
- "Tz" is the tier.
- The Tripo column says what model the tile needs; `blocks` means our own block / street kit is enough.

### City (`editor_outpost_arch`, `grid_layout_AtoG`, `system_concept`)

| id | tile | faces (W / E / N / S / top / bottom) | Tripo |
|---|---|---|---|
| A | sliding hazard platform (BUILT) | jump@2 / jump@2 / - / - / - / - | blocks |
| B | scaffold stairs + breakaway gantry | walk@0 / jump@6 / - / - / - / - | "steel scaffold stair tower, 2 flights, yellow handrails, grated landings, hazard tape" |
| C | dark arch portal (landmark) | walk@0 / walk@0 / - / - / - / - (+ portal link) | prompt 7 (the megastructure arch) |
| D | elevated highway / suspended roadway | ride@6 / ride@6 / - / - / - / - | blocks + street kit (a raised `streetGeo`, pillars) |
| E | pond + hill (natural) | walk@0 all four | prompt 1 / 2 / 4 (rock island, knoll, pond basin) |
| F | open-air sky cube: a ship lowering a crate | jump@6 / jump@6 / - / - / - / fall | "boxy cargo dropship hovering, winch cable, a wooden crate hanging" |
| G | breakaway hazard platforms | jump@3 / jump@3 / - / - / - / fall | blocks (they crumble a beat after she lands) |
| H | multi-storey outpost / habitat building | walk@0 / walk@6 (roof) / walk@0 / - / - / - | "stacked cyberpunk outpost, 3 storeys, balconies, pipes, a neon shop sign, rooftop deck" |

### Factory tiers (`chasm_factory_skyrail_3tier`, `industrial_megafactory_3tier`)

| id | tile (tier) | faces | Tripo |
|---|---|---|---|
| F1 | lower dock + sludge canal (Tz -1) | walk@0 / walk@0 / - / - / up (lift) / - | "industrial canal dock, sludge water, a cargo barge with containers, a yellow dock crane" |
| F2 | vertical lift shaft + spiral gantry (Tz -1..+1) | walk@0 / - / - / - / climb / climb | "open steel lift shaft frame, cage elevator, spiral stair wrapped round it" |
| F3 | magnetic conveyor + smelter rig (Tz 0) | walk@0 / walk@0 / - / - / - / - | "factory floor, conveyor belt, glowing orange smelter, robot arms, hazard floor stripes" |
| F4 | sky-rail bridge + junction (Tz +1) | ride@0 / ride@0 / - / - / - / - | "elevated mag-rail track junction, gantry arch over it, a small 2-car rail tram" |
| F5 | heavy pipeline junction + pump (Tz 0 / -1) | climb / climb / - / - / - / - | prompt 19 (pipe bundle), plus "pump house with valve wheels" |
| F6 | multi-level factory outpost (Tz 0) | walk@0 / walk@6 / - / - / - / - | "two-storey factory control block, satellite dish, solar panels, neon sign" |
| F7 | collapsed hazard breakaway (Tz 0) | jump@2 / jump@2 / - / - / - / fall | blocks (a collapsing floor, rope-net remains) |
| F8 | sky-highway overpass + interchange (Tz +1) | ride@0 / ride@0 / - / - / - / - | blocks + street kit (a curved raised road) |
| F9 | void portal landmark (Tz 0) | walk@0 / walk@0 / - / - / - / - | "massive industrial portal frame, hazard bands, violet void energy, cables" |
| F10 | sub-level slum (Tz -1) | walk@0 / walk@0 / walk@0 / - / - / - | "makeshift shanty stack, corrugated sheets, string lights, ladders" |
| F11 | sky-ship dock + crane (Tz +1) | walk@0 / fly / - / - / - / - | prompt 16 (docked freighter), plus "tower crane on a dock pad" |

### Sky (`sky_station`: floating tiles, NO portals)

| id | tile | faces | Tripo |
|---|---|---|---|
| S1 | moving sky-gantry | jump@0 / jump@0 / - / - / - / fall | blocks (A's mechanism on a floating deck) |
| S2 | mooring tower + spiral stairs | climb / walk@12 / - / - / - / - | "slim mooring mast, a spiral stair round it, a docking ring at the top" |
| S3 | aerial tram + rope suspension bridge | walk@0 / walk@0 / - / - / - / fall | "rope suspension bridge with plank deck; a small cable-car gondola" |
| S4 | cloud-harvester aerostat | jump@6 / jump@6 / - / - / - / fall | "blimp-like aerostat with collector fins and a hanging platform" |
| S5 | mag-lev track | ride@0 / ride@0 / - / - / - / - | blocks (a rail line + a moving car) |
| S6 | solar outpost | walk@0 / walk@0 / - / - / - / - | "small floating outpost, solar panel wings, antenna" |
| S7 | wind turbines | walk@0 / walk@0 / - / - / - / - | "slender wind turbine, 3 blades, cyberpunk paint, blinking tip" |
| S8 | pure cloud cube (air) | fly all four / - / fall | prompt 6 (cloud bank) |

### Hydro (`hydro_reclamation`; fits the nature theme)

| id | tile | faces | Tripo |
|---|---|---|---|
| H1 | gantry crane | walk@0 / walk@0 / - / - / climb / - | "harbour gantry crane, rail wheels, hazard stripes" |
| H2 | wind-turbine scaffold | climb / climb / - / - / - / - | the S7 turbine on a scaffold |
| H3 | sluice spillway + waterfall | walk@0 / walk@4 / - / - / - / - | "concrete sluice gate, a spillway with a waterfall notch" |
| H4 | overgrown greenhouse dome | walk@0 / walk@0 / walk@0 / - / - / - | "glass geodesic greenhouse dome, broken panes, overgrown with vines and trees" |
| H5 | mag-lev rail (hydro) | ride@0 / ride@0 / - / - / - / - | blocks (S5) |
| H6 | flooded canal + barge | ride (barge) / ride / - / - / - / - | "flat river barge, cargo crates, a small wheelhouse" |
| H7 | silos + pipes | climb / walk@0 / - / - / - / - | "row of industrial silos linked by catwalks and pipes" |
| H8 | harbour outpost | walk@0 / walk@0 / walk@0 / - / - / - | "harbour office on stilts, a jetty, rope coils, a neon sign" |

## Adding a tile (for Colin: how you hand one over)

You can hand a new tile over in any of these ways. Pick whichever is quickest:

- **A description** in plain words: what's on the lot, what she does there (the verb: jump, ride, climb, skate...), and which sides she gets in and out.
  "Two towers with a rope bridge, in from the W at street level, out the E from the bridge" is enough.
- **A sketch**: a top-down scribble of the 32 x 32 m square, with the streets on its four edges. Mark the in / out sides and roughly how high things
  are. Drop it in `images/reference/tiles/` (any name), or paste it in chat.
- **A model**: a Tripo / .glb file for a set piece. Put it in `models/tiles/` and say what it is. The tile is then built around it from our blocks.

What happens next (our side): the tile becomes **one row** in the registry at the top of the tile section in `src/12q_city2.js` (`CT2T`), plus one
build function next to tile 1's:

```js
MYTILE: { id: 'MYTILE', name: 'ROPE BRIDGE', what: 'two towers, a bridge between',
  faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'walk', h: 6 }, N: { open: false }, S: { open: false } },
  weight: 1, build: c2RopeBridge, status: 'new' },
```

- `faces`: the four sides as the tile is built (N is -z, W is -x). See "Faces" above.
- `weight`: how often TILE FILL picks it. 1 is normal, 2 is twice as often, 0 keeps it out of the fill while it's being tuned.
- `build`: draws the tile in tile-local metres (`u` along it W -> E, `v` across), so the fill can lay it either way round for free.

Once a tile is in the registry, it shows up across CITY 2 straight away under TILE FILL.

## TILE FILL (Dec 18: "the world just choose one of those for every block")

`?sb=city2`, perf MISC **TILE FILL: OFF / SOME (1 lot in 3) / ALL** (default ALL; reload to rebuild). The story city is untouched.

- Every city lot (one chunk) picks a registry tile at random, weighted by `weight` and **seeded by its chunk**, so a lot that streams out and back
  in comes back as the same tile.
- **Face matching:** each lot tries its tile both ways round (as built, or flipped so W <-> N and E <-> S) and scores each against the
  neighbours' first pick:
  - open face meets open face, same verb (or `walk`), heights within 0.5 m: **+1**;
  - open face runs into a neighbouring tile's closed side (a dead end): **-1**;
  - a plain street lot next door: **0**.
  The better way round wins. If both ways score -2 or worse, the lot stays a **plain city lot**.
- The hub (within ~3.5 chunks of the centre) stays the story city. The hand-placed tile 1 at chunk (6, 6) stays where it is; her start is on its
  W street.
- The perf MISC status line counts the lots: tiles, flipped, and plain (dead ends).
- With one tile in the registry, ALL is honest but repetitive: every lot is a moving platform. It starts to look like a world once there are
  three or four tiles with different faces. That's the point of adding one or two a day.
- Debug: `JAX.CT2F` (mode, counts, the pick per lot), `JAX.CT2T` (the registry), `JAX.CT2.fog = [near, far]` (pushes the fog out for aerial frames).


## Batch 1 (Dec 18): B, D, E, G from the sheets

Colin's go: "eight sheets, 12 tiles each -- when are we gonna start building those?" From here on, tiles come in batches of 3-5 a build, straight from
the sheets. The contact sheet (`images/feedback/tiles_batch1_contact.jpg`) puts each one next to its sketch.

| registry id | sheet | what she does there | faces (W / E / N / S) |
|---|---|---|---|
| `STAIRS` | B / [02] | a steel stair (10 m run, 6 m up, yellow rails) on scaffold to a 6 x 6 m deck, then two breakaway slabs stepping down toward the E street | walk@0 / jump@4 / - / - |
| `ROADWAY` | D / [04] | a 6 m road deck 3 m up with ramps down to both streets: ride or skate over it, or walk N-S under it | ride@0 / ride@0 / walk@0 / walk@0 |
| `POND` | E / [05] | a terraced mossy hill (four 1 m steps to a 4.2 m lookout) and a three-pool pond with a stone rim and lily pads | walk@0 on all four |
| `BREAK` | G / [07] | two 3 m ledges (a ramp up each one's outer side), four BREAKAWAY slabs between them over a hazard floor: each shakes 0.55 s after she lands, drops, and is back 4.5 s later | jump@3 / jump@3 / - / - |

- They're built from painted blocks (one draw per style per tile, no block budget) with box colliders. Ramps and stairs use the jump kit's surface, so
  she walks them and the skates / bike ride them.
- Not yet: the pond's waterfall from the sheet, and B's second stair flight.
- C (the portal) is still waiting on the Tripo arch. F (an open-air sky cube) needs a tile with no ground, which the world can't do yet.
- **Preview one tile everywhere:** `localStorage['jax.c2only'] = 'POND'` (any registry id), then reload `?sb=city2`. Clear it to get the mix back.

## Batch 2 (Dec 18): the sky-station sheet [02] [03] [07] [08]

The contact sheet is `images/feedback/tiles_batch2_contact.jpg`. All four are built from our own blocks on the street level (the sheet floats
them in the sky; that needs no-ground tiles, which come later).

| registry id | sheet | what she does there | faces (W / E / N / S) |
|---|---|---|---|
| `ROPE` | sky [03] | two 7 m towers (a stair up each one's outer side) and a plank-and-rope bridge slung between them, sagging 1.2 m at mid-span | walk@0 / walk@0 / - / - |
| `TOWER` | sky [02] | a slim 13 m mast, a 44-tread spiral stair round it, a lit round lookout deck and an antenna: the climb, and a landmark (weight 0.7) | walk@0 on all four |
| `OUTPOST` | sky [07] / city H | a two-storey outpost (6 m block + a 3.5 m wing), lit windows, an outside stair to the roof deck, a tilted solar array | walk@0 / walk@0 / walk@0 / - |
| `WIND` | sky [08] | a railed deck (0.5 m, a step up) with three slender turbines, blades turning, tips blinking: a landmark plaza (weight 0.7) | walk@0 / walk@0 / - / - |

- Not yet: the sheet's cable-car gondola over the rope bridge, and the tower's docking ring.

## Batch 3 (Dec 18): conveyor, skate plaza, collapsed walkway + fewer plain lots

The contact sheet is `images/feedback/tiles_batch3_contact.jpg`. Every side of these three is open (`walk@0` or `skate@0`), so they connect to
anything.

| registry id | sheet | what she does there |
|---|---|---|
| `CONVEYOR` | factory [02] / F3 | two raised belts (0.4 m) running opposite ways that CARRY her at 4 m/s, a glowing smelter with a stair onto its roof, robot-arm posts |
| `SKATE` | (his skate verb) | a painted concrete pad with a 1.2 m funbox (ramps both ends), two curved KICKERS (real launches), a cyan-coped ledge, manual pads |
| `COLLAPSE` | F7 | a 2.5 m walkway on posts (a stair up each end) whose middle has come apart: two breakaway slabs, a 1.6 m gap over a sagging rope net |

- **Fewer plain lots:** a lot now goes plain only when both ways round score -2 or worse, so one dead end is just a closed side. Before this, 17 of
  34 lots went plain; after it, 1 of 34.
- **The roadway** is now painted asphalt (a lighter grey with white edge lines) instead of near-black.

## Skate, more of it (Dec 18: "skating is his favourite part")

- `BOWL` **SKATE BOWL**: four 2.4 m quarter pipes facing in round a flat bottom (05z's vert surface: the skates ride up, carve and air out; on foot
  she climbs its steps), a coped deck all round the rim, a ramp up onto the deck from the W and E streets, and two grind rails on the N and S decks.
  Open all round.
- `SKATE` now has two **GRIND RAILS**: a 16 m flat rail across the plaza and one along the funbox top.
- Rails are the game's own (07c `grRail`, caught with the swipe down), registered per chunk, so they unload with it. Frame:
  `images/feedback/tiles_skate_bowl_rails.jpg`.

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
