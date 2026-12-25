# LONGWAVE, the big battle map

One map for the Mother mode, 640 x 640 m, four homes. You need your car. In the menu: PLAY, BATTLEGROUND, MAP: LONGWAVE (`maps` in `src/17a_onemenu.js`, picture `images/modes/longwave.webp`).
Open it: `?sb=longwave` = the match; `?sb=longwave&empty=1` = only the land, to drive (DEV PLACES, MODES, LONGWAVE).
The paper: `images/reference/battle_layouts/longwave/longwave_plan.jpg`.

| file | what is in it |
|---|---|
| `src/12zzzzz_lwplan.js` | **the plan, only numbers**: homes, roads, mountain, lake, hills. Read by the game and by the paper |
| `src/12zzzzz_longwave.js` | how the plan becomes a map: roads that meet, jumps, the cut's roofs, outer walls, walls to drive through, throwers, rising bridges |
| `src/12zzzzz_lwsights.js`, `12zzzzz_lwroads.js` | the big sights by and over the roads; what the roads are made of, rows beside them |
| `src/12zzzzzz_lwswing.js` | the turning bridge in the east gap |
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
| a lever raises the bridges, both nets know them. Since build 5: in three gaps; the east one has the turning bridge | |

For online: `lwvWall(home, wall, dir)` breaks a wall, `lwvAirTake(i, side)` takes a chip in the air: the only two places that decide something. `LWVA.L`, `LWVS.C[home].brk`, `LWVS.split` are fixed lists.

Room for a moving part: the west gap over the cut (-140, 0), the east gap over the lake (140, 0), 88 m wide each.

Look at the ground without playing: `tools/battle/longwave_match.js` (`lwNet()`), whole matches: `tools/battle/match.js` (`bgmSeries(12)`), both in a `live.mjs` with `SB=sb=longwave`.

Pictures from her eye: `images/reference/battle_layouts/longwave/eye_*.jpg`. Take them with the game's own camera and her standing there: the fog wall is centred on HER camera, so a test camera far from her shows a strip of sky that no player sees.

## BUILD 3: the look, and waves of robots

Before / after from the same eight spots: `b3_before_after.jpg`. A home under attack: `b3_siege.jpg` (both in `images/reference/battle_layouts/longwave/`). The old look: `&lwlook=0`.

| what | where | the rule |
|---|---|---|
| beside the roads: crash barriers with sponsors, tyres, drums, pipes, blocks, scrap, stripped cars, rocks, tall grass | `src/12zzzzz_lwlook.js`, table `LWL` | two or three groups close together, then 60 to 130 m of nothing. Never strewn (Colin on the race track: "like a dirty room that needs to be cleaned") |
| boards on the walls of the race road, five gantries over it | `LWL.wall`, `LWL.over` | turned to those who come. Colin's invented brands only, all in one draw |
| each big jump: something to fly through, arrows, a striped lip | `LWLJ` | north a scaffold with a board, east two leaning cranes, south jaws, west three pipes over the cut |
| a landmark per home | `LWLM` | HIGHROCK the tower, HARBOUR a dock crane, THE SINK a pit head with two wheels, THE BANK a stump with a dish |
| tyre marks | in the bends | `12zzzzz_tidy` drops arrows and skid marks on every race road; this map lays a few on purpose (`TDY.keep`) |
| **waves** | `src/12zzzzz_lwwave.js`, table `LWW` | a machine side gathers its robots at home and sends 6 at once every 60 s, or 5 after 90 s. `lwwGo(side, robots, seconds)` is the one place that decides. State: `MGM.S[side].wave` |

Her own robots keep doing what she tells them. For every side: x 1.45 walking pace on the open road, until 62 m before the enemy.

### Found on the way, fixed

