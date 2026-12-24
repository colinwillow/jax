# THE CUBE RACE (`?sb=cuberace`, dev menu: VEHICLES, CUBE RACE)

Colin, after the cube track ("really just a loop around a cube"): way more complex, a layout per side stitched into one lap, LAYERS (you come back to a face higher up), edges that throw you, pickups in the jump.
`?sb=cubetrack` is a different place and is not touched by any of this.

Pictures of the layout: `images/feedback/cuberace/faces.png` (each face), `net.png` (unfolded), `turntable.mp4`. Redraw: `node tools/cuberace/plan.mjs`.

## The lap
3.95 km, 12 visits: every face twice (a low road, a high one 20 to 32 m up), every one of the cube's 12 edges crossed once. Tightest bend 21 m.
T1 sweep, S2 hairpins, E3 bowl, B4 esses, W5 spiral, T6 flyover, E7 balcony, N8 high bend, B9 figure eight, S10 high arc, W11 top road, N12 plunge. Numbers in `CBRL` (`src/12zzy_cbrpath.js`).

## How it works (read this before changing anything)
- **The world is flat.** Unfold the faces in the order of the lap and they make a staircase of squares that never overlaps itself and never turns. The car drives there with the game's own physics (x, z flat, y = height over the face). Each lap the flat world moves on by `CBR.lap`; a rescue takes it back after ten laps.
- **An edge** is a quarter turn of 10 m radius whose neutral line is the road's own height there, so no road is stretched on any layer.
- **The drawing** (`CBR.g`) is the real cube, laid each frame so the face she is on lies flat under her. Its own meshes say `CTFLAT`. Everything loose (cars, chips, bullets, her) is bent over the edges at the end of every vertex shader (`cbrGlsl`).
- **The ground** is asked by place + height in the plan of the face (`cbrRoad`): every road of that face is solid there for cars, bullets, grenades. `node tools/roadthrow.mjs cuberace`.
- **Where a car is on the lap** (`cbrTrack`, `T._cb`) is followed from its own last place only. A road above or below never takes it over: on another layer = into the hole, the teleporter, the last checkpoint.
- **An edge throws** (`cbrThrow`): a crest gives .4 s of air at 24 m/s, .8 at 33, 1.3 to 1.7 at a full boost; a kicker .8, 1.3, 1.6. In the air she is helped to the middle of the road and the nose is held on her flight (else the boost pushes her into the ground).
- **The shortcut** (`CBRS`, `cbrBranch`): its own ribbon in visit 2, left off the first straight, a kicker over the middle leg. 170 m shorter. The boost always carries her across, flat out without it never does. Its samples stand after the lap's (index `CBR.n` on, l = `CBR.BL` + metres); `S.br` = she is on it.
- **The rails** (`cbrRail`, `CBR.WL`): outside of every bend, both sides of tight ones and of every landing, short gaps closed; about a quarter of the lap's sides is open, always on straight or gentle road. They hold and turn her along the road. (The road kit's own rails fling a car over them when hit hard: not used here.) On the lap `WL` 1 = her left, 2 = her right, 4 / 8 = open to the shortcut's ribbon.
- **The race** (`12zzzz_cbrrace.js`): three rivals that run on the lap by number (no car physics): they brake for bends, jump the edges on the same curve, keep off each other and her, wait or hurry a little (`CBRV.pace`), never fall, never take the shortcut. One draw each (the buggy baked into one mesh + a driver). They start when she drives. The timer is the fun track's line (`fttHud`), best lap + splits for each car in `jax.cubelaps`.
- **The camera** leads the edge by .62 s, eased, and is kept out of every deck (`cbrCam`, `cbrClear`). No shake.
- The hole, sky, far planets, fall and dark are the cube track's (`12zzt_cubetrack.js`), used as they are.
- A car here is an ordinary car (`VEH` / `TRK`), so breakable cars can be switched on.

## Files
`src/12zzy_cbrpath.js` the layout (plain numbers) | `src/12zzy_cuberace.js` place, ground, driving, jumps, falls, laps, camera, autopilot | `src/12zzz_cbrlook.js` what is drawn, pickups, perf rows | `src/12zzzz_cbrrace.js` build 2: start line, timer, rivals.

## Switches
Perf panel, VEHICLES/ROADS, all `CUBE RACE ...`: air time, float, help, the camera's six, the hole's pull, rails hold, rivals (0 to 3) and their pace, autopilot (get in, it drives), all back to the start, car to the last / next checkpoint, a status line. `JAX.cbr` in the console.

