# The fun track

Colin: "duplicate the original track and start really making it fun: loops, special pathways where you hit a jump, and if you fail you're kind of fucked but if you make it you have a little shortcut; bigger and more jumps, more places to fuck up; if you crash into water either you get back on, or if you go off a cliff the little thing puts you back on the path and you're blinking; bigger, longer, more exaggerated, things that mess with you, FANTASTICAL." And: the lap changes kind as you go (road, lake, glide).

Dev menu VEHICLES > FUN TRACK (`?sb=funtrack`, the same as `?sb=roads&fun=1`). Code: `src/12zzt_funtrack.js`. Frames: `images/feedback/funtrack/` (`plan.jpg` first). The race track (`?sb=roads`, the drive lot) is not touched; nothing here runs there.

## Build 1

5.7 km, 24 m wide, the original's plan x1.9, 0 to 45 m high.

| at | what |
|---|---|
| start | JUMP 1 over the water |
| climb | up to 40 m; SHORTCUT, the ledge: 8 m wide round the cliff, no walls |
| top | dirt slalom; JUMP 2 over a 45 m chasm, landing 9 m lower |
| under the bridge | four STOMPERS, one half of the road each: they shudder .55 s, then fall |
| after them | SHORTCUT, the gully: 7 m wide, a jump over water |
| lake | about 350 m on the water, buoys + gates; cars fold into hover by themselves, the bike too |
| last straight | JUMP 3, then THE LOOP, then the drift ring |

- **The loop** is a piece: `ftLoopAdd({ s, r, lane, half })` on any straight. Rails close in on its lane from 60 m out. Every car (hover or wheels) and the bike rides it on the same few lines: speed against gravity, about a sixth of it lost at the end; too slow and it peels off, turns back onto its wheels and drops on the road. The camera stays behind the car in the car's own up.
- **The rescue**: 13 m under the road, at the bottom, in water off the lake's line, or stuck for 2.6 s. The drone lifts it (up first, then across), sets it down 1.7 s later, moving, and it blinks 1.5 s (`FT.safe(T)`). In front of a jump it goes back to the run-up; the third miss of the same jump in a row, it is carried over.
- **Data**: `FTLAP.path` in the plan's units, heights in metres with a shape per piece (s eased, q kicker, d landing). `RD.roads[0].put`, `cut1.put`, `cut2.put` = the power-ups' placement list; `.at`, `.atLoop` = places on it.

- **Colliders**: grenades, their preview, rockets and shots stop on the lap, the shortcuts, the loop's ribbon and the stompers (`rdSolidP` is wrapped; cars, the bike and the camera are left out there, or a car under the loop would hit it). The lake has no floor of its own: things go into the water.
- **Shared rescue**: `carRescue(T, { spot: () => ({ pos, yaw }), dark, onDone })`, any page listed in `FT.res` (today this one and the cube track).

## Numbers (LOW, headless, build 2789 + the collider follow-up)

| | lap by autopilot | note |
|---|---|---|
| Rambler | 3:24 to 3:33 | each shortcut about 2 s faster |
| hero car | 3:36 | |
| buggy | 3:34 | |
| monster truck | 3:49 to 4:03 | tight bends; sometimes one rescue |
| bike, no boost | 4:34 | clears every jump at 24 m/s, by little |

The same car varies by up to 8 s a run (stompers, bounces). Loop entry: 20 m/s or more goes round, 12 m/s peels off.
Cost upright, 24 spots round the lap: 107 to 172 draws, 127k to 244k triangles; four spots over 230k (samples 239, 396, 554, 869). The ground is the biggest single item, then rock and walls.

## What was tried and dropped

- Heights splined with the plan: the spline rounds a ramp's lip off. They are laid on afterwards, per piece.
- A shortcut's mouth following the lap's bank, then stepping to its own height: threw cars 1.3 m up. The difference now fades over 36 m.
- One guide rail at the loop: cars passed it on the left. Two now.
- The jump gaps with the kit's own ground: it is held up round a road's end, so a miss just landed on a hillside. `RD.carve` + `RD.after` (hooks in `rdTerrain`) open them.
- Gaps of 27 to 33 m: the bike cannot do them without boost.
- The rescue measured from the lip's height: it fetched cars out of good landings at jump 2.

## Open

- **Build 2**: the GLIDE at jump 2 (a big launch, gates in the air, the existing air controls, a wide catch road), lap timer, checkpoints that stop skipping, a corkscrew, waves on the lake, more hazards, then the look (the loop, stompers and gates are plain shapes in our colours).
- Not tried: a real phone, boost over the jumps, evening and dream, several cars at once, getting out of a car on the loop or the lake, on foot round the loop (she can walk through its ribbon).
- After the lake the truck and hero car sometimes still hover when they reach jump 3 (they cross it either way).
- Triangles: the four spots above.

## Tests

`tools/live/page.mjs` holds a page open; scripts for it: `fun_lap.js` (a lap, any vehicle, with or without the shortcuts), `fun_loop.js` (20 runs at the loop), `fun_nades.js` (the colliders), `fun_cost.js`. `node tools/sbcheck.mjs "roads&fun=1"` boots it.