* Whole waves stood at the road's edge at three homes: the land lies half a metre lower there, one step too deep for a robot. Robots now take a step of up to 1 m.
* Robots walked to the lip of a raised bridge and back: the gap is 88 m, they look 45 m ahead. Three points on each bridge now.
* A robot that landed on the Old Mother's back stayed there. It jumps down now.
* On LOW, in a crowd, only the three nearest robots should have every bolt. On every battleground another line set that back each frame. Fixed in `12zzzzz_bgtoys`, so it helps all of them.

### Measured

| | |
|---|---|
| 12 matches, waves, no errors | 388 to 451 s each; 174 waves: 81 % of 5 to 7 robots, 19 % smaller |
| seconds with 5 or more enemies within 60 m of the Mother, all 12 matches together | HIGHROCK 218, HARBOUR 175, THE SINK 184, THE BANK 164. Before, never more than three at once in the match watched |
| the 8 jumps with the gates in place | truck 8 of 8, buggy 8 of 8 |
| the 15 ways, both directions, truck | 30 of 30, the same times as in build 1 |
| empty map, LOW, upright | at most 112 draws, 173k triangles |
| a home under siege, LOW, upright | 106 to 146 draws, 180k to 217k; one moment 138 / 245k |
| the same sideways | **over the limit**: up to 182 draws, 290k |

### Is the map fair?

Place 1 = best; fair = 2.5 on average and a quarter of the wins. In every round each type lives equally often at each home.

| home | round 1 (12 matches) | rounds 2 to 4 together (29 matches) | wins of 29 |
|---|---|---|---|
| HIGHROCK | 3.42 | 2.66 | 5 |
| HARBOUR | 2.08 | 2.14 | 13 |
| THE SINK | 1.67 | 2.52 | 7 |
| THE BANK | 2.83 | 2.69 | 4 |

Chance alone moves each of the numbers from 29 matches by about 0.2.

| type | rounds 2 to 4 | wins of 29 |
|---|---|---|
| cars | 2.59 | 6 |
| towers | 2.72 | 7 |
| wasps | 2.69 | 7 |
| walkers | 2.00 | 9 |

* **What was wrong:** HIGHROCK's front is a cliff, so its enemies come in by the east gate, all at one spot. Its own robots gathered in front of the Mother, beside that line. Of the attackers that got near, 82 % reached her (60 to 63 % at the other homes). Its robots now gather on the line (`LWW.at[0]`).
* **HARBOUR** looked too strong in rounds 2 and 3 (1.6). In round 4 other sides lived in the homes (`NBT.setFlip`), and it came to 2.92. So its lead is not shown to come from the map, but it is the home to watch.
* **Walkers** are the strongest type here (2.00). Not touched: the types are shared by all maps.
* Rounds 2 to 4 are not all the same rules: in round 2 HIGHROCK's robots stood at (24, 12), since then at (32, 2).

### Weak

* Sideways, a home under siege costs up to 182 draws and 290k triangles on LOW; the limit is 160 / 220k. Most of it is shared: robots, cars, heroes.
* Her copy that shows through walls was drawn in every picture looked at, 12 500 triangles, also when nothing hid her (shared, not touched).
* Two places on the race road's banked edge show up in `lwClear()` as solid (222, -148 and -224, 147): it is the road's own tilt 3 m ahead of the probe. No car touched anything there.

### Not checked

The full texture memory with the sponsor pictures (66 of the 159 textures were counted: 82 MB; the limit is 135). A real phone; online with friends; rival cars against each new barrier; blades and hover board; the summit track; the jumps and the ways once more after the last savings (those only change what is drawn).

### Handover

* Everything is on main. Switches: `&lwlook=0` = the old look; `LWW.on` = the waves (console: `JAX.longwaveWaves`).
* Tests, in a `live.mjs` with `SB=sb=longwave`: `match.js` `bgmFair(12)` (about four minutes a match), `longwave_drive.js` `lwJump`, `lwGo`, `lwClear`, `lwSolid`. For fairness always turn the sides over the homes as well (`NBT.setFlip(1..3)`): without it a home and a side number cannot be told apart.
* In `MGM.auto` she stands far away, and robots far from her are not drawn: for pictures or numbers of a fight set `MGM.auto = null` and let her stand there.
* Which build the fairness rounds ran on: round 1 = build 3356 with the waves added, before they were on main; round 2 = 3385; rounds 3 and 4 = 3385 with HIGHROCK's robots at (32, 2), on main since 3398. When all Mothers overheat (`MTGR.heat`, shared): see the table below.

