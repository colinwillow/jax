# LONGWAVE, the big battle map

One map for the Mother mode, 640 x 640 m, four homes. You need your car. In the menu: PLAY, BATTLEGROUND, MAP: LONGWAVE (`maps` in `src/17a_onemenu.js`, picture `images/modes/longwave.webp`).
Open it: `?sb=longwave` = the match; `?sb=longwave&empty=1` = only the land, to drive (DEV PLACES, MODES, LONGWAVE).
The paper: `images/reference/battle_layouts/longwave/longwave_plan.jpg`.

| file | what is in it |
|---|---|
| `src/12zzzzz_lwplan.js` | **the plan, only numbers**: homes, roads, mountain, lake, hills. Read by the game and by the paper |
| `src/12zzzzz_longwave.js` | how the plan becomes a map: roads that meet, jumps, the cut's roofs, outer walls, walls to drive through, throwers, rising bridges |
| `tools/battle/lwplan.mjs` + `layouts/longwave.py` | the paper: `node tools/battle/lwplan.mjs /tmp/lw.json && python3 tools/battle/layouts/longwave.py <dir> /tmp/lw.json` |
| `tools/battle/longwave_drive.js` | the drives: a lap, the eight jumps, every way from home to home, is every road free |
| `tools/battle/floor.mjs longwave` | do her feet and the drawn floor agree |

It stands on the battleground's page (`12zzzzz_battle`, its homes, middle, pads, switches): `sb=longwave` = `sb=roads&bat=1&lw=1&mom=1`. Its plan takes the place of the battleground's (`BGP`) before anything is built. No shared rule was changed.

## The map

| | |
|---|---|
| The race road | a closed loop, 2.8 km, 24 m wide, round corners of 38 to 70 m; high on pillars in the north and south, over itself in the west |
| The inner square | four short open roads, each with an 88 m jump in the middle |
| The ring | 100 m across, 16 m wide, round the Old Mother; four spokes to the square's corners |
| The mountain | 50 m high, in the west. THE PASS goes round it, THE SUMMIT TRACK to the top |
| The cut | a slot through the rock: the west jump flies over THE LANE on its floor |
| Water | a lake in the east, two arms round the ring, two channels to the homes in the east (hover) |
| Open ground | the north field and the south field, about 260 x 130 m each, no road in them; the island round the Old Mother |

## The homes: each is an area of 116 x 116 m

| home | ground | open side | the wall you drive through |
|---|---|---|---|
| HIGHROCK | a table of rock, 11 m up | none: cliffs | south, at the top of a dirt track out of the cut |
| HARBOUR | flat, by the water | the water (east) | west, from the north field, under the race road |
| THE SINK | low, a 5.5 m bank of earth round it | the shore road (north) | north, from the lake |
| THE BANK | 6 m up, a palisade | the hill behind it (west) | east, from the south field, under the race road |

## Numbers to change

| what | where | now |
|---|---|---|
| a road's line, its corners' round, its height | `roads` in lwplan: `[x, z, round, height, flags]`, b = bridge, g = gap | |
| a road's half width | `w` in the same row | loop 12, north and south jump 10, east and west jump 7, pass 5 |
| the big jumps: how high, how long | `LWVS.jump` | 9 m over the lip, 2.4 s |
| the throwers: how high | `LWVS.thrower.apex` | 45 m |
| a broken wall stands again after | `LWVS.mend` | 60 s |
| the bridges over the gaps stay up | `BGSW.bridge.time` (shared with the battleground) | 45 s |
| chips in the air over the north and south jump | `LWVA`: how many, how high, `val` = worth, `back` = s until they hang there again | 3 a jump, 1 each, 30 s |
| the robots' ground and ways | `LWVN` | a point every 28 m |
| a home's walls, gates, tower stands, cover | `LWVH`, one row each | |
| how far the haze lets you see | `LWVS.far` | 620 m |

## BUILD 1: measured (Dec 24)

The car times, the jumps, the roads and the back ways were measured again after merging the day's other work. Foot times, the throwers, the switch, the solid test, the floor tool, the laps, the four times of day and the memory were measured just before that merge.

Times from home to home. **Car** = the truck with its own physics and an autopilot, no boost, there / back. **Foot** = walked with her own controls, one direction; (c) = not walked, only length / 7 m/s. **Blades** = NOT driven, only length / 27 m/s: the test driver for the skates does not hold a line yet.