## Checking it
- `cbrAuto(id, speed, laps, {boost, lat})` in the game's scope (`JAX.cbr.auto`): laps without a picture, under a second each: lap time, falls, wall hits, air + landing of every edge.
- Pictures: `node tools/live/page.mjs <repo> 9811 cuberace`, then `bash tools/cuberace/live.sh <outdir> <speed> <l1,l2,...>`. l = metres of the lap (visits start at 0 212 617 1032 1254 1709 1959 2226 2426 2999 3295 3557).
- **Is falling fair?** Let the autopilot wander 5 m and pull the wheel the wrong way for .4 s every 4 s: 0 to 3 falls a lap, all off the open straights (12 before the rails); .25 s: none.
- **Trap:** the steering eases by `performance.now()`. A test that steps the game faster than real time makes the autopilot swerve off: move the clock with the steps.

## The world: six faces, six places

The design sheet: `images/reference/bigpush/cuberace/six_faces.webp`. Old / before / after: `images/feedback/bigpush/cuberace/`. The road's line, rails, edges and physics are the old ones: only what is drawn is new.

**What the old cube had and the big one lacked** (the target): the place comes right up to the kerb on both sides; the next world stands over the crest; layered cliffs and arches; a worn wet road with reflections; glowing cracks; its own light and sky. The big one had stars, a grid and the same violet on all six sides.

| Face | Place, light | Ahead of a straight | What moves |
|---|---|---|---|
| T | rainy city, hot pink | the spire with its screens | trams on a high beam |
| S | red-leaf country, crimson | the cliff with the fall | the water wheel |
| E | broken sea, cyan | the lighthouse in the bowl | its lamp, the stern in the swell, lightning |
| B | the sump, acid green | the figure eight over acid | the pumpjack |
| W | the quarry, amber | the excavator on the last bench | its wheel and boom |
| N | the listeners, pale lilac | the great dish | three slewing dishes |

- `src/12zzzz_cbrworld.js`: the ground (the cube world's builders and shaders with this cube's bend and a face's own colours), the road's finish, piers' ground, light, what is drawn. **The land is cut away exactly where the road has no rail** (`CBR.WL`), so what looks like a drop is one.
- `src/12zzzz_cbrplaces.js`: `CBW.P` a place's colours + ground, `CBW.place` its things, `CBW.dress` a road's piers, lamps, bend signs, gantries, boulders, `CBW.gate` the gate over an edge: it belongs to the place she is coming to.
- `src/12zzzz_cbrsky.js`: the sky (its colours go by which way is up in the cube, so six skies melt into each other; low over a crest it has the next place's light), the shattered worlds, the heart in the middle, the fall through the nearest gap.
- `src/12zzzz_cbrlife.js`: what is in the air (rain, leaves, sparks, dust: one draw, `CBWL` per place) and the shortcut's dare (three hand-painted boards, burning barrels).
- `src/12zzzz_cbrhud.js`: the race's screen with the UI kit: place, clock, a map of the face she is on (her way up, shortcut dashed gold), the finish, the result card. A race = CUBE RACE LAPS (1). Hold A / Enter = race again. Trap: on lap 2 and later her position belongs to a shifted copy of the lap (`cbrCx(CBR.KK)`).
- Rivals: tops 32.5 / 33.5 / 34.5 m/s, bends at 16 m/s2 sideways, and they wait less for her (.92, was .86). Against the plain 34 m/s autopilot all four finish within 5 s.
- Switch: perf panel, VEHICLES/ROADS, CUBE RACE WORLD (reloads).
- Tools, all on one open page (`node tools/live/page.mjs <repo> 9811 cuberace`): `tools/cuberace/hot.mjs` sends the three files in without a reload (2 s), `shots.sh` stills from the driver's eye, `tour.sh` a free camera on a face, `fall.sh` a fall in stills, `cost.sh` draws + triangles round the lap, `lap.sh` the autopilot's lap, `race.sh` a whole race from the grid + the card (45 s).
- Trap: a shader that does not compile draws nothing and says nothing (error checks are off in the game). `hot.mjs` turns them on.
- Trap: `hot.mjs` before build 2971 left the page's first world in under the new one, so every cost read double. Measure costs on a cold page.

**Daylight**: each place has its own day sky (`CBWS`: `l` low, `h` high, `d` the clouds), the evening is made from the same two. **Marks** (`CBW.marks`): the builder looks for the free spot that is dead ahead of the most metres of high road and puts up a drill mast (quarry), a wreck's mast (sea) or a flare stack (sump).

**Costs**, upright 390 x 844, LOW, cold page, 50 places round the lap: day mean 63 draws / 125k triangles, worst 88 / 196k (l 70); night mean 64 / 125k, worst 86 / 189k (l 70). Limits 160 / 220k.

**Left to do**: never seen on a real phone or driven with a pad. A pickup hangs in front of the shortcut's first board for a moment. In a fall a chunk of the heart can still pass close to the lens. The pumpjack, the excavator and the water wheel are seen from few places on the road.
