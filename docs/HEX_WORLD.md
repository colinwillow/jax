# HEX WORLD: one explorable procedural world of HEX PLOTS (Colin, Dec 18 2026)

> "Every jack-in I want to explore a NEW place. I make something new, put it in the array of things, and it's randomly populated so I go find it."

There is ONE world, tiled with hexagon plots. Every sandbox we have built becomes a **piece**: an entry in one table, the REGISTRY. Each jack-in
generates a new seeded layout: roads along the plot borders, the pieces placed by tags and adjacency, a blended ground so the hexes never show,
and a goal in every plot that reports to the world's objective layer. Adding a piece is one table row and one builder function.

**The target is Colin's concept sheet:** `images/reference/hexworld/hex_world_concept.png`. Hex regions are raised **plateau ISLANDS** with cliff edges
and waterfalls, floating in a sea of pink / purple clouds under a huge pink moon and a ringed sky, with **thin cyan neon seams** on the hex borders
and mixed biomes per tile (ochre desert mesas, green grass, pink-blossom forest, dark city clusters). **HQ / HUB sits at the centre.** The tile flow is
1. a base tile (same size), 2. add a sandbox (terrain, structures, gameplay), 3. blend & variety (merge, scale, cluster).

Code: `src/12p_hexworld.js`. Sandbox: `?sb=hexworld&seed=N` (DEV PLACES: HEX WORLD). The main game boots it with the perf switch
**PERFORMANCE: WORLD: HEX** (`jax.world`, read on the next jack-in). Colin decides when it becomes the default.

## 1. The hexes

- **Pointy-top axial** coordinates (q, r). **Size R = 40 m** (centre to corner; 69 m across the flats, 80 m corner to corner): a plot is a
  city block, a garden or a pond, a little bigger than a 32 m streaming chunk.
- A world is **7 - 19 hexes** for now (slice 1), grown from the centre as a random connected blob within radius 3. Later the blob simply
  keeps growing as she explores (the plan is seeded per hex ring, so it can extend without changing what is already there).
- `hxCtr(q, r)`, `hxAt(x, z)` (world point to hex) and `hxCorner(q, r, i)` are the only hex maths.

## 2. The REGISTRY (one row a piece)

```js
{ id: 'pond', cat: 'EXPLORE', hexes: [[0, 0]], tags: ['water', 'nature'], near: { nature: 3 }, avoid: ['hive'], rarity: 2, min: 1, max: 2,
  cover: { c: 'sand', amp: .4, bowl: 2.4 },
  build: I => hxPond(I),                       // entity pieces: built when she comes within HXW.build m (110)
  lots: I => [...],                            // block-building pieces: lots emitted with the streaming chunks (cells)
  point: { mission: 'ACTIVATE', text: 'HOP THE STONES TO THE ISLAND', done: (I, P) => ... } }
```

