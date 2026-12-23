# THE CUBE TRACK (driving test) - handover

Page: `?sb=cubetrack` (dev menu, VEHICLES). Code: `src/12zzt_cubetrack.js` only. Check: `node tools/cubetrack.mjs <outdir> [sim|frames|live|foot|kuro]` (`PORT=1` portrait, `TIMES=DAY,EVENING,NIGHT,DREAM`, `ONE=1` one edge frame a time).

**The one question it answers:** does driving over an edge feel great? Not built yet: the six layouts, the sphere, hives, look passes.

## How it works
- The WORLD turns under a car that keeps thinking up is up. The road over four faces + four round edges unrolls to a flat strip: x across, z along (`s`), y height. All physics runs on that strip; each frame only the drawn cube (`CT.g`) is moved + turned so the road under the car lies on it (`ctPlace`). Jumps, boost, jets, e-brake and walking need nothing of their own.
- `s` grows without end, every road question is periodic in `CT.P`; a put-back brings it to the first lap again.
- Every override (floor, body box, barriers, vehicles' air / marks / orient, draw) sits in an `if (CT.on)` block: other pages keep the normal code.
- Things away from the car on a turned part of the road are bent onto it by `ctBend`.
- Camera (`ctCam`): the car's own, tipped about the car by the angle the road turns in the next `CT.look` seconds. The WHOLE angle is eased (critically damped), on the car's clock. Portrait looks down by the full tip.
- Fall: `ctFallStart` / `ctFallTick` / `ctBack` (last checkpoint). A lap counts only with all 8 checkpoints in order.
- The road is the list `CTL` (face, along, x). Tuning: perf panel, VEHICLES/ROADS, the CUBE TRACK steps (also AUTOPILOT).

## Traps
- Her body on foot uses `rdOverlaps`, not `groundUnder`: both are overridden.
- `truckPost` gets real time, `update` gets game time: use `CT.dt`.
- Scratch vars are named `_cub*` (`_ct*` belongs to another part).

## Open
- The rescue drone (ROAD KIT worker's, to be shared): `ctBack` is a plain put-back with a blink until then.
- Grenades / shots do not hit the road here (`solidAt` asks for `RD.on`).
- Driving is on the OUTSIDE of the cube: the other sides' road is seen below through the cube, never overhead.
- Never tried on a phone: feel, frame rate, nausea.
