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
| BRICK (`w1brk` cell family) | a .5 m orange brick on the kit's cell box (the look shader rounds its edges), hand-painted face with chips + mortar (textures/w1/brick_orange.webp) -- a real cell on the game's block system; BLOCK FACES draws only its exposed faces | breakable, solid | 1 per 32 m square (the cell shards) | 2 per exposed face |
| BARREL | the game's own red barrel (01 addBarrel / 05i): fuse, chain, blast, pieces | explosive | the game's | -- |
| LAMP (cyan / pink) | 5.6 m post, swan-neck bent head, neon tube under the hood + lit hood edges, junction box, two neon lines up the post, bolted base; flickers, stutters when hit, can break (strobes) | pole | 2 (body + glow) per colour | 968 |
| CRATE | 1.2 x 1.1 x 1.2: gunmetal frame, orange corner caps, stencil panels, hazard seal, lit status strips, skids under it | cover, perch | 2 per colour | 1472 |
| BOLLARD | .95 m tapered post, hazard band, domed cap, lit ring, bolted flange | cover, perch | 2 per colour | 714 |
| VENT | 1.4 x .55 x 1.4 open-top housing, grille bars over a SPINNING FAN (its own pool: +1 draw), a light down the shaft, louvers, a pipe; steam puffs | perch | 2 + 1 (fan) | 1516 + 320 |
| RUBBLE | a heap of broken brick lumps, purple stone slabs, bent rebar, a broken pipe | perch, cover | 1 per shape | 1700 |
| HOLO SIGN (4 faces) | projector base + posts + an additive holographic screen (textures/w1/holo_atlas.webp: arrow / shop / data / warning), lit frame; flicker, glitches when hit | cover | 3 per face | 418 |
| CABLES | sagging cables between any anchors, orange sleeves, lit rings, DATA BEADS running along them | -- | 2 per cable set + 1 (beads) | ~520 per span |
| PUDDLE (4 shapes) | a MIRROR (roughness .03, metal 1: the sky / env in it) over the painted wet-asphalt tile's neon streaks, a soaked concrete rim: darker than the road it sits on, so it reads on the road too | -- | 1 per shape | 54 |
| SCORCH | a charred decal (pooled 24, the oldest re-used) | -- | 1 | 2 |
| POST | a barrier end post: concrete body, hazard bands, bolted base, a blinking amber BEACON + strips | cover | 2 | ~700 |
| REBAR | bent rusted bars bursting from a break, broken concrete at the roots | -- | 1 per shape | ~400 |
| LOOT CRATE (crate `loot: true`) | a hollow crate, its inside finished, a lit power cell in it; 3 hits (shot / melee) or a blast and the LID flips open (its own pool, +2 draws) and the game's loot pops | cover, perch, pickup | 2 + 2 (lid) | ~1.5k + ~500 |