| field | meaning |
|---|---|
| `id` | its name (on the map, in the HUD) |
| `cat` | its TILE TYPE (the sheet's colour code, table below) |
| `hexes` | its FOOTPRINT: axial offsets from its anchor. `[[0,0]]` is one hex; `[[0,0],[1,0],[0,1]]` is a 3-hex triangle (a district, a racetrack or stadium later) |
| `tags` | what it is: city, nature, water, hive, landmark, filler... |
| `near` | adjacency LIKES: tag -> a weight bonus for each neighbouring hex that carries it (a pond likes nature next to it) |
| `avoid` | tags it never sits next to (no pond beside a hive) |
| `rarity` | the base weight (higher = more often) |
| `min` / `max` | how many a world must have / may have |
| `cover` | the ground under it: a colour (HXC: city, grass, meadow, sand, plate, moss), a height amplitude `amp` (rolling ground), a `bowl` depth (a pond's dip) |
| `build(I)` | builds an ENTITY piece (meshes, colliders, enemies). It returns what to tear down. `I` = the instance: `c` (centre), `hexes`, `seed`, and the piece's own state |
| `lots(I)` | returns block-building LOTS for a city-type piece. The chunk build emits them as cells (hollow, `MEGA.cgHollow`), so they stream with the world |
| `point` | its GOAL: `mission` (its MISSION TYPE, table below) + a text + a test, run every frame once the piece is near. Done -> "PLOT CLEARED (n / m)" |
| `centre` | the HQ / HUB: always placed on the centre hex |
| `low` | sits lower than its neighbours (a pond's plateau) |

**TILE TYPES (`cat`)**, coloured as on the sheet's generation map (the map frame tints each hex by them):

| cat | colour | what goes there |
|---|---|---|
| `HQ` | violet | HQ / HUB: the centre. Headquarters / armory, the landing pad, the missions board later |
| `COMBAT` | magenta | COMBAT / HIVE: hive nests, the orbital sphere's guards, boss plots |
| `PUZZLE` | purple | PUZZLE / PLATFORMING: the sentry-cube puzzle tower (turret clams), parkour climbs |
| `EXPLORE` | cyan | EXPLORATION / BIOME: natural biomes, gardens, ponds, mesas, blossom forest, city blocks to climb |
| `EVENT` | pink | EVENT / SPECIAL: the orbital sphere event, timed pieces, rare visitors |
| `LARGE` | gold | LARGE AREA (multi-hex): district, racetrack, stadium / arena, bridge district, industrial complex, ruins / megastructure |

**MISSION TYPES (`point.mission`)**, the sheet's five:

| mission | the goal | slice 1 |
|---|---|---|
| `COLLECT` | gather resources | the world's 3 SHARDS on the filler plateaus (one plot for all 3) |
| `ELIMINATE` | clear a hive / a boss | (hive nest, next) |
| `ACTIVATE` | switches, nodes, platforms | the pond's stones, the clam climb (shut the clams, climb them) |
| `EXPLORE` | find an entrance / a hidden area / a summit | report in at HQ, find the spring, climb the tallest tower |
| `RETRIEVE` | open a sphere / a crate | (the orbital sphere, next) |

**To add a piece:** write its builder (anything that can be placed at `I.c`: most sandboxes already build at a spot) and add one row.
That's all. The generator will find it.

Slice 1's pieces:

| piece | footprint | tags | point |
|---|---|---|---|
| `hq` | 1 hex (the centre) | hq, city | EXPLORE: report in at HQ (the tower + the CYANIDE-triangle landing pad + a light beam) |
| `mesa` | 1 hex | desert, filler | none: ochre rock pillars, some climbable |
| `blossom` | 1 hex | nature, filler | none: the pink BLOSSOM trees (natTreeGeo) |
| `cityblock` | 1 hex | city | climb the tallest tower |
| `district` | 3 hexes | city, landmark | climb the district tower |
| `garden` | 1 hex | nature | find the spring (the nature sandbox's trees: `natTreeGeo`, glowing flowers, a pool) |
| `pond` | 1 hex | water, nature | hop the stepping stones to the island |
| `clamclimb` | 1 hex | hive, landmark | shut the TURRET CLAMS (`clamMake`) and climb them to the ledge |
| `meadow` | 1 hex | nature, filler | none: rolling grass between the plots |

## 3. The generator (seeded, once per jack-in / NEW SEED)

1. **The hex blob:** N = 7 - 19 hexes, grown at random from the centre.
2. **Pieces:** first every `min` piece, at the hex where it scores best. Then every empty hex in a seeded order takes a weighted pick: a
   score is `rarity` plus the `near` bonuses of its placed neighbours, and 0 if any neighbour carries an `avoid` tag. A multi-hex piece must
   fit its whole footprint on empty hexes. Anything left over is a filler.
3. **Roads along the borders:** the hex sides form a graph. A tree over it reaches every plot (BFS from the tree to each hex's corners, using
   inner sides, plus a few outer ones), then one or two loops are added. Edges chain into polylines between junctions; a Catmull curve
   through the corners rounds the hex angles into curving streets. Ends are trimmed at the junctions, and a hexagonal asphalt pad marks each
   junction. The street kit draws them (7 m road, 2.5 m sidewalks, lamps). So **the seams between plots are streets**: you meet each plot
   from its edge.
4. **Lots** for the city pieces: inside one hex each, clear of the border roads.
5. The plan takes **1 - 10 ms**.

## 4. The look and the blending (the sheet: islands in the clouds, seams glowing)

- **PLATEAUS:** every hex is an island top at its own height. The HQ is at 2 m; each hex steps 0 - 4.5 m from the one it was reached from
  (0 - 10 m), ponds sit lower, and a multi-hex piece is one level. Between neighbours the ground forms a BANK, using sharper blend weights
  (1.08 - d / R)^5, and steep banks colour to ROCK.
- **THE RIM:** past the world's last hex side, a ragged CLIFF drops 48 m to the clouds, in rock colour, darkening downward.
- **THE CLOUD SEA:** one drifting fbm plane (pink / violet) at -24 m, under everything. In the hex world the flat ground plane and the line
  sheet at y 0 are hidden; the islands are the ground. Falling off the edge, into the clouds, puts her back on the start road.
- **WATERFALLS:** a falling sheet (scrolling streaks) off the rim beside a pond / garden / blossom on the edge of the world, up to 3 a world.
- **CYAN SEAMS:** every hex side that is not under a road glows (0.6 m wide, on the bank's surface; along the rim, at the plateau's lip).
  Road sides are already outlined by the street shader's cyan edges.
- **Distance:** in the hex world the fog reaches 260 m, so islands read across the gaps. The ground has a self-lit base (half its cover
  colour), so it reads at dusk.
- Still to do for the sheet's hero view: bigger height variety (mesas, tall spires), the huge pink moon + far landmark spires + the ring on the
  horizon (sky work), and buildings with pink-lit towers.

### Blending (you never see the hexes)

- **One ground**, built per streaming chunk (a 2 m grid). At each point the **cover colour and height** are mixed from every hex near it,
  with a smooth weight (1.15 - d / R)^3, so colours and slopes cross the borders as gradients: a meadow rolls into a garden, sand fades in
  round a pond.
- **Under the roads it flattens** to street level (it eases back out over 9 m), so the roads sit on the ground and the plots rise beside them.
- Outside the world, the ground sinks gently away.
- **The neon grid** (4 m, cyan, fading with distance) is drawn on top of the ground in its shader: the calling card stays.
- Feet / skates / wheels stand on the same function (`ugFloor` -> `hxFloor`).

## 5. Streaming

- **Chunks** (32 m, the city's streamer): `genChunkG` hands a world chunk to `hxChunkG`, which builds its ground tile, the road pieces and
  junction pads whose middle is in it, and its lots (cells), staged with yields. A chunk outside the world is skipped. Unloading is the normal
  chunk unload.
- **Entity pieces** are built when she comes within 110 m of their centre (`HXW.build`). Slice 1 keeps them once built (a world is small);
  slice 2 tears them down past ~160 m with the teardown list their builder returns.
- **Budget** (measured, seed 5, headless): 166 - 216 draws, 127k - 218k tris at ground level, inside the city's **<= 250 draws /
  <= 400k tris**. Ground is 1 draw a chunk; roads ~10 a chunk; city lots use the shared block meshes (no new draws).

## 6. The objective layer

- Every piece with a `point` is a **plot**. The HUD toast on arrival names how many plots there are and the first goals. Each one done gives
  "PLOT CLEARED: <goal> (n / m)", and the NEW SEED button shows `PLOTS n/m`.
- **MISSIONS (later slice):** collect N things across plots to unlock the next place (a gate, a portal, a new ring of hexes). Missions are
  procedural too: a mission picks plots by tag ("clear 2 hive plots", "bring the seed from the garden to the city"). Getting there is part
  of it: drive the Jeep / bike, or fly.

## 7. Existing sandboxes as pieces (the backlog)

| sandbox | as a piece | footprint | the point |
|---|---|---|---|
| city grid (12m) | `cityblock` / `district` (slice 1); the full grid's avenues as a 7-hex `downtown` | 1 / 3 / 7 | climb the tower; later a landmark inside |
| nature garden + capture tower (12m_nature, 12mc) | `garden` (slice 1: its trees + a spring); next: the CAPTURE tower (weaken, seal it) | 1 | seal the generator |
| turret clam climb (05zc) | `clamclimb` (slice 1) | 1 | climb to the ledge |
| block + fracture houses (12n, mixstyles) | `houses`: a residential plot of pre-fractured houses (docs/CITY_GRID.md 2b) | 1 - 2 | bring one down / get inside |
| the board's hex plates (territory) | `plates`: a hex of the territory board | 1 | hold it |
| skate park (12l) | `skatepark`: its seeded block and line | 1 | ride the line to the power-up |
| workshop deployables | `workshop` | 1 | build / deploy something |
| floating hives + gravity sphere | `sphere`: kill the hives guarding it, it opens with loot | 1 | open the sphere |
| ARMORY (new) | a building you can go inside | 1 | get in, take the weapon |
| racetrack / stadium (new) | multi-hex | 4 - 7 | a lap / a match |

## 8. Slices

1. **(this)** The registry, the generator, border roads, blended ground + grid, chunk streaming, pieces on approach, the objective
   layer, NEW SEED, WORLD: HEX, a map + ground frames. Pieces: city block, district, garden, pond, clam climb, meadow.
2. Teardown on distance. The capture tower, skate park and fracture houses as pieces. Pond water that slows / swims (she can wade to the
   island today).
3. MISSIONS (collect across plots -> unlock), the Jeep / bike on the border roads, the world growing ring by ring.
4. Multi-hex landmarks (stadium, racetrack), the armory.
