# CITY SCENE-OBJECT KIT (`src/12x_ckit.js`, prefix `cko` / `CKO`)

Colin, Dec 20 2026: reusable city pieces IN OUR STYLE (the dark block kit, pink + cyan neon, hazard stripes, self-lit glow parts, night first), never photoreal.
This part MAKES pieces. The beat workers place them. Refs: `images/reference/city/props/`, `images/reference/city/beat1_landing_mood_colin.png`.
Order: beat 1 list (group 1, this build) -> portal pad -> T-tower -> street kit.

Built from the 05za kit: conBlk / conGlow / conTube / conSigil into a list, drawn with `kitMat()` (vertex colour + aG glow + aAO shade, one program).
Merged with `mergeGeometries`, not 05za conMerge: conMerge repaints every vertex from the hub's palette hash when CONPAL is on.

## Using a piece
- `ckoPlace(id, x, y, z, ry, o)`: one LIVE instance from the piece's shared pool. It gets a STATIC collider (quarter turns), and flickers, sways and reacts to hits. Every instance of a type = 1 draw (+1 for a sway layer).
- `ckoBuild(id, L, F, o)`: push the piece's geometry into YOUR list `L` at frame `F = { x, y, z, ry }`, to merge into your own draw. It returns world collider boxes `[x0, y0, z0, x1, y1, z1]`, which you make solid yourself. It's static: no sway or flicker.
- Run pieces (each call = 1 draw):
  - `ckoCable(points, { col })`: a floor hose.
  - `ckoRail(a, b, o)`: a railing; it makes a collider per post.
  - `ckoBlocks(x, y, z, w, d, h, { seed, rag, hold })`: a BREAKABLE heap of the city's own cells. PJ styles: dark foundation, bolted grey, a few bolted-alt. Ragged top. Run-time placed, so no self-rebuild. `hold` adds it to ANCHSID.
  - Pass your own `L` as the last argument to merge a run into your list instead.
- Debug: `JAX.cko` (place, build, cable, rail, blocks, cost, kinds).

