# The fun track

Colin: "duplicate the original track and start really making it fun: loops, special pathways where you hit a jump, and if you fail you're kind of fucked but if you make it you have a little shortcut; bigger and more jumps, more places to fuck up; if you crash into water either you get back on, or if you go off a cliff the little thing puts you back on the path and you're blinking; bigger, longer, more exaggerated, things that mess with you, FANTASTICAL." And: the lap changes kind as you go (road, lake, glide).

Dev menu VEHICLES > FUN TRACK (`?sb=funtrack`, the same as `?sb=roads&fun=1`). Code: `src/12zzt_funtrack.js`. Frames: `images/feedback/funtrack/` (`plan.jpg` first). The race track (`?sb=roads`, the drive lot) is not touched; nothing here runs there.

## Build 1

5.7 km, 24 m wide, the original's plan x1.9, 0 to 45 m high.

| at | what |
|---|---|
| start | JUMP 1 over the water |
| climb | up to 40 m; SHORTCUT, the ledge: 8 m wide round the cliff, no walls |
| top | dirt slalom; JUMP 2, since build 2 THE FLIGHT through the rings |
| under the bridge | four STOMPERS, one half of the road each: they shudder .55 s, then fall |
| after them | SHORTCUT, the gully: 7 m wide, a jump over water |
| lake | about 350 m on the water, buoys + gates; cars fold into hover by themselves, the bike too |
| climb, second bend | THE MOUNTAIN LAUNCH: straight on where the road turns back, off a pad, down again 200 m on and two bends higher |
| last straight | JUMP 3, a LAUNCH PAD over 100 m of water, then THE LOOP, then the drift ring |

