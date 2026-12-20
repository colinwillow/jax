# WORLD 1 SECTOR 01: the VOXEL-BEAM NETWORK (revised plan, one page)

This plan replaces the archipelago, which is now on hold and parked behind WORLD 1 LAYOUT. Source: Colin's two Blender sketches, `images/reference/world1/cube_tube_shape_{joined,split}_colin.webp`.

**Data, sketches and checker:** `tools/kit/w1_voxnet.py`, which writes `images/world1/voxnet/`.

**Sketches:**

- `voxnet_full.png`: the full network.
- `voxnet_gaps.png`: the same network with the gaps removed (red outlines).
- `voxnet_route.png`: her route, coloured by the gravity face she is on (pink = top, cyan = side, yellow = underside).

## Method

1. **One block size: B = 8 m.** Every piece of the network is a chain of 8 m cubes, the ARMS. The arms wind east, west, up and down, and pass over and under each other. There are 9 arms.
2. **The big pieces are nodes on the network.** Each node is a cluster of cells:
   - START pad (piece 4);
   - HUB (fight1);
   - TOWER (the puzzle core, 4x8x4 blocks; the hive is in its base);
   - EXIT saucer.

   The cube and the sphere float above the network and are reached by the launchers on the tower top.
3. **The network is built full, then cut systematically.** The data is the whole network plus a `REMOVED` list of cells. Each gap is a whole number of blocks, sized from the move table:

| gap | move |
|---|---|
| 1 block (8 m) | double jump (10.0-10.6 m) |
| 2 blocks (16 m) | jetpack (59 m reach) |
| over 45 m | launcher |
| 1 block on a column | a run along the face across the gap; the next piece captures her |

   The checker lists every gap with its move. Today there are 9 removed cells and 8 gaps: six doubles, one jetpack, and one gap along a face.
4. **Every beam has its own gravity.** Each straight run of live cells is one gravity body, a rounded box. There are 18 beams. Her floor is whichever face she is on: top, side or underside, and she walks round the edges. Where two beams meet, the owner blends by distance, like the cube/sphere hand-over that works now.
   - **Reach:** R ≈ 6 m, with full pull within B ≈ 3 m of the surface. A plain jump (2.2 m) keeps her on her own beam.
   - **Face switch:** a double jump (5.1 m) toward a beam one block away crosses into that beam's pull. Five places are built for this: a9 runs exactly one block under a4, so she jumps up off a9 and lands on a4's underside.

## Her route (29 steps; see `voxnet_route.png`)

1. **START → a1 → HUB.** A double jump, then fight1.
2. **a1 → round the edge → a3.** She walks up the column's south face; gravity turns 90°.
3. **a3 → over the top → a4.** On the high bar, 40 m up.
4. **a4 → a9 → a4.** She rounds a4 onto its underside, drops onto a9's top (a face switch), double-jumps back up onto a4's underside, and passes its second gap upside down.
5. **a4 → a6 → a7.** Down a6's north face, then a7 east with a double jump.
6. **a7 → the TOWER.** The hive is at the base; she walks up the tower's own face to the top and the launchers to the cube and the sphere. She comes back the same way.
7. **Tower top → a8.** A double jump, then a launcher west to a10.
8. **a10 → the EXIT.** She runs across the gap on a10's column face, double-jumps, and reaches the exit saucer.

## Kept from before

- **The deep drop:** nothing below the network. FALL keeps two modes:
  - DEATH (default): a watched fall, then a respawn at the last checkpoint;
  - WRAP (v1 later).
- **The far layers:** more networks, further off and dimmer, not reachable.
- **The pieces:** the cube, sphere, core, pads and hive ENC are slotted as before. Only their origins move.

## Engine change needed (shared, `src/00b_gravity.js`)

- `GF.orb` bodies are cubes, with one scalar half-size `h`. Beams need a separate half-size on each axis (`hx`, `hy`, `hz`) in `orbDist`, the owner pick and the gravity direction.
- I will add this in a backward-compatible way: a body without `hx` behaves exactly as today. I will tell the cube and sphere workers before I push it.

## Cost (phone)

- **Beams:** one merged mesh per material, about 18 boxes with chamfers. That is a few draws and under 10k tris.
- **Colliders:** about 18 STATIC boxes plus the nodes' own.
- **Gravity:** 18 orb bodies; the owner check is cheap, about 18 distance tests per frame.

## Build order

1. Beams and gravity bodies.
2. The REMOVED cuts.
3. The nodes, which move the pieces.
4. FALL: DEATH.
5. Frames (establishing shot, a face switch, a fall) and draws/tris.

Each step goes behind the WORLD 1 LAYOUT switch as `VOXNET`; the SLAB and ARCH layouts stay selectable.