Materials: `body` (the props atlas textures/w1/props_atlas.webp, 4 x 4 hand-painted tiles, vertex tint), `wet` (the same program, glossy), `glow` (unlit HDR,
per-instance colour = the flicker), `holo` (additive), `scorch`; the brick = the kit's orange-cell patch chain (glowPatch + cellRot: one cache key). All instanced,
all in the warm-up group (built at load, hidden): **0 programs compiled in play from this part** (measured: the only in-play compiles in the sandbox are the sky's
PMREM + the DAY sky, not this part's).

## Step 2 (build 2314): SUB-ASSEMBLIES (row 3 of the sheet, the far pavement)
| sub-assembly | builder | what |
|---|---|---|
| BARRIER RUN | `w1bpBarrier(x, z, len, 'x' / 'z', { h, t, posts, seed, gaps })` | a 1 m brick barrier, a RAGGED top (bricks knocked off), an end POST at each end |
| BARRIER CORNER (L) | `w1bpBarrierL(x, z, la, lb, o)` | a run along +x, a run along +z, one shared post at the corner |
| BARRIER T | `w1bpBarrierT(x, z, la, lb, o)` | a run along +x, a stem along +z from its middle |
| BLASTED BUILDING CORNER | `w1bpBlastCorner(x, z, { w, d, h, seed })` | two 1 m walls (purple stone outside: the kit's stone cells; orange brick inside; a stone footing), the corner blown out in a jagged wedge widening upward, REBAR from the break, RUBBLE + a scorch at its foot |
| LAMP RUN + CABLES | `w1bpLampRun(x0, z0, x1, z1, every, { ry, cols })` | lamps every `every` m, cables strung head to head with data beads |
| CRATE STACK | `w1bpCrateStack(x, z, ry)` | 3 + 2 + 1 crates (1.1 m steps: each a standing jump), the LOOT CRATE on top (the reward for the climb) |
| HOLO KIOSK | `w1bpKiosk(x, z, ry, { face })` | a holo sign, a vent behind it, two bollards in front, a crate at its side, a puddle at its feet |

Also new: a barrier that loses 6+ bricks to a blast leaves RUBBLE heaps at its foot (visual only, at most 18); her MELEE reaches every prop (09 melSweep's
points against the props' boxes, once per prop per attack: sparks, a metal clank, a hard jolt; it counts on a loot crate).

## THE PROPELLER PLACEMENTS (?sb=world1&w1layout=PROP; the layout worker's spots in each blade's frame, `W1BPT_PROP`)
Rows are (a, b) m from a blade face's centre along its u / v (12s_world1 `w1Blade(id, face)`), standing along its normal; placed once the sector is built. Flat blades only.
- PURPLE (+y): a lamp street from the start pad north to fight1 (4 lamps + cables), 6 bollards + 2 crate covers round fight1 (6 m clear of the drain), the
  GENERATOR'S BRICK SHELL round the layout's seal (a 12 x 12 m, 7.5 m tall box of breakable bricks, 1 m walls + a roof, only its bottom course holds: the deck is a
  gravity body, no STATIC under it) + 2 barrels at its south face, 2 puddles, a holo kiosk. A hole in the shell's lower 2.5 m emits `secEmit(S, 'w1bpSeal', { open: true })`
  once (the layout's own seal opens on a blast within R + 6 m, so they agree).
- YELLOW (+y): 4 lamps at the deck corners (heads to the centre), a crate stack with the loot crate, a puddle, 2 holo signs, and a LIT KERB round the deck's edge
  (amber / cyan dashes, 1 instanced draw); clear of the plates, the ziggurat, the generator.
- Tested: a ROCKET fired while a blade's body owns her carves the shell (rockets fly in the world after gravOut, so the carve point is already world).
- Shots in her local frame (a body owns her) are matched in the world too (gfW).

## SECTOR 01 PLACEMENTS -- ON HOLD (W1BPT_S01.hold; Dec 20: Sector 01 becomes an archipelago of floating platforms, docs/WORLD1_ARCHIPELAGO.md; new spots come in the platform frame)
The old street table (built 2328, kept as data, nothing placed while on hold):
`W1BPT_S01` in src/12s_w1props.js (sector frame), placed by a chain on `W1T.decorate` (never replacing it) through secTf / S.O / S.rot:
(a) lamp runs on both boulevard frontages (x -127 / -101, z -232..-136 every 16 m, heads over the street, cables head to head; clear of the 9 m wall z -184..-176
and the bridge z < -234); (b) 6 bollards on the crossroads corners + 2 crate covers in the fight1 ring (6 m clear round the drain); (c) ONE optional brick barrier
shortcut across the street west of the crossroads (x -155, z -123..-105, 3 m, end posts) + a barrel at its foot; (d) a holo kiosk on the SE corner (-100, -126);
(e) 4 sparse puddles. Perf MISC: W1 STREET PROPS ON / OFF (reload). Later: beat 3's FORCED brick wall (the layout worker gives the spot).

## FAR LOD (lamps + holo signs)
Past 45 m from the play camera (4 m hysteresis, checked 4x a second) a lamp swaps to `lampF` (168 tris, the same silhouette + glows) and a holo sign to `holoF`.
A pool draws only its shown instances (shown first, `mesh.count`), so a hidden one costs nothing; +2 draws per far pool. Measured: 8 lamps far = -3.4k tris on
screen. Perf MISC: W1 PROPS FAR LOD ON / OFF.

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
W1 PROPS FLICKER ON / OFF, W1 PROPS HIT REACTIONS ON / OFF, W1 BRICK NIGHT WARMTH ON / OFF (the brick material's emissive rises with the evening / night: warm orange, a uniform), W1 PROPS FAR LOD ON / OFF, W1 BRICK GRAFFITI ON (default) / OFF (the block accent splats on the bricks only: the brick material's own accent density, a uniform), W1 BLAST SCORCH ON / OFF, and the cost line (every part: count, draws, tris).

## Next steps (each its own build, after his notes)
1. (done, 2314) the sub-assemblies above.
2. The structures placed in Sector 01 with the layout worker: barriers that open a path / a shortcut, the barrels at them.
3. (done) far LOD + the puddle read.
