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

## Group 1: the beat 1 list
| id | what | o | collider / tags | draws (all) | tris each |
|---|---|---|---|---|---|
| banner | 5.2 m dark pole on a bolted footing, crossbar + cyan neon; TORN magenta cloth (uneven strips, ragged tips, burn holes, the neon triangle SIGIL), faintly self-lit; the cloth SWAYS | col 'pink' / 'cyan' (sigil), seed | .3 x 5.3 x .3, pole | 2 | ~1.0k |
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