| round | overheat from | a match lasted |
|---|---|---|
| 1 | 5:00 | 388 to 451 s |
| 2 to 4 | 4:30 | 366 to 446 s |

Nobody has compared the two times on this map with everything else the same.

**Open (the orchestrator's list, Dec 24; 1 and 2 are done in build 4 below):**

1. The long open roads still look empty from the driver's eye (pictures 1, 3 and 8 of `b3_before_after.jpg`). Not more things everywhere: one strong sight per road that pulls you on.
2. The landmarks bigger on the horizon, so you always know which home you drive to (`LWLM` in `12zzzzz_lwlook`).
3. Sideways under siege: agree with PERFORMANCE who cuts what; the map's own part belongs here.
4. A match with a friend in two local browsers: are the waves and the gates the same on both? (`tools/netplay.mjs`, `tools/netbattle_match.js`)
5. A match on a real phone. After that a moving part in the west or east gap.

## BUILD 4: roads that pull you on

Before / after from the driver's seat (the eight cameras of build 3, then the eight long roads): `b4_before_after.jpg`. The old state: `&lwsights=0`, or LONGWAVE BIG SIGHTS in the debug panel (after a reload; the west road's rocks stay).

One strong sight per main road, each a different thing, with quiet road between them. Table `LWG` in `src/12zzzzz_lwsights.js`.

| road | the sight | size |
|---|---|---|
| north-east | an orange freighter on the shore with a painted grin, CHEW-FREE on its side | big |
| north-west corner | a giant leaning sign: SHOOT; its fallen half says PLEASE DON'T | big |
| south | a striped pipe you drive through, and one broken ring standing alone before it | big, small |
| east, over the lake | a broken ring road on four piers, a slab hanging from its end | big |
| west | a gate of bare rock, 44 m on the outer side, 31 m on the inner (`LAND.ridges` in `lwplan`) | medium, quiet |

* **The homes' landmarks** are 1.6 x wider and 1.7 x taller above 9 m, each in its home's colour. Their feet and what you can bump into are the same.
* **The ground beside the roads**: large patches of straw, heath, moss and dust, furrows in two fields, a muted tone of its own around each home.
* Four gantries and one board of build 3 are gone: they stood in front of the new sights.
* The land is cut into pieces of 420 m, not 200 (`BGL.chunk`): that pays for the sights.

| measured | |
|---|---|
| empty map, LOW, upright, 33 views | at most 101 draws, 106k triangles; mostly 1 to 21 draws fewer than before |
| the same sideways, 49 views | at most 135 draws (before 148), 153k triangles (before 149k); on average 9 draws fewer, 1 to 2k triangles more. Name by name the map's own part moves by -2k to +1.2k; the rest is sky and barrels coming and going |
| a lap in the truck | 94.3 s and 94.0 s back, no wall touched: as before |
| across the water, truck | both ways, the same times |
| `lwClear()` | the same two known places on the banked edge, nothing new |

Weak: the west road is the quietest and its sight the plainest. From the start gate and up the jumps little is new. Between two sights the asphalt itself still looks the same everywhere.

Not checked: a real phone; the cost in a match and under siege with the sights; the jumps, buggy and throwers again; flying things against the ring road; texture memory (no new pictures were added).

Tools: `tools/battle/longwave_eyes.js` (`lwLook('a1')`, `lwCosts()`), `tools/battle/longwave_cost.js` (what draws what).

## BUILD 5: the turning bridge (east gap)

Before / after from the driver's seat: `b5_before_after.jpg`.

`src/12zzzzzz_lwswing.js`, table `LWSW`. The gap as it was: `&lwswing=0`, or LONGWAVE TURNING BRIDGE in the debug panel (after a reload).