- **The loop** is a piece: `ftLoopAdd({ s, r, lane, half })` on any straight. Rails close in on its lane from 60 m out. Every car (hover or wheels) and the bike rides it on the same few lines: speed against gravity, about a sixth of it lost at the end; too slow and it peels off, turns back onto its wheels and drops on the road. The camera stays behind the car in the car's own up.
- **SELF-DESTRUCT (12zzz_selfdestruct, the default since 2951)**. In a race, wheels down off the road for .35 s starts the count: beeps at .1 / 1.55 / 2.65 s (`SD.beeps`, `SD.hz`), red lamps, rattling plates; back on the road stops it. At 3.1 s (`SD.zero`): the car's own breakaway, she flies up, the picture goes with her, the folded car slams down a little behind where she left the road (.66 s), opens, she lands in it (1.62 s), away at 13 m/s (`SD.go` 1.95 s), 1.8 s without damage.
  - THE SAVE: a fresh boost press (button, flick, Space, pad B / R3; an empty tank is fine) between 2.65 and 3.1 s (`SD.win`): an arc of 1.3 s with a backflip, away at 23 m/s, up to 4 plates lost, 5 chips.
  - A real fall (flight gap, deep water, the cube's hole) blows at once, in a race or not. Free driving has no count: only a fall out of the world, deep water, or stuck for 4 s. A skipped gate in free driving ends the lap and fetches nobody.
  - Rivals off the road within 90 m of her blow and fold out again in about 5 s; further off they go back on their rail.
  - She stays `T.ride` all the time; `T._rs` holds the script (`sd` = the bang, `sv` = the save, `tele` = keep the teleporter: RACE AGAIN, a missed gate in a race). A hidden car is not stepped by its own page, so `update` steps it. Cars without breakaway plates (truck, bike, cube pages) use the teleporter's blocks (`TPD.st` 4 = bang, 5 = crate). Switch: perf VEHICLES, OFF THE TRACK. Debug: `JAX.sd.count() / .blow() / .save()`.
- **The old helper (the switch)**: 13 m under the road, at the bottom, in water off the lake's line, or stuck for 2.6 s. THE TELEPORTER (12zzz_teleport): pink blocks run over the car, it is gone, they pour away, the picture is on the road, they close in and the car rolls out of them. .9 s; safe 1.2 s more (`FT.safe(T)`). One instanced draw, no new material. Perf VEHICLES: TRACK RESCUE TAKES. In front of a jump it goes back to the run-up; the third miss of the same jump in a row, it is carried over.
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
Cost: see below.

## What was tried and dropped

- Heights splined with the plan: the spline rounds a ramp's lip off. They are laid on afterwards, per piece.
- A shortcut's mouth following the lap's bank, then stepping to its own height: threw cars 1.3 m up. The difference now fades over 36 m.
- One guide rail at the loop: cars passed it on the left. Two now.
- The jump gaps with the kit's own ground: it is held up round a road's end, so a miss just landed on a hillside. `RD.carve` + `RD.after` (hooks in `rdTerrain`) open them.
- Gaps of 27 to 33 m: the bike cannot do them without boost.
- The rescue measured from the lip's height: it fetched cars out of good landings at jump 2.

## Launch pads

`12zzx_launch.js`, the piece in `docs/ROAD_PIECES.md`. Two here: `pad: 1` on jump 3's ramp, and `cut3` (a shortcut that ends in the air: `rise`, `pad: { to, h, T, turn }`).

- It borrows the flight's state (`T._jet` with `lch: 1`), so the camera, the landing and the car's live parts are the flight's. `flyJet(T)` is the real jet only.
- Held hard over she misses: beside the gap she lands on the grass or in the water, off the mountain she falls and the teleporter comes. Half a stick still lands.
- The fold is the hover's own at 1.7x speed. The bike lays its wheels flat. A car already hovering stays so.
- At the top the whole sound dips to a sixth for a moment (`LPAD.hush`).
- The plates drop again after .4 s: up any longer, they hid the car from its own camera.
- The spur has to leave the lap on the straight, before the bank begins, or the lap's outer edge stands over it like a wall.
- Test: `tools/live/fun_launch.js`.

## Lap timer + checkpoints

`12zzx_laptimer.js`. Nine gates (`FTT.at`, the start line first), none inside a shortcut's stretch, so every shortcut counts. The next one is lit.

- The lap starts at the line. Each gate shows the split against the best lap of that vehicle (kept on the phone, one best per vehicle).
- Pass a later gate, or go round the outside of one, and the teleporter takes her back to just before the one she missed; the clock runs on.
- Changing vehicle voids the lap.
- On screen: one line in the gap between the health frame and the map, in place of the sandbox title. `FT.lap = { t, last, best, cp, cps }`.
- Switch: VEHICLES > LAP TIMER + CHECKPOINTS; next to it, forget the best laps. Test: `tools/live/fun_timer.js`.

## THE RACE (12zzz_funrace)

- START: six boxes are painted before the line. She stops in the PINK one (2nd row back, left): the lamps over the line + a big 3 2 1 GO. Gas held during the count = a peel out, let go by itself at GO. Driving past without stopping = a free lap as before.
- The grid is `FRCG`: sample, metres to the right, lane, the gap each one likes to keep to her, how fast it is. It is also where `carsBreakHere`'s cars stand (12zzv).
- PLACES: her lap = the lap timer's checkpoints, so nothing can be skipped. Rivals: `C.rc.s`, samples since the line.
- RIVALS: real cars near her (12zzv's pilot, bumps, shots); on a rail along the road (`frcRail`) over the jumps, the flight, the lake, past the stompers + the loop, further than 95 m, or when stuck. On the rail they steer round her, never through.
- PACE: `frcProfile` (a good lap) x each car's own x a soft hand (`frcWant`: -18 % to +13 %, up to +25 % for one far behind). The last 700 m it only holds them back, so a lead there stays hers.
- BLOWN UP: a crate brings it back where it blew, about 8 s, about 60-200 m lost. In a race bumps alone can not blow HER car up.
- FINISH: the card. RACE AGAIN (tap, hold A, Enter), or the arrow by her place in mid race.
- Perf VEHICLES: THE RACE, RACE LAPS (2), RACE RIVALS' PACE. Debug `JAX.race`. Whole race by autopilot: `tools/live/fun_race.js`.
- Measured (4x4, one autopilot): 34 m/s = 1st or 2nd by under a second, 24 m/s = 6th by 12 s. Upright LOW, a frame every 4 s of a lap, race off / on: mean 120 / 133 draws, 174k / 184k triangles; worst 162 / 177 draws, 250k / 237k. The track alone is over 220k in five spots.

## Cost

Upright (390x844), LOW, limit 160 draws / 220k triangles. 104 spots round the lap and the mountain run-up: worst 159 draws, 216k. Frames: `images/feedback/funtrack/b6_budget.jpg`.

| | before | after |
|---|---|---|
| sample 239 | 171 / 236k | 155 / 210k |
| sample 396 | 154 / 246k | 130 / 187k |
| sample 554 | 162 / 245k | 144 / 201k |
| run-up to the mountain pad | 168 / 240k | 152 / 212k |

`12zzx_funlean.js`, only on this page (`FTN.on = 0` = as before):

- **Kerbs**: 260 triangles a block out to 36 m; past 15 m (and always in the puddle mirror) 12 a block, from the same points. It has to stop just inside the dark joints, or they smear into black gaps.
- **Grass** past 11 m: every other patch, never the ones at the road's edge.
- **Empty effect pools**: ten of them were sent to the GPU with nothing in them, twice on an effect frame. About 20 draws, on every page, not only here.
- **Checkpoint gates**: from far off only the next one; none behind the camera.
- **The flight's rings**: on wheels, only from the two stretches they can be seen from (`FTN.rings`; move the flight and measure again).
- **Parked cars** past 22 m: parts under 35 cm wait.
- The frame swings: the puddle mirror and the effects' half-size pass each run every other frame, so one reading can miss 40k triangles. `tools/live/fun_cost.js` takes the worst of 8.
- Tried, no use: hiding what stands behind a hill. At sample 554 one block of 47 was hidden.

## Open

- **Next**: a corkscrew, waves on the lake, more hazards, then the look (the loop, stompers and gates are plain shapes in our colours).
- Not tried: a real phone, boost over the jumps, evening and dream, several cars at once, getting out of a car on the loop or the lake, on foot round the loop (she can walk through its ribbon).
- After the lake the truck and hero car sometimes still hover when they reach jump 3 (they cross it either way).
- Triangles: the four spots above.

## Build 2: THE RINGS (jump 2 is a flight)

Colin: "I like the idea of going through rings; maybe the rings turn you into a jet." Frames: `images/feedback/funtrack/b2_*`.

A motorised RING GATE stands on the lip of jump 2. Through it, in .45 s, wings + jets fold out of whatever she drives. 390 m over the sea along a line of rings (7 on the line, one of them moving; 2 small ones on a harder line), 8.6 to 11 s in the air. The last ring folds her back to wheels over a 38 m wide catch road.

- **Code**: `src/12zzv_flight.js` (the piece `flyAdd`, the flying, the camera, the landing), `src/12zzv_flightkit.js` (the machines, wings, jets, trails, wind). The place: `FTLAP.path`'s `fly:1` items + `FTLAP.rings`; `RD.carve` / `RD.after` dig the inlet under it.
- **Flying** (`flyPhys`, one for every car and the bike): stick = turn + climb, banks, levels by itself, and leans to the next ring when the stick is let go (`FLY.help`). A ring = 3.1 s of push + speed + a little boost; out of push she slows and sinks. Boost, shooting as on the road; flick up = a burst, flick sideways = a barrel roll. The gas thumb still up at take-off is not a climb until it moves.
- **Lost** (`flyFail`): in the sea, 24 m under the line, 85 m beside it, or 4.5 s without getting on = the teleporter, back to the run-up; the third time it puts her past the jump.
- **Landing**: carried in over the middle of the road, levelled; springs, dust, a .07 s hit pause (HITSTOP switch), thud + haptic.
- **Wings**: `FLKS` has one row per car (where the root leaves the body, sizes, angles, jets, tail fins). Heroes with their own row wear their own atlas (their doors are the wing roots): cyan, kuro, mammoth, `_` for the rest. Buggy, Rambler, truck, bike share one painted kit. Built when she gets in.
- **Rings**: instanced (6 to 8 draws), simple blocks past 105 m, solid to shots + grenades (`rdSolidP`), not to cars.
- **While she flies** rock, walls and road past about 400 to 560 m are not drawn (`FLKV`): she sees more of the lap from up there than any place on the road does.
- **The next ring** (`q.ht`, per block, into the shader through the kit's unused `aCh`): its own panels, teeth and engines burn; later ones wait dark. **The sea** (`12zzv_flightsea.js`): whitecaps and a clearer view only while she flies (`FLSEA.cap`), nine rock stacks to fly past (solid: she is thrown off, shots stop), a wake and spray below 14 m. She may go down to the water early on; near the end there is no way back up. `FLY.help` is 1: hands off she does not make it, a shaky hand does.
- **Switches** (debug panel, VEHICLES): FLYING, STICK UP: CLIMBS / DIVES; help, speed, turn, climb, how long a ring lasts, camera distance.

Scripted flights (landed / flown), LOW headless: a good pilot 8.6 to 8.8 s with every ring, every vehicle; shaky + .3 s late 11.5 s; hands off about 10 s, misses three; flying 14 m beside the rings 10 s; stick held up = sinks, drone; held left = drone.
Cost upright: gate 106 to 116 draws / 184k; mid-flight 92 to 146 / 131 to 192k; last ring 156 / 183k; touch-down 151 / 176k.

## Tests

`tools/live/page.mjs` holds a page open; scripts for it: `fun_lap.js` (a lap, any vehicle, with or without the shortcuts), `fun_loop.js` (20 runs at the loop), `fun_nades.js` (the colliders), `fun_cost.js`, `fun_fly.js` (one flight: who, how well), `fun_flyshot.js` (freezes a moment of it for a picture). `node tools/sbcheck.mjs "roads&fun=1"` boots it.

## Handover (the driving list, builds 2890 and up: night races, flips, roof landings, peel out, the race, the teleporter)

- Whole race, fast: `tools/live/fun_race.js`; costs round the lap: the same with `window.LPROF = 1`.
- Not tried on a real phone or a real pad: any of it. Colin's word on the default laps (2 = about 7 min) is open.
- Over 220k triangles in a few spots of the lap with or without the race (upright LOW): the stompers, the flight, the last bends.
- `_kuro`, `_mammoth`, `_truck`, `_plain`, `_buggy` can not be boarded by hand (12zzv, `vehHold`).
- The cube page for the headless kit: `page.mjs <root> <port> cuberace`; it never prints READY (it waits for the roads), but answers.

## What is left (the worker who built the race, the flips, the peel out and the self-destruct has stopped; 2951)
- To judge by hand or ear, never done here: the beeps, the power-down and the save's sound; the save's window (`SD.win`) on a phone's flick and on a pad; how the flight of the picture feels.
- The motorcycle's self-destruct is written but was never run (new bikes are coming). The cube TRACK page shares the cube race's code and was not run by itself.
- The truck and the cube pages' cars have no crate model of their own on the track: the truck folds out of pink blocks.
- Colin has not chosen: 2 laps (about 7 minutes) or 1 as the race's default (`FRC.laps`).
- Not built, he likes it: a giant sky-squid arm that puts the car back.

## Tidy (`src/12zzzzz_tidy.js`, Dec 24)
Colin: "the race track kind of feels like there's stuff just scattered ... like a dirty room". The part loads after the road kit and only takes away or groups; nothing is modelled in it. It runs on `?sb=roads`, the fun track and the drive lot, never in the city. Off: `jax.tidy` = OFF, or debug panel VEHICLES/ROADS "TRACK TIDY" (next load); then everything is laid out as before.
- **The rule:** 90 m planted, then 150 m calm (`TDY.plant`, `TDY.calm`). A small thing stands only where a big one gives it a reason: bushes in threes and fours at the feet of trees, small rocks against big ones, one leaf drift in 150 m, against the kerb beside a maple.
- **Water:** 11 % of the road wet instead of 28 % (`TDY.wet`; 4 % on the peak, whose straights lie along the deepest hollows). The pools with the pink sky in them were the worst of it: one in every second view, and they hid the road.
- **Grass:** one calm green (`taTurfTex` + `taRocks` wrapped in 12zzzzz_tidy, brightness `TDY.turf`). Keep the texture's contrast low: the toon steps turn small differences into bright blotches a few metres away.
- **The city street** (same switch, there called STREET TIDY): the roads' water level is `RDT.U.srfLv`, the street's own; `SRF.U.srfLv` belongs to the alleys, do not lower that one. The pale pools of the first stretch were not that water but painted sheets in 12zb_front (`STFM.pud`, `STFTD`): flat sky colour by day; now a real reflection, 3 of 12 kept.
- **Paint:** SLOW and the chevrons before a bend stay; SLOW stands inside her lane (.5 to 4.1 m right of the middle), because the wide one was cut to "OW" upright. The wrench, the skid arcs and the arrows down the middle are not painted.
- **Pick-ups:** on a road with no hand-made list (`r.put`), a row of power-ups every 420 m and a chip trail every 260 m. What hangs over a jump, in a ring or in a shortcut is left alone, it shows the line. The fun track's list was already sparse, so almost nothing changed there.
- **Kept whole:** trees, hedge rows, cliffs, tyre walls, lamps, big rocks, jumps, hives, balloons.
- **Order matters:** `rdTable` was bound to `srfTables` before this part loads, so the water level is set in the `rdTrees` and `tpBuild` wrappers (the peak has no `rdTrees`). `JAX.tidy.n` holds [before, after] of every count.
- Maps + pictures: `images/feedback/dec24/clean2_*.webp`.
