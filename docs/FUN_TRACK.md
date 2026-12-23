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

## Next

The GLIDE at jump 2 (a big launch, gates in the air, a wide catch road), lap timer, checkpoints that stop skipping, a corkscrew, more hazards, waves on the lake, then the look.