One bridge, 88 m long, on a drum in the lake at (140, 3). Two roads cross there, and it can serve only one of them:

| it lies | the open road | what the other road is |
|---|---|---|
| west to east (first) | from the middle's ring over THE ISLE to the race road | the north to south jump, as before |
| north to south | HARBOUR to THE SINK, straight over the gap | a jump from quay to quay |

* It turns first at 0:45, then lies north to south for 100 s and west to east for 50 s (`LWSW.first`, `stay`); a turn takes 12 s of that. Lamps and a horn warn for 5 s; a sign at each of the four roads shows a green arrow (road) or orange peaks (jump).
* Its place follows from the match clock alone, so every phone has it in the same place. Nothing is sent.
* The launch pads of the road that is open sleep (`P.off`). The lever by the Old Mother raises the other three bridges and leaves this one alone.
* Robots and cars have it in their nets only while a crossing can still be finished: 16 s before a turn nobody plans a way over it any more (`last`).
* The lever's bridges were tried with it: they come up, the nets know them, they sink again; the turning one stays as it lies.
* On the deck robots go along its middle to the end nearer to their goal; who can't make it before a turn waits, is carried round and walks off at the other road (`lwsWalk`, `lwsOnto`).
* Whoever stands on it is carried round. A car half on the deck, half on the road is rolled to the nearer side in the last 1.8 s (`lwsSeam`).
* New roads: `quayW` and `quayE` in `lwplan`. The two leaning cranes of the east jump are gone, the bridge needs their room.

| measured (empty map) | |
|---|---|
| the truck drives over it | 8.0 to 9.3 s, all four ways, no wall touched |
| truck jumps that took off, at rest and during a turn | 10 of 10 landed |
| standing on it while it turns: her, truck, buggy | carried round, or left on firm road when they stood at the very tip. None in the water |
| HARBOUR to THE SINK for robots | 690 m, 593 m while it lies north to south. No other way changes |
| upright, LOW, DREAM | at most 97 draws, 108k triangles (view `b6`); the bridge near by is 2 draws, 5.7k triangles |
| sideways, LOW, 55 views, against the map without it | at most 109 draws, 129k triangles (without: 111 / 135k). From the yards of HARBOUR and THE SINK about 1 draw and 1 to 2k triangles more: farther than 170 m only its biggest faces are drawn (`lean`, `keep`), and the small things by the roads go at 100 m, not 110. Single views jump by 15 draws with or without it |
| HARBOUR with 11 robots at it, upright | 107 draws, 219 to 220k triangles; with the bridge hidden 107 / 218k. That was before the far version was cut from 1,700 to 1,000 triangles |

**Robots, a test with five of HARBOUR's set down at the north lip, sent to THE SINK (build 3412 + bridge):** with time left all five went over and on to THE SINK's gate; 24 s before a turn two or three waited on the deck, rode it and walked off on the ring's side, the others took the road. None in the lake.

What was wrong before that: with 60 s each way nobody ever crossed in five matches (from a home to the bridge a robot walks 40 s); on the deck they steered straight for the far Mother, along the rail; one walked off the side during a turn and stayed in the lake for 85 s.

**12 matches on build 3412 + bridge**, sides turned 0, 1 and 2 homes on, machines at medium. They lasted 336 to 437 s, no errors:

| home | place | wins of 12 | (29 matches before 3412) |
|---|---|---|---|
| HIGHROCK | 2.67 | 2 | 2.66 |
| HARBOUR | 2.08 | 5 | 2.14 |
| THE SINK | 2.58 | 2 | 2.52 |
| THE BANK | 2.67 | 3 | 2.69 |

No sign that the bridge moves the homes. Chance alone moves a place from 12 matches by about 0.3, and the rules changed in 3412, so this is no proof. By side number: 2.08, 2.42, 3.00, 2.50. By type: walkers 2.17, cars 2.33, wasps 2.58, towers 2.92.

