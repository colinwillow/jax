# World 1, piece 4: the START pad, the EXIT pad and the LAUNCHER

Code: `src/12s_w1launch.js` (the launcher, `LCH`) and `src/12s_w1pads.js` (the pads + their builder, `W1P`).
Sandbox: `?sb=w1pads` (SANDBOXES row "W1: PADS + LAUNCHER"). Frames: `node tools/w1pshot.mjs [out-prefix] [--night] [--only=start,A,steer,drop,pose,B,C,exit]`.
Spec: docs/WORLD1_BEATS.md, PIECE SPECS 4 + "LAUNCH PADS FEEL LIKE MARIO'S CANNON".

## For the layout worker: how to place it

```js
const I = w1padsBuild(rows, { origin: sectorOrigin /* Vector3 */, rotY, sec: 'sec01', story: true });
// rows, in the SECTOR frame (origin = the slab's top centre, +Y up, +Z north, +X east):
{ kind: 'w1start', at: [-114, 0, -275], rotY: 0, bridge: [-260, -240], bridgeW: 8, gap: [-252.5, -247.5] } // bridge + gap z in the SECTOR frame
{ kind: 'w1exit', at: [215, 0, 285], rotY: 0, steps: true, to: [x, y, z],     // to = Sector 02's start pad (default: at + (-115, 232, 0))
  beats: { fight1: [x,y,z], cube: [...], sphere: [...], core: [...], hive: [...] } } // each beat's spot = where its cable starts
{ kind: 'w1launch', id: 'tower', at: [x,y,z], up: [0,1,0], to: [x,y,z], orb: 0, apex: 12 } // one launcher; orb = the GF.orb body index it lands INTO (or omit)
```

The 5 segment ids come from the row's `segs` (exactly 5 strings in segment order, e.g. `['gen1','gen2','gen3','gen4','boss']`); without it they are fight1 / cube / sphere / core / hive. Beat events and `beats` spots use those same ids.