| from, to | way | metres | car there / back, s | foot, s | blades, s (calculated) |
|---|---|---|---|---|---|
| HIGHROCK, HARBOUR | the north jump | 495 | 23.8 / 23.9 | - | - |
| | the race road | 576 | 23.6 / 23.3 | 82 | 21 |
| | the ring | 692 | 31.2 / 31.3 | 99 (c) | 26 |
| | back: north field, wall | 588 | 31.5 / 30.0 | 87 | 22 |
| HARBOUR, THE SINK | the east jump | 550 | 25.6 / 26.1 | - | - |
| | the race road | 906 | 35.3 / 35.4 | 127 (c) | 33 |
| | the ring | 693 | 31.0 / 31.0 | 99 (c) | 26 |
| | the water, on hover jets | 500 | 34.2 / 28.6 | - | - |
| THE SINK, THE BANK | the south jump | 495 | 23.5 / 23.7 | - | - |
| | the race road | 578 | 23.4 / 23.4 | 82 | 21 |
| | the ring | 698 | 30.8 / 31.1 | 100 (c) | 26 |
| | back: south field, wall | 555 | 25.5 / 25.3 | 79 (older line) | 20 |
| THE BANK, HIGHROCK | the west jump, through the cut | 507 | 24.9 / 26.6 | - | - |
| | the race road | 1614 | 58.7 / 58.9 | 229 (c) | 59 |
| | the pass, over the mountain | 513 | 23.2 / 22.8 | 71 | 18 |
| | back: the floor of the cut, wall | 578 | 31.4 / 30.6 | 82 | 21 |

A jump counts 2.0 s of flight and a landing at 42 m/s in these times (measured: 2.0 to 2.1 s, 43 to 44 m/s).

| other | |
|---|---|
| a lap of the race road | 2.8 km: truck 94.3 s, buggy 95.5 s, no wall touched |
| the eight big jumps | the six with a straight run-up: 18 of 18 land with the foot down (truck, buggy, rambler). The two behind a bend (north from HIGHROCK, south from THE SINK): 24 of 24 when the driver brakes for the bend, 21 of 24 with the foot down all the way |
| the back ways and the pass, three cars, both directions | all arrive (the way into THE SINK was driven again after its dirt ramp was built: 6 of 6) |
| the throwers | 4 of 4 come down on the island in the middle, 8 s in the air |
| the switch | all four bridges up, and down again by themselves |
| worst picture (LOW, 390 x 844, four times of day, 14 views) | 101 draws, 156k triangles, 224 programs once settled, 81 MB textures. In the first seconds 260 programs, over the limit of 250; the battleground's page does the same (271, then 229) |
| her feet and the drawn floor | the same in the middle of every road. On the outer edge she stands up to 0.12 m over the drawn kerb: it is drawn round, the road kit stands her on it as if it were flat, on every track |

### What went wrong and is fixed

* The bend before the north and south jump was too tight: foot down, 6 of 6 cars missed the ramp. Now 20 m wide, the last 50 m between two walls: see the table.
* THE BANK's palisade stood across the pass road, 1 m high. Cars hopped over it, she could not pass. A gate now.
* The cut's roof stood 0.6 m out of the race road's edge in the bend. Lower now.

### What is weak

* The north and the south jump are no quicker than the race road (23.8 against 23.6 s, 23.5 against 23.4 s). Instead three chips hang in each of the two arcs. East saves 10 s, west 34 s.
* THE BANK to HIGHROCK by the race road takes 59 s, the others 23 to 35 s.
* The water way was driven by the truck only; the buggy got caught in HARBOUR's yard.
* The robots' ground takes about 2.7 s to work out at the start (in a slow test browser; a phone was not tried).

### Corrected

The first version of this table said 29.6 s for the ring, north and south. Those drives had gone round the race road by mistake. The numbers above are over the ring, checked point by point.

### Not checked

Blades and hover board along the ways; the summit track by car and on foot; a real phone.

## BUILD 2: the match

The shared Mother match (docs/BATTLEGROUND.md), four sides, nothing of its own in the state. What this map adds, all in `12zzzzz_longwave.js`:

| what | why |
|---|---|
| the robots' grid reaches 262 m out and 24 m up | HIGHROCK lies 11 m up, the throwers stand 24 m beside their Mother |
| the robots' net: roads + points on open land and in the yards, joined only where a robot can walk both ways | before that no home hung together with any other |
| throwers: noticed from 48 m, 6 s in the air, 45 m high | the shared arc is made for a third of the way |
| the rivals' car net reaches into every yard | HARBOUR and THE SINK hung on nothing |
| a lever raises the bridges in all four gaps, both nets know them | |

For online: `lwvWall(home, wall, dir)` breaks a wall, `lwvAirTake(i, side)` takes a chip in the air: the only two places that decide something. `LWVA.L`, `LWVS.C[home].brk`, `LWVS.split` are fixed lists.

Room for a moving part: the west gap over the cut (-140, 0), the east gap over the lake (140, 0), 88 m wide each.

Look at the ground without playing: `tools/battle/longwave_match.js` (`lwNet()`), whole matches: `tools/battle/match.js` (`bgmSeries(12)`), both in a `live.mjs` with `SB=sb=longwave`.

Pictures from her eye: `images/reference/battle_layouts/longwave/eye_*.jpg`. Take them with the game's own camera and her standing there: the fog wall is centred on HER camera, so a test camera far from her shows a strip of sky that no player sees.
