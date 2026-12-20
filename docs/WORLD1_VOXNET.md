# WORLD 1 SECTOR 01: the VOXEL-BEAM NETWORK (revised plan, one page)

This plan replaces the archipelago, which is now on hold behind WORLD 1 LAYOUT.

**Sources:**

- Colin's sketches `images/reference/world1/cube_tube_shape_{joined,split}_colin.webp` (beams, each with its own gravity, gaps removed).
- `voxnet_composition_colin.png` (more complexity). It is an idea, not a target.

**One source of truth:** `tools/kit/w1_voxnet.py`. It writes:

- the sketches `images/world1/voxnet/voxnet_{full,gaps,route}.png`, seen from the south-west like his sketch;
- `voxnet.json`, plus the gap checker's output;
- the game's data part `src/12s_w1voxdata.js` (W1VOX).

The sketches, the checker and the game cannot disagree.

**Play it:**

- `?sb=world1&w1layout=VOXNET`, or perf MISC → WORLD 1 LAYOUT (SLAB → VOXNET → ARCH).
- WORLD 1 BEAM GRAVITY switches the beam gravity off for comparison.

**Headless check:** `node tools/w1vox.mjs` → `images/world1/voxnet/run/`.

## The composition (mixed scales)

**Big: the 8 m structural BEAMS.** Chains of 8 m cells wind up, down and across, with an underpass and overpasses. There are 7 arms. Each straight run is one gravity body, 23 beams in all.

**Medium: 4 m CLUSTERS.**

- A knot that twists in 3-D off the hub's west edge: a climb toy.
- Bunches stepping off the beams, for example on the column's face, where a bunch must be hopped.
- Steps off the return arm.
- A far knot top-left, dim and out of reach: a far layer.

**Small: 2 m SATELLITES.** Floating loose near the sphere and the cube.

**The anchors (the piece workers' builders):**

- **The VOXEL SPHERE** is the hub in the middle, at c (-4, 72, -4), R 40.
  - A column drops below it, its top 8 m under the skin.
  - One beam plugs in from the high column; its end corner is 1.9 m off the skin.
  - The sphere's pull (R 24) takes her in from either.
- **The big gravity CUBE** at (96, 104, 56), h 24, with four 4 m nubs stuck to its faces to land on.
- **The voxel DISC ring** at the column's foot, y -48: a 48 m deck (a body) ringed by 4 m blocks. It is a landing ring and a checkpoint.
- **The core TOWER** on its plaza (the hive in its base).
- **START and EXIT pads** (piece 4).
- **fight1** on the hub plaza.

## Gaps (the REMOVED list, sized from the move table)

There are 9 removed cells, making 9 gaps:

- 8 are double jumps (8 m against a 10.0-10.6 m reach).
- 1 is vertical, on a column face: off the lower piece's end, a double jump up, and the upper piece takes her.

## Gravity (every beam its own; `00b_gravity`)

**Each beam is a rounded box** with per-axis half sizes, r 1.5, reach R 6, blend 3. A jump (2.2 m) stays on her beam. A double jump (5.1 m) toward a beam one block away hands her to it (the FACE SWITCH). A hard jump off a side flings her into the flat world, and she falls.

**Hand-overs while grounded** (the engine only hands over in the air):

1. On a beam's box, the beam takes her.
2. Walking into another body, at a column's foot or the next beam past a corner, that body takes her: her gravity turns 90°.
3. Off a beam's top onto a plaza or pad, the flat world takes her back.

**Engine change**, backward-compatible and announced to the cube and sphere workers:

- A body may carry `hv`, used by orbDist, gravRC0, gravUpAxis, edge lift, push-out, the landing sim and the body-inside tests.
- Writing `GF.cube.h` clears `hv`, so every cube and ball piece is exactly as before.

## Her route (31 steps; `voxnet_route.png`)

1. **START → a1 → HUB.** Double jump, then fight1.
2. **HUB → a2.** A double jump, then into the column's face; she walks up it, sideways gravity.
3. **The high bar.** On its top, then round its end onto its underside. She drops onto a4 (a face switch), then double-jumps back up onto the bar's underside, and rounds onto the top at the tower.
4. **The tower.** She climbs the ledges (beat 3) to the top. Launchers take her to the CUBE, then into the SPHERE, then back to the tower roof.
5. **The hive.** Down to the tower base.
6. **a5, the return.** Down a face, double jumps, the underpass under a1, north, up the column face (the vertical gap), west, then the EXIT.
7. **Optional branches.**
   - a7 into the sphere's column, then down to the DISC.
   - The high column's beam a8 into the sphere's pull.

**Kept:**

- The deep drop: nothing below the disc.
- FALL: DEATH, a watched fall, then the last checkpoint (START / HUB / TPLAZA / DISC / EXIT). WRAP comes later.
- The far layers.