The exit draws NO cable for 'core' (the core tower's beam C arcs to that segment); override with the row's `noCable: [...]`.

Returns `{ start, exit, launchers, next(), tick(dt), dispose() }`. `I.next()` = the next unlit segment's beat spot (world `[x,y,z]`), so
`secNext(sec)` can just call it. `I.start.dropIn(alt)` runs the game's own skydive (05za `conSkyDive`) onto the start pad.
Call `I.tick(dt)` each frame (the sandbox does; your sector builder should).

Events: the exit pad listens `secOn(sec, 'beat', d => ...)` (d.id = fight1 / cube / sphere / core / hive) and emits `padLive` once, when all five
are lit. It uses your `secBeat` / `secOn` / `secEmit` when they exist (`typeof` checks); until then a private shim dispatches the same shape
— wired to 12s_world1's secBeat / secOn (the 'secBeat' event, secOn(sec, null, fn)); padLive goes out through `secEmit(sec, 'padLive', { id: 'exit' })`; the pad registers `secNextFn(sec, ...)` so `secNext` = the next unlit segment; a beat with no spot in the row uses `secSpotGet(sec, id)`. Ids are namespaced `sec + ':' + id`.

## The launcher (one piece: the tower top, the cube, the sphere, the exit)

- Fires when she stands on its deck (grounded within 1.9 m, any gravity: it reads her world position).
- `arc`: a real ballistic arc (the quadratic Bezier through an apex `apex` m over the higher end, run at linear time = constant gravity 18 m/s2).
  Going DOWN it GLIDES: her speed is held to 30 m/s, easing to 22 m/s over the last 15 % (the suit), so a long drop still lands in one piece.
- `lift` (the exit only): straight up the pad's beam, 245 m, over and down onto the target pad; eased, held to 48 m/s.
- Steer: the stick slides her up to 8 m across the arc (2 m on the exit lift). Jump tap = a barrel roll; the stick sideways banks her.
- An `orb` target hands her over the frame that body CAPTURES her (00b's own rule, ~8 m off its skin): her velocity goes to the normal physics
  and the orbit code turns her frame onto it. A point target ends at the point and her own landing takes over. Something solid in the way ends it.
- Her pose (at render): her air clip, pitched about the hips along the flight, rolled by the spin / bank, arms + legs spread (bones turned
  toward a squirrel-suit pose, blended by the flight weight). Camera: behind + above along the flight, late in the flight it turns to the
  landing, a FOV rush with speed. Speed lines: one 44-streak mesh, vertex-shader driven. Sound: a wind loop by speed, the launch thump + whoosh.
- Perf panel (PLAYER & MOVES): LAUNCH CAM / SPEED LINES / ARMS OUT / STEER, and the last flight's numbers.

## Measured (headless, the sandbox, blockout pass 1)

| flight | plan | actual | top | v max | v end | how it ended |
|---|---|---|---|---|---|---|
| A: slab -> 60 m tower top | 4.1 s | 4.05 s | +74 m | 53 m/s | 23.9 m/s | end (landed on the roof) |
| B: tower top -> INTO the 48 m cube | 4.1 s | 3.65 s | +140 m | 55 m/s | 20.8 m/s | captured by the cube (own = 0), standing on its face |
| C: cube top -> slab (150 m drop) | 5.2 s | 7.45 s (glide) | +154 m | 30.8 m/s | 22.5 m/s | end |
| exit lift -> Sector 02 pad | 7.5 s | 7.45 s | +249 m | 47.7 m/s | 6.3 m/s | end, grounded on the 02 pad |

Cost (the sandbox's whole piece, `JAX.w1p.cost()`): 13 draws, ~4.1k tris = start 2 + exit 4 (5 when lit beams show) + 4 launchers x 2
(the start + exit pads with the exit's launcher: 8 draws, inside spec 4's <= 8; the tower / cube / sphere launchers count in those pieces).

## Build 2295 fixes (from the layout worker's ?sb=world1 run)

- **A gravity-body target keeps flying through the capture.** The flight is written in the body's frame while it turns her, and it lets go only within `skin` m (3 by default) of the body's skin, or at the path's end, arriving at `vLand` (16 m/s for an orb row). Before this it let go AT the capture, at the edge of the sphere's 24 m reach at 29 m/s, and she flew back out.
- **A launcher on a tilted surface leaves along its own up first**, so the arc never cuts back through the body it stands on. The "blocked" check is off for the first 10 m and 0.6 s, and while the target body owns her.
- **Landing on a launcher never re-fires it** until she has stepped off its deck once. Before this, the sphere's return aimed at the tower roof re-fired the tower's pad.
- Measured in the sandbox, with a sphere stand-in (r 40, its own reach R 24 / B 8):
  - D, cube top -> INTO the sphere: captured at 2.3 s, let go at 3.1 s 2.7 m off the skin at 18.1 m/s, standing on the sphere.
  - E, the sphere's underside socket -> the tower roof, from a standing start on it: 4.65 s, landed and stayed on the roof.
  - The camera never came within 3.5 m of her chest during or after those flights (no inside-her frame).
  - The exit pad turned a quarter (rotY pi/2): lit, live, and the lift landed at 6.3 m/s on the 02 pad.

## Flight stutter (fixed in build 2395)
Colin: "after a launcher fires it's smooth at first, then it STUTTERS, back and forth". Traced per rendered frame with `node tools/lchtrace.mjs out.json --qs=sb=world1|sb=metro` (JAX.lch.LCH.trace: her hips on screen, the camera, the flight's state).
- Cause: STEP GLIDE (07f) damps her DRAWN height + the camera's height toward her collider's (.05 s in the air, clamped .6 m, reset past 1.5 m). At a launch's vertical speed its lag sat on that reset, so every other frame the root was 0 / .6 m off her body. Fix: in flight the path owns her height (lchPut keeps P.stepY = P.pos.y).
- Also: the camera hand-back now blends out on the last flight's camera (it was dropped at ~22 % the frame the flight ended: a ~2.7 m pop on landing).