In those matches robots crossed it 14 times (all north to south or back) and machine cars were on it for 18 s. None stood stuck on it. Twice a hero and three times a robot was in the lake near it; the first log lines fell at 1 and 6 s, when a hero stood on the bridge at the start of the next match and it jumped back under them. Since then a new match takes along whoever stands on it (`lwsBack`, tested with three heroes); the matches were not run again after that.

### Weak

* Robots use it about once a match: only waves between HARBOUR and THE SINK gain by it, and those are chosen at random.
* West to east nobody but a player has a use for it: no robot's way gets shorter.
* (Corrected in build 7: a late car does not end in the lake.)
* Not of the bridge: ten times in the 12 matches a robot stood 12 s or longer near the west jump (-140, -100), four times at (-140, -60). Not looked into.

### Not checked

A real phone; online with friends; how the horn sounds; hovering under it; a siege held sideways.

Tools: `tools/battle/longwave_bridge.js` (`lwbAt`, `lwbDrive`, `lwbRide`, `lwbJump`, `lwbCome` (nobody at the wheel: the pads do not see it), `lwbLate`, `lwbWatch`), views `b1` to `b6` in `longwave_eyes.js`.

## BUILD 6: what the roads are made of

Before / after from the driver's seat (the eight old cameras, then eight along the ring road): `b6_before_after.jpg`. The old state: `&lwroads=0`, or LONGWAVE ROAD SURFACES in the debug panel (after a reload). It brings back the old roads, rows and sights together.

**Surfaces.** `src/12zzzzz_lwroads.js`, through the hook `RD.paintX` of the road's own shader: no draw, no triangle, no new texture.

| road | made of |
|---|---|
| west | old concrete slabs, some black, sand blown across in long tongues |
| north | patched harbour tarmac, orange edges, a field of cargo stripes every 150 m |
| south | two worn pink and violet racing stripes, dust at the edges |
| east, over the lake | blue steel plates with rust, a field of grating between hazard strips every 36 m |
| the four big jumps | yellow bars that get wider towards the lip |

Turning roads change over in rough patches, not on a line. The lane paint is worn on all of them. The spokes keep the plain tarmac. At night the pink line of the shared road paint stays as it is.

**Over the road.** Both in `src/12zzzzz_lwsights.js`.

* THE CRANE (131, -288): the harbour crane's arm reaches over the north-east corner with one box on the hook, about 11 m above the road, right after the freighter's teeth.
* PLEASE DON'T (-300, -166): the fallen half of the sign hangs crooked over the west road on two trestles beside it. Behind it you read SHOOT. On its back CHEW-FREE. Its lower edge is about 11 m up.

**Rows.** 358 small things in clusters of 5 to 9, 24 to 62 m of nothing between them (`LWR.row`): posts, barriers and broken rail on the ground, posts with boards on the rim wall where the road is a bridge (two thirds of the race road). They stand in the draws of the small things and go at `LWL.near` (100 m). The ones on the rim wall have no collider: the wall below stops a car.

### Measured

| | |
|---|---|
| sideways, LOW, 55 views, against `&lwroads=0` | 0 draws and 0k triangles on average; at most 103 / 129k (without: 102 / 129k). Single views jump by 15 draws both ways |
| HARBOUR with 11 robots at it, upright, LOW | at most 105 draws, 212k triangles |
| a lap | truck 94.3 s, back 94.0 s; buggy 95.5 s, back 95.3 s; no wall touched, as before |
| road free of colliders | 24,591 points: 4 hits at the loop, the same 4 without this build |
| matches | 2, machines at medium: 405 and 403 s, no errors, no robot stood still near the new sights. Too few to say anything on fairness; homes, chips and ways are untouched |

### Weak

* The shader of the roads does more work in each pixel. Draws and triangles do not show that, and no phone was at hand. If a phone gets slower, this is the first switch to try.
* At night the surfaces are dark; mostly the slabs' joints, the patches and the edges remain.
* On the ground there is room for only 47 things: the rest stands on the bridges.

