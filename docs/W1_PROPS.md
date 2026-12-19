# WORLD 1, SECTOR 01 -- PARTS #3 BREAKABLES + #4 STREET PROPS (`src/12s_w1props.js`, prefix `w1bp` / `W1BP`)

Owner: the breakables + props worker. The layout worker places them (the API below); the building-kit worker owns buildings; this part owns everything on the street.
Plan: docs/WORLD1_KIT.md. Sizes: docs/MOVE_TABLE.md (low cover .7-1.5 m from 07e COVER, a standing jump 2.2 m, her 1.7 m).

## Step 1 (this build): THE PARTS SHEET -- `?sb=w1props`
Every part on a shelf in the void (no city chunks), a street stand-in (pavement + wet road tiles, a lit kerb), labels with each part's cost, and a BREAK TEST
(a 10 m x 3 m x 1 m barrier with a barrel at its foot). Bar at the top: BLOW THE BARREL, BLAST THE WALL, RESET, DAY, NIGHT.
Frames: `node tools/w1bpshot.mjs [out-prefix]` (day + night views of every part, the break sequence, every program compiled in play).

## The parts
| part | what | tags | draws (ALL of that part in the sector) | tris each |
|---|---|---|---|---|
| BRICK (`w1brk` cell family) | a .5 m chipped-bevel orange brick, hand-painted face (textures/w1/brick_orange.webp) -- a real cell on the game's block system | breakable, solid | 1 per 32 m square (the cell shards) | 108 |
| BARREL | the game's own red barrel (01 addBarrel / 05i): fuse, chain, blast, pieces | explosive | the game's | -- |
| LAMP (cyan / pink) | 5.6 m post, swan-neck bent head, neon tube under the hood + lit hood edges, junction box, two neon lines up the post, bolted base; flickers, stutters when hit, can break (strobes) | pole | 2 (body + glow) per colour | 968 |
| CRATE | 1.2 x 1.1 x 1.2: gunmetal frame, orange corner caps, stencil panels, hazard seal, lit status strips, skids under it | cover, perch | 2 per colour | 1472 |
| BOLLARD | .95 m tapered post, hazard band, domed cap, lit ring, bolted flange | cover, perch | 2 per colour | 714 |
| VENT | 1.4 x .55 x 1.4 open-top housing, grille bars over a SPINNING FAN (its own pool: +1 draw), a light down the shaft, louvers, a pipe; steam puffs | perch | 2 + 1 (fan) | 1516 + 320 |
| RUBBLE | a heap of broken brick lumps, purple stone slabs, bent rebar, a broken pipe | perch, cover | 1 per shape | 1700 |
| HOLO SIGN (4 faces) | projector base + posts + an additive holographic screen (textures/w1/holo_atlas.webp: arrow / shop / data / warning), lit frame; flicker, glitches when hit | cover | 3 per face | 418 |
| CABLES | sagging cables between any anchors, orange sleeves, lit rings, DATA BEADS running along them | -- | 2 per cable set + 1 (beads) | ~520 per span |
| PUDDLE (4 shapes) | a glossy wet patch on the painted wet-asphalt tile (its neon streaks + the sky in it), a darker soaked rim | -- | 1 per shape | 54 |
| SCORCH | a charred decal (pooled 24, the oldest re-used) | -- | 1 | 2 |

Materials: `body` (the props atlas textures/w1/props_atlas.webp, 4 x 4 hand-painted tiles, vertex tint), `wet` (the same program, glossy), `glow` (unlit HDR,
per-instance colour = the flicker), `holo` (additive), `scorch`; the brick = the kit's orange-cell patch chain (glowPatch + cellRot: one cache key). All instanced,
all in the warm-up group (built at load, hidden): **0 programs compiled in play from this part** (measured: the only in-play compiles in the sandbox are the sky's
PMREM + the DAY sky, not this part's).

## The break (reuses the game's block system, not a fork)
- A brick is a cell: shots / melee / blasts carve it, `collapse` drops what lost its support, the debris is the game's (brick-painted chips that tumble, pile, settle, sink).
- Bricks are placed at RUN time (not recorded): a broken barrier STAYS broken (no self-rebuild) -- a route opens for good.
- On top (this part): BRICK DUST where bricks went, the SURVIVORS next to a blast SCORCHED (their cell tint), and a blown barrel leaves a FIRE that burns down
  over 7 s (05 fireEmit), a SCORCH mark under it and a RING OF SPARKS (03c ringFx + spark puffs). All pooled.

## API (world metres; the layout worker turns its sector frame into world with `secTf`)
- `w1bpPlace(id, x, y, z, rotY, o)` -> record `{ id, p, ry, tags, st }` (its STATIC box on the real shape; quarter turns swap the box). `o.col` 'cyan' | 'pink' | 'amber' | 'violet', `o.face` 0-3 (holo), `o.seed` (rubble / puddle shape), `o.solid: false`.
- `w1bpWall(x0, z0, x1, z1, y0, y1, { gaps(i, j, k, I, J, K) })` -> `{ sid, n }`: a brick barrier / block; `gaps` true leaves a hole (a ragged top, a broken corner).
- `w1bpCables([[a, b, sag, col], ...])` -> one cable set.
- `w1bpScorch(x, y, z, size)`.
- Debug: `JAX.w1bp` (W1BP, place, wall, cables, scorch, cost, time).

## Perf panel (MISC)
W1 PROPS FLICKER ON / OFF, W1 PROPS HIT REACTIONS ON / OFF, W1 BLAST SCORCH ON / OFF, and the cost line (every part: count, draws, tris).

## Next steps (each its own build, after his notes)
1. SUB-ASSEMBLIES: the barrier wall kit (straight run, end caps, a ragged top, a T, a corner), the BLASTED BUILDING CORNER (a broken corner of bricks + exposed
   stone + rebar + rubble at its foot), a lamp + cable run, a crate stack (a perch climb), a holo kiosk. A broken barrier leaves RUBBLE at its foot (the part).
2. The structures placed in Sector 01 with the layout worker: barriers that open a path / a shortcut, the barrels at them.
3. Melee hits on the props; a far LOD for the lamps / holo signs.
