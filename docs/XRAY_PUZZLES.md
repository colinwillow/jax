# THE GOGGLES SHOW THE PUZZLE (`src/15s_xray.js`)
Goggles on in a puzzle's place: everything that belongs to it glows in one gold through walls, the rest sinks into dark blue (`GOGU.uPz` deepens 10c's tint). One mesh, one draw, plus the crowd's bodies; written 10 times a second only while the goggles are up.

**What she sees in the alley:** the crowd in gold with sight lines to the billboard; the small screens and the one over the plate; on the plate the dashed outlines of the bodies that are still missing (one goes out for each that arrives); the line plate > generator > left wall > door, broken and violet where no power comes, bright moving darts as far as the weight takes it, spitting where it stops; the scale with its numbers readable.

**A new puzzle = one row:** `xpzAdd({ id, here(), done(), progress(), boxes(), wires(), gaze(), missing(), ghosts() })`. Only `id` and `here` are needed. The alley's row at the end of the file is the example.
- `boxes`: `{ c: centre, yaw, w, h, d, on: 0..1, clear }`. `on: 0` = dashed and dim. `clear` = edges only. Faces wider than about 9 m stay clear by themselves.
- `wires`: `{ p: [points], live: 0..1, w }`: how far along it the power comes. Give the real path inside walls and floor: 10c's `gogLink` routes along the city's street grid and is no use indoors.
- `ghosts`: InstancedMeshes made with `gwkMat`; they need normals. Another shader works if it writes `gl_FragColor` last and has `vNormal` and `vViewPosition`.
- At most 640 quads a place (`XPZ.max`): a wire's piece or a look = 1, a box = 5, a missing body = 20.

**Stuck:** `progress()` not changed for `XPZ.stuck` = 40 s, not solved, goggles down: the goggles button breathes once every 7 s. No text. Using the goggles starts the wait again.
Switches: Perf LOOK, X-RAY HINTS and X-RAY NUDGE. Debug: `JAX.xpz`.