### Not checked

A real phone; a siege held sideways; cars or wasps of the machines hitting the trestles on purpose.

## BUILD 7: late cars, robots at an edge, lighter yards, broken edges

**A late car is thrown across.** 2.5 s before the bridge goes (`LWSW.fly`) the four launch pads wake and the signs change to the jump: road until then, jump from then on, nothing in between. No barrier is needed. Measured with `lwbLate` (the game's own frames, somebody at the wheel, truck at 30 m/s): four ways, eight moments each, from 4 s before the turn to 4 s after its start. 30 of 32 got over. The two others came from the east while the bridge still lay still: that road meets it at 14.5 degrees and the test does not steer. The three of 13 "in the lake" of build 5 were driven without anybody in the car, and the pads ignore an empty one.

**Robots that stood at an edge.** The next point of the net is picked by distance; now and then a cliff, a ramp's wall or the end of the walking grid lies before it. Found by logging every robot that got nowhere for 8 s, with its last 17 s:

| where | why |
|---|---|
| foot of the west jump (-132, -96) | the point lies behind the ramp's wall |
| rim of the mountain (-76, -28), 15 m up | the next road point is at the foot of the cliff. One robot stood there for over three minutes |
| lip of a bridge raised by the lever (-47, -138) | no walking grid over the gap: it ran to and fro |
| a dip at (-106, -130), the middle (17, -3) | the same as the first |

* Over the lever's bridges they walk along the middle now, like on the turning one (`lwsLever`).
* Who is on its way, shoots at nobody and gets nowhere for 5 s (11 s near its own Mother) jumps with its own jets to a point nearer to its goal, over what lies between (`lwhWatch`, `LWH`; off: `&lwhop=0`).
* Two points of the net are taken out (`LWH.skip`): (-126, -71) and (-126, -62), behind the wall of the west jump's ramp. Who had jumped away from there was sent back to them.
* Tried and thrown out: only points one can walk to straight; leaving out for the rest of the match what somebody could not reach. Both made whole waves run to and fro between two points.

**12 matches with this build** (sides turned 0, 1, 2; machines at medium; 327 to 451 s, no errors; before the point (-126, -62) was taken out):

| home | place | wins | (build 5) |
|---|---|---|---|
| HIGHROCK | 2.67 | 2 | 2.67, 2 |
| HARBOUR | 2.33 | 4 | 2.08, 5 |
| THE SINK | 2.67 | 2 | 2.58, 2 |
| THE BANK | 2.33 | 4 | 2.67, 3 |

By side number 2.08, 2.67, 2.42, 2.83; by type walkers 2.08, towers 2.42, cars 2.67, wasps 2.83. Robots that stood 12 s or longer on their way: 2 in 12 matches (build 5: more than 14), none of them at the west jump; four stood 8 s or more, one of those at (-126, -62)'s wall. 221 jumps, 18 a match, most at HIGHROCK's rim (-150, -220) and out of the yards. One robot was 15 s in the lake.

Weak: on the high south road (20 to 50, 288) two robots still stood up to 16 s; the walking grid ends before it, why they did not jump is not known.

**Lighter.** A yard's dressing (14,600 triangles at HARBOUR), the big boards and the jumps' gates were each one piece that was drawn whole, also what lay behind her. On phones they are cut into squares of 24 m (`lwvSplit`, `LWVS.cell`; as before: `&lwsplit=0`). Still one draw. HARBOUR upright with 11 robots at it, three directions: 176, 138 and 187k triangles, 82 to 105 draws (before: up to 214k). Eight views of the yards with and without it: no difference to be seen.

**Broken edges** (picture `b7_road_ends.jpg`; 12zzzzzz_edges, docs/ROAD_PIECES.md) are on here now (`EDG.lw`), together with the roads' surfaces: ten road ends are chewed, cracked and overgrown, 25 kerb stones are gone, the yards' floors crumble at their borders.