## Group 2 (build 3): TUBES + WIRES, HAZARD, CRATES (from the landing mood ref); the PERF CUT
| id / builder | what | interactions | breakable | draws | tris |
|---|---|---|---|---|---|
| ckoTube(points, { r, col }) | a thick RIBBED hose along any world points: up a wall, over a ledge, down the back; rings, a lit line | -- | -- | 1 per call (or batch) | ~0.5k per 5 m |
| cableLoop (o.span m, default 4) | three cables hanging in loose loops between two overhead points, clamps with amber lights | AUTO: the loops SWAY about the span line | -- | 2 | 432 |
| hazardStrip | a 2 m painted floor strip, yellow / black diagonals (the yellow faintly self-lit) | -- | -- | 1 | 84 |
| hazardKerb | a 2 m striped kerb edge (a low perch) | -- | -- | 1 | 144 |
| hazardLamp | a black / yellow housing, an amber lens | AUTO: BLINKS. ACTIVE: a shot pops it (25 s) | pops | 1 | 248 |
| hazardBarrier | 2 x 1.1 m A-frame barrier, striped board, a hazardLamp on top (its own piece) | the lamp blinks / pops | 5 hits: breaks into pieces (+ its lamp) | 1 (+ the lamp's) | 624 |
| crateDraped | a tech crate with a torn pink banner thrown over it, the sigil | -- | 8 hits: pieces + loot | 1 | 1.6k |
| ckoCrateStack(x, y, z, ry) | 2 crates + 1 on top + a case + a draped crate (a perch climb, .95 m steps) | each piece its own | each piece | (their pools) | -- |
| ckoBatch(name, fn) | every run piece made inside fn (cables, rails, tubes, cords) merged into ONE draw: a district's runs | -- | -- | 1 | -- |

PERF CUT (Colin's 15 fps note):
- vines 5.7k -> 0.6k tris (light tubes, plain-box leaves).
- the floor cable 5.5k -> 1.6k per 12 m.
- the pennant cord 1.5k -> 72.

## Group 1b (build 2): ALIVE + BREAKABLE (Colin's add-ons)
| id | what | interactions | breakable how | draws | tris |
|---|---|---|---|---|---|
| cubeLight | the HALF-SIZE (.5 m) glowing cube, pink / cyan / purple, a dark rim, a soft GLOW POOL on the ground under it (its own additive pool) | AUTO: a few flicker. PROXIMITY: brightens as she passes (2.6 m). ACTIVE: a shot POPS it (sparks, a pop, chips): dark, then it flickers back on after 25 s | pops (never destroyed: it is a light) | 2 (all lights of a colour) | 374 |
| flag | a 4 m pole, a pennant flag in 3 CHAINED segments (live cloth: the flap runs along it, phase-delayed), the sigil, an amber cap light | AUTO: flaps in the wind | 4 hits: the pole breaks and falls as real pieces, the cloth drops | 4 | ~0.4k |
| wallBanner | a wall bracket + bar, a long torn cloth in 4 chained segments, the sigil | AUTO: sways | 3 hits: the cloth tears off and drops | 5 | ~0.6k |
| pennant + ckoPennants(a, b, n, { cols, sag }) | a sagging cord (1 draw) + n little triangle flags, each live cloth | AUTO: they swing one after the other down the string | 1 shot tears one off (it drops) | 1 + 1 | ~20 each |

Group 1 pieces are now ALIVE + BREAKABLE too:
- banner: the cloth is live, 3 chained segments. 6 hits: the pole breaks and falls (09b chunkSpawn), the cloth drops.
- cubeLamp: the first hit pops it dark. 4 hits break it.
- techCrate: 8 hits / two blasts break it into pieces and it pays out (05g lootRoll).
- techCase: 2 hits.
- What stays solid: the slabs (stone floor: her ground), the rail (a run piece), the moss / vines (no collider).

Breaking uses the game's own systems: 09b chunkSpawn / chunkAdd (pooled, capped at 40, the oldest recycled; they land, settle, sleep, sink), 03 spawnDebris chips, the city cells (ckoBlocks).
SLEEP: past 70 m from the camera a piece runs nothing (no sway, flicker or poses) unless it was just hit. The lineup shows ~37 awake.

## Group 1: the beat 1 list
| id | what | o | collider / tags | draws (all) | tris each |
|---|---|---|---|---|---|
| banner | 5.2 m dark pole on a bolted footing, crossbar + cyan neon; TORN magenta cloth (uneven strips, ragged tips, burn holes, the neon triangle SIGIL), faintly self-lit; live cloth (3 chained segments) | col 'pink' / 'cyan' (sigil), seed | .3 x 5.3 x .3, pole | 4 | ~1.1k |
| cubeLamp | post, cap plate, a GLOWING cube in a dark edge frame; flickers, stutters when hit | col 'pink' / 'cyan' | .5 x 1.35 x .5, cover | 1 | 972 |
| techCrate | 1.3 x .95 x .95 blue-grey case: lit lid seam, orange corners, handles, lit screen, hazard label, feet | col 'cyan' / 'pink' | cover, perch | 1 | ~1.5k |
| techCase | small hard case: handle, latches, lit status strip, corner guards | col | cover, pickup | 1 | 668 |
| slab | a broken patch of floor stone, tiles tipped apart, chips | seed | 2.4 x .45 x 2, perch | 1 | ~520 |
| slabLean | a big broken slab propped at an angle, a cyan crack glowing in it | seed | 2.2 x 1.6 x .9, cover | 1 | ~380 |
| moss | low green clumps + small glowing CYAN alien buds | seed, r | none | 1 | ~1k |
| vines | strands hanging from a ledge (top at y 0, down `len`), leaf flecks, glowing buds | seed, len, n, w | none | 1 | ~5.7k |
| cable (run) | fat hose, a pink / cyan glow line on top, clamps, end connectors with a lit pin | col | none | 1 | ~5.5k (12 m) |
| rail (run) | hazard posts (yellow / black, faintly self-lit), 2 rails, a cyan top strip, amber end lights | | a box per post | 1 | ~1.8k (8 m) |
| blocks (run) | breakable city cells, ragged top | seed, rag, hold | the cells | 1 per 32 m square | 2 per exposed face |

Hits: a shot / her melee / a blast on a placed piece -> sparks + a jolt (melee: a metal clank).
Perf MISC: CITY KIT HIT REACTIONS, CITY KIT LAMP FLICKER.
Programs: the kit material's instanced variant + its shadow are warmed at load (a hidden instance): 0 compiles in play from this part.
Sandbox: `?sb=ckit` (DEV PLACES > CITY: CITY KIT: SCENE OBJECTS). Frames: `images/feedback/cko_<build>_*.jpg`.
