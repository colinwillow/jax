# THE CUBE TRACK (driving test) - handover

Page: `?sb=cubetrack` (dev menu, VEHICLES). Code: `src/12zzt_cubetrack.js` only. Check: `node tools/cubetrack.mjs <outdir> [sim|frames|live|tour|foot|kuro]` (`PORT=1` portrait, `TIMES=DAY,EVENING,NIGHT,DREAM`, `ONE=1` one edge frame a time).

**The one question it answers:** does driving over an edge feel great? Not built yet: the six layouts, the sphere, hives, look passes.

## How it works
- The WORLD turns under a car that keeps thinking up is up. The road over four faces + four round edges unrolls to a flat strip: x across, z along (`s`), y height. All physics runs on that strip; each frame only the drawn cube (`CT.g`) is moved + turned so the road under the car lies on it (`ctPlace`). Jumps, boost, jets, e-brake and walking need nothing of their own.
- `s` grows without end, every road question is periodic in `CT.P`; a put-back brings it to the first lap again.
- Every override (floor, body box, barriers, vehicles' air / marks / orient, draw) sits in an `if (CT.on)` block: other pages keep the normal code.
- The old per-object `ctBend(o, p)` is gone (build 2792): everything loose is bent at draw time, see the next lines. The one map is `ctMap(x, s, y)` (strip -> cube) with `ctAng(s)`.
- Grenades, shots, mines, dropped guns, debris land on the road (shared `roadSolid`, 12z_roads); the windows are SOLID GLASS. Off the road `ctLoose` pulls grenades + guns into the hole, they never go off down there.
- Loose things live on the FLAT strip and are bent over the edges as they are drawn: `gl.shaderSource` is wrapped on this page only and every vertex shader gets `ctGlsl` as a last step; the cube's own materials say `CTFLAT` and are skipped. A new mesh put into `CT.g` needs that define + `userData.ctFlat`.
- Cars at the start: HER OWN transforming car stands nearest (`hcSpawn`, also `CT.car`), the buggy is parked past the gate. A hero's other looks share one car (`hcId`, 12zzm). Test: `HERO=cyanb node tools/cubetrack.mjs <out> mycar`.
- The bend's numbers go up once a frame (`ctBendSet`, buffer binding 0) and off again after the scene; `Frustum.intersectsObject` is wrapped so nothing is culled by its flat place. Not bent: w = 1 (screen quads, shadow passes), the sky. Not while a car falls (`CT.fall`).
- The super cannon's beam is straight on the strip, so it follows the road over an edge by the same bend (`docs/WEAPONS.md` 3f).
- Camera (`ctCam`): the car's own, tipped about the car by the angle the road turns in the next `CT.look` seconds. The WHOLE angle is eased (critically damped), on the car's clock. Portrait looks down by the full tip.
- Fall: `ctFallStart` / `ctFallTick` / `ctBack` (last checkpoint). A lap counts only with all 8 checkpoints in order.
- The road is the list `CTL` (face, along, x). Tuning: perf panel, VEHICLES/ROADS, the CUBE TRACK steps (also AUTOPILOT).

- Landmarks (`CTF`, `ctFar`): planets, moon, city chunks, one draw, fixed to the cube at an angle round the drive, so they slide up and over at an edge. The deck with windows (sides 2.97-3.72) is `CT.matG`.
- The camera opens (further off + higher) on the bends and the windows: `ctWide`. Up there it is above the checkpoint frames, which thin out within 7 m of the lens.

## Later: the ball (a layered road round a sphere) and the six-sided race
- Those roads do not unroll flat, so the strip has to become a free path: at every `l` a point, a forward and its OWN up (a frame that turns along the road). Physics can still run on a flat strip per car (across, along `l`, height); only `ctPlace` / `ctMap` / `ctBend` change, to read that frame. A bend then has to push on the car as a side force, because the strip itself is straight.
- Gravity comes from the piece nearest along the car's OWN lap position (search only a few metres round its last `l`), never the nearest in space, so a layer above or below cannot grab it. Off the road the hole pulls. A drop onto a lower layer: test the fall against the other layers, and accept it only where the ordered checkpoints allow it (a designed shortcut); else it is a fall.
- Other cars / things near her: each in its own strip place, drawn through the path's frame (as `ctGlsl` does now).

## Traps
- Her body on foot uses `rdOverlaps`, not `groundUnder`: both are overridden.
- `truckPost` gets real time, `update` gets game time: use `CT.dt`.
- Scratch vars are named `_cub*` (`_ct*` belongs to another part).

## Open
- After a fall the shared teleporter (12zzz_teleport, `carRescue`) builds the car at the last checkpoint; an empty car is simply put back.
- The hole's black middle stays just under the picture on the windows in landscape; its swirl shows.
- Tests: `node tools/roadthrow.mjs cubetrack`, `node tools/cubetrack.mjs <out> loose`.
- Driving is on the OUTSIDE of the cube: the other sides' road is seen below through the cube, never overhead.
- Never tried on a phone: feel, frame rate, nausea.
- A beam or shot aimed at the sky past an edge arcs over with the road (Colin's call if that is wanted); the beam's perf step 0 does not switch it off.
- Not measured: the bend's cost on a phone (a few more lines in every vertex shader, this page only). Not tested: mines (BURRS) here (power-ups do not run on this page), where debris comes to rest.

## Cars to fry
She starts with her normal weapons (the SUPER CANNON is one tap in the test menu). Parked by the start: KURO's car (CYAN's when she drives KURO's), MAMMOTH, the truck, the motorcycle, the buggy; the plain car and a second buggy drive the lap at 12 and 14 m/s. All of them, and her own, break, blow up and come back: `docs/BREAKAWAY.md`, CARS BREAK HERE. The call with this road's options is at the end of `src/12zzv_carbreak.js`; `12zzt_cubetrack.js` is not changed.

Since 2951 a fall with her in the car blows it up in the air at once and it folds out at the last checkpoint (12zzz_selfdestruct wraps `ctFallStart`; docs/FUN_TRACK.md). The teleporter text above is the OLD HELPER switch and the empty car.
