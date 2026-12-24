# RACING: choose, race, win, spend, race again

Colin, Dec 24: racing "with the full loop" is the thing we could launch. Owned here: the race, the tracks, the result, the prizes and the shop. Elsewhere: the picking ring (RACE_GARAGE.md), online (ONLINE_BATTLE.md), paint for every ride (CHOOSE YOUR RIDE).

## 1. THE HONEST LIST (Dec 24, build 3203)
How it was looked at: a headless browser on the LOW setting. FUN TRACK, THE PEAK and CUBE RACE were driven start to finish by an autopilot against their rivals; the city lap and RACE TRACK were looked at from the driver's seat at three places; CUBE TRACK and BIKE TRACK only at their start. Nobody has judged the FEEL of any of them here: that needs a thumb on a phone.

| track | starts | places + laps | ends + result | again | the truth |
|---|---|---|---|---|---|
| **FUN TRACK** `sb=roads&fun=1` | only if you walk to a car, drive it into the pink box and stop | yes | yes | yes | The best race we have: jumps, loop, stompers, lake. But six cars finished within 3 s after a 3.5 minute lap: the rubber band is so strong that driving well hardly matters. Rivals' cars are empty. |
| **THE PEAK** `&peak=1` | same | yes | yes | yes | The race works, the big launch is great, the rest is bare: grey rock, no crowd, nothing beside the road. It says THE PEAK (GREY) on the screen. |
| **CUBE RACE** `sb=cuberace` | you stand beside the car; the race begins when you drive | yes, 1 lap | yes | yes | The most special one, and it looks finished. Its race is a separate copy: three times the same car in three colours, no countdown to get ready for, another result card. |
| **CITY LAP** `sb=street` | no race at all | no | no | no | The best looking road in the game (3.8 km, rain, signs). There are cars, no race. Over budget at the start at night: 170 draws, 300k triangles. |
| **RACE TRACK** `sb=roads` | no race at all | no | no | no | The same plan as the FUN TRACK, smaller, with nothing on it. At night black beyond the kerb. |
| **CUBE TRACK** `sb=cubetrack` | no race | no | no | no | The first try at CUBE RACE. |
| **BIKE TRACK** `sb=bike` | no race | no | no | no | A test lot for the old motorcycle. The new motorcycles ride the FUN TRACK. |

![fun](../images/feedback/racing_fun.jpg) ![peak](../images/feedback/racing_peak.jpg) ![city](../images/feedback/racing_city.jpg) ![race track](../images/feedback/racing_racetrack.jpg) ![cube race](../images/feedback/racing_cuberace.jpg) ![cube track](../images/feedback/racing_cubetrack.jpg) ![bike](../images/feedback/racing_bike.jpg)

### Wrong everywhere
1. **You are on foot.** No track puts you in your car on the grid.
2. **No prize.** The crate show is built and no mode calls it. What comes out of it is not put on anything.
3. **After the card: only RACE AGAIN.** No next track, no garage, no podium.
4. **No difficulty** to choose, and the rubber band decides the race.
5. **Rivals are cars with nobody in them.**
6. **The screen is full of things a race does not need**: six ability buttons along the bottom, the TV look button, HOVER, EXIT, the SANDBOX title, health and ammo.
7. **Seven doors to racing** under two headings of the PLAY menu, three of them empty.

## 2. THE LAUNCH LINE-UP
| | track | its character | what it lacks |
|---|---|---|---|
| 1 | FUN TRACK | the toy box: jumps, loop, stompers, lake | done: dry road, boards, trees, bowling pins |
| 2 | THE PEAK | climb, one huge launch, a mad way down | done: painted by height, boards, banners, snowmen, a road that tells the height, lamps |
| 3 | CITY LAP | our city at night in the rain, flat and fast | done: race, big jump, short cut. Left: the corner at 3,790 m is over budget |
| 4 | CUBE RACE | gravity: six sides of a cube | done: shared race, rubber ducks. Left: the start line is over budget |
| 5 | TRINITY | Colin's own drawing | not built; only once the four are finished |

Waiting: RACE TRACK (a double), CUBE TRACK (replaced by CUBE RACE), BIKE TRACK (a test lot). Their pages stay; they leave the PLAY menu.

## 3. HOW A RACE WORKS NOW (`src/15j_racemode.js`, `?race=1&lvl=easy|medium|hard` on a track's page; short: `?sb=race`, `?sb=racepeak`)
PLAY > RACE > track + rivals > START. A film along the grid (tap = skip), 3 2 1, the race, the finish film, the podium, the card: chips, OPEN YOUR CRATE, AGAIN, NEXT TRACK, GARAGE.
Without `race=1` the pages are what they were. The race's heart (grid, count, laps, places, rivals) stays 12zzz_funrace; this part only says who drives, how fast, and how it starts and ends.

![upright](../images/feedback/racing_loop_upright.jpg)
![sideways](../images/feedback/racing_loop_sideways.jpg)

- **She starts seated** in the ride she picked. On foot or BIG LUG picked: her own car.
- **Rivals** (`RCT.riv`, `RCR`): five heroes in their own cars, never hers, a driver in each (one draw for all). Shuffled every race: who is fast changes. A blown car throws its driver.
- **THE LEVELS** (`RCPACE` in 15j, one table for all four tracks; `RCL` holds the band and the pay). One yardstick: the autopilot at 34 m/s, the common top speed, no boost, no short cut. EASY is preselected (online stays MEDIUM). `band` = how much the field waits for her, 3.5 to 7 %. Measured Dec 24.

  The places are in "POWER-UPS IN A RACE" below (raced with rivals using theirs). A changed car table or track means: measure again.
- **A mistake costs seconds**: she comes back where she went off, 2 s. At the one big gap she tries again from the run-up; the third time she is over.
- **Prizes**: 40 / 28 / 20 / 14 / 10 / 8 chips, x 1.5 on MEDIUM, x 2 on HARD. A crate for the first three; the winner's is UNCOMMON at least. The odds are on the crate's own page.
- **The PLAY menu**: one RACE card first. FUN TRACK, THE PEAK, CUBE RACE, RACE TRACK and BIKE TRACK have no card of their own any more (CUBE RACE is in RACE); all pages still open from the sandbox list.
- Tests: `node tools/live/page.mjs "$PWD" 9811 race`, then `bash tools/race/lap.sh 34 medium` (a whole race by the autopilot, ~60 s) and `bash tools/race/look.sh`.

### CUBE RACE under the same rules (`src/15p_racecube.js`, `?sb=cuberace&race=1&lvl=...`)
- Same film, 3 2 1 (you sit in your car, it cannot leave before GO), places, podium, card, chips, crate and shop. The lap, the falls and the rivals' driving are still `12zzzz_cbrrace`'s; without `race=1` the page is what it was.
- Five heroes in their own cars instead of three buggies (never the one you drive). A car is one mesh: all parts within 5 m, the light list further off, a 1,500-triangle copy (`models/vehicles/far_rides`, `far_heroes`; made by `tools/rides/bake.mjs`) beyond 12 m when two others are nearer, else beyond 30 m. Shadows are the copy's. `RCC.near / crowd / copy`.
- The clock starts at GO for everybody. Medium and hard give the winner a new rival each race (`rccDeal`).
- Check: `tools/race/cubelap.sh [m/s] [level]` drives a whole race in about 30 s and says times, falls, hits and the cost every 160 m. Dec 24: easy won by 8 s at 34 m/s, medium 6th by 3 s, hard 6th by 5 s at 38 m/s; mean 72 draws / 134k triangles, only the start line is over budget (up to 259k).

### CITY LAP under the same rules (`src/15q_racecity.js`, `?sb=street&race=1&lvl=...`)
- One lap of the city's own road (3.8 km). The line is on the long straight at 2,600 m: there the view costs half of what it does where she normally starts. `cityRace(true)` (15n) keeps the robots off.
- What both this and CUBE RACE share is in 15p (cars, drivers, grid, count, finish, podium); a track gives it `RCC.k` (its line, its rivals, a spot on its road, back to the start). A new track = one such table.
- Off the road by 9 m or more for 1.6 s, 5 m under it, or stuck with the gas down for 3 s: back where she left the road, rolling.
- Dec 24, one lap by the autopilot (`tools/race/cubelap.sh` works here too): easy won by 9 s at 34 m/s, medium 6th by 6 s at 32, hard 6th by 12 s at 38. Night upright: mean 109 to 113 draws, 167 to 178k; 5 or 6 of 38 places over budget, worst 171 / 288k at the corner after the first kilometre (3790 m). Sideways by day: 134 / 200k, 11 of 38 over, worst 185 / 305k.
- A new race starts with a whole car: what broke off flies back on (`rcmMend`, all tracks).
- **THE BIG JUMP** (`src/15r_cityjump.js`, race page only). At 3,240 m the freeway swings into a long U over downtown. In the race a launch pad (12zzx_launch) lies across the bend: everybody flies 140 m over the rooftops, 40 m up, past the tower, and lands on the freeway again. Any speed will do; she cannot steer far enough to hit the tower. The rivals fly the same arc, two of them with a roll. The lap is about 11 s shorter. In the air, upright, with the rivals: at night 106 to 121 draws, 178 to 212k; in the DREAM light 107 to 136, 128 to 188k.
  Dec 24, whole races by the autopilot: easy won by 8 s, medium 6th by 3.4 s, hard 6th by 10 s; no falls, no errors.
- **THE CAT'S SHORT CUT** (`src/15r_citycut.js`, race page only) = the choice and the laugh. At 370 m the road goes round the giant cat in a tight kink; the gap beside it is stacked with 37 cardboard boxes, and plush cats fly out of them. Through it is about 80 m less, each box costs 7 % of her speed. A car, a shot or a grenade bursts them; they stand again once she is far away. Rivals that take it: easy none, medium one, hard two, drawn new each race; each gains about 3 s by it.
- **What the houses hide is not drawn** (`src/15r_citysee.js`, list `models/environment/citysee.json`, baked by `tools/race/citysee.sh` in about 12 minutes; bake again after a big piece of the city moved or went away, a new piece is simply always drawn). On two dear stretches the puddles' mirror rests and only the shop beside her has its small parts. Upright, her car alone, at night: 3790 m went from 167 draws / 291k to 138 / 237k (by day 162 / 282k to 132 / 224k), 3890 m from 235k to 204k, the way up to the freeway from 249k to 216k. Check of the picture itself: `tools/race/citydiff.js`. (`cubelap.sh` does not see the saving: its camera stands still between two pictures.)

### THE PEAK is painted (`src/12zzz_peakart.js`; perf VEHICLES/ROADS, PEAK: PAINTED / GREY, next load)
- What grows and what colour the ground is follows how high it is: green with red woods, then heather and rust, then snow; steep faces are banded violet rock at any height. 444 trees, 181 of them in a row 8 to 20 m from the road, where the driver sees them.
- Beside the road: 67 arrow boards on the outside of the bends (they shine at night), banners over the road at 60 m, 120 m and at the top, striped poles and snowbanks above the snow line. The road is nearly dry (1 % puddles): by day they were flat purple sheets.
- The big moment = the summit launch, the choice = the shortcuts, both as before. The laugh = 25 snowmen in crash helmets standing on the snow road: a car, a shot or a grenade bursts them, they cost no speed, back after half a minute. Tables: `pkaMen`.
- Dec 24, autopilot: easy won by 2.4 s (30 m/s), medium 3rd, 1 s behind the winner (32 m/s). Her car alone, upright, about 25 looks by day and night: at most 157 draws / 215k triangles. With the five rivals close by it was not measured.

### THE PEAK's road tells the height (`src/12zzz_peakroad.js`, goes with PEAK: PAINTED)
- Painted in the road's own shader, no draw: earth and red leaves at the foot, repairs and rubber in the bends in the middle, snow with two cleared wheel tracks on top, three big arrows every 90 m. Another track can paint its tarmac the same way: `RD.paintX` (colour), `RD.paintV` (vertex) in `12z_roads`.
- 18 m wide where nothing happens, 26 m in bends, at the start, by the jumps and the shortcuts' mouths.
- Night: 81 lamps, one every 60 m, their light painted on the road; the moon on snow and rock. Snowmen have a blue shaded side.
- Dec 24, her car alone: upright at most 112 draws / 172k; sideways at most 129 / 235k (at 3,300 m, the ridge, by night; over budget). Races: easy 1st by 4 s, medium 3rd, hard 4th; no rescues.

### THE FUN TRACK is tidied (`src/12zzz_funart.js`; perf VEHICLES/ROADS, FUN TRACK: TIDIED / AS IT WAS, next load)
- The road is nearly dry (by day the puddles were flat purple sheets), 162 arrow boards round the bends (lit at night), a row of red trees close to the road.
- The laugh = ten bowling pins, 3.5 m tall, on the long straight (sample 1160). A car, a shot or a blast knocks them over and they take each other down. In the middle, or 1 m beside it = all ten = STRIKE and her boost is full; 2.5 m beside it six, 4 m seven. They stand again when she has gone. Not on the battle, derby and skate pages.
- Dec 24, autopilot: easy (30 m/s) won by 25 s, with and without this; medium (32 m/s) by 2 s. Her car alone, upright: by day at most 102 draws / 164k, at night 119 / 190k.

### CUBE RACE has its laugh (`src/15p_cubeducks.js`)
- Six coloured worlds, lit arrow boards, the edges (big moment) and the boost-only short cut (choice) were there. New: 14 rubber ducks in sunglasses on the harbour side at 958 m, 70 m before an edge; the middle one is bigger than the car. They squeak, bounce on ahead and go over the edge with everybody. A small one costs 1 % of her speed, the big one 7 %.
- Dec 24, whole races by the autopilot: easy won by 8 s, medium 6th by 3 s, hard 6th by 10 s, no falls; upright mean 70 to 74 draws, 133 to 154k, over budget only at the start line (246k).

- The pillar of light beside the road was a tube in the hub's night sky (`night sky rings`, 00_core) that travels with the player; races leave it out (15j).

### POWER-UPS IN A RACE (`src/15u_raceitems.js`, numbers `RCIL`)
Rivals take the same pick-ups as the player (taken = gone for everybody) and use three of the four: OVERDRIVE to catch up, one WASP at whoever is ahead (player, other people, each other), one BURR for whoever is behind. RIPPER is the player's only.
| | thinks before using | aims at a person | leaves that person alone after |
|---|---|---|---|
| EASY | 5 to 9 s | 35 % | 14 s |
| MEDIUM | 3 to 6 s | 60 % | 9 s |
| HARD | 1.5 to 4 s | 80 % | 6 s |

- **Fair**: a wasp takes 1.8 to 3 s; a plate counts the metres down and a beep gets faster. A drift, a jump, overdrive or a burr dropped behind shakes it off. Burrs beep from 70 m. A hit takes 58 % of the speed, never the steering, no camera shake.
- **The player's own** wasps, ripper and burrs find rivals and people on all four tracks; a hit spins a rival (5 s safe after).
- **Online**: whoever runs the race decides for the rivals (`iu`); every phone decides whether its own player is hit. Others' cars are drawn where they are NOW (`NRP`), not a third of a second ago.
- THE PEAK had no pick-ups: seven rows and four chip trails (end of `12zzz_peakroad.js`).
- Off switch: perf VEHICLES, RIVALS USE POWER-UPS. ![items](../images/feedback/racing_items.jpg)

Measured with two browsers, 150 ms and 3 % loss: rivals within 1 to 2 m of each other on both phones; other people 1 to 3 m from their true place (10 to 12 m before); same order, times and table at the end (CITY LAP, THE PEAK).

| autopilot 34 m/s, no items used by it | EASY | MEDIUM | HARD |
|---|---|---|---|
| FUN TRACK | 1st by 3.8 s | 4th, 3rd | 3rd |
| THE PEAK | 1st by 4.4 s | 3rd, 3rd | 5th |
| CUBE RACE | 1st by 4.4 and 5.1 s | 3rd | 5th |
| CITY LAP | 1st by 4.1 s | 3rd, 3rd | 6th, 0.8 s behind 5th |

On city and cube the rivals steer for the next power-up within 45 m. The cube's hang 7 m up over the edges for the player's jump; rivals jump lower and count from below (`RCI.hi`).

### MOVING PIECES (`src/15u_racemoves.js`, the shared kit of docs/MOVING_MAPS.md)
**FUN TRACK: THE SWITCH**, 3,521 m, between the second and the third stomper. Two plates side by side, one always up as a 2.5 m ramp with a power-up over its end and chips coming down after it, the other flat. They swap every 8 s, 3 s of flashing arrows and lamps before. The arrow beside the road is green on the side that is up. First and last car meet it differently, and each race starts at another moment of it (one lap, so "from lap to lap" is "from race to race").
Where they are = the race's clock and number, nothing is sent. Driven at 34 and 46 m/s: 0.75 s in the air, lands 60 m before the next stomper; the power-up is caught at 34 m/s, missed at 46. A plate that swaps under a car at 30 m/s does nothing bad. Three phones on a bad line: at most 2 % of the way (4 cm) apart. Cost: 5 draws, 6k triangles. Off: `jax.racemoves` = OFF. ![switch](../images/feedback/racing_switch.jpg)
**CITY LAP: THE BARRIERS**, 2,108 m, the last long straight, about 3,290 m into the race. A striped wall, 2.1 m, stands across one half of the street; every 7 s they swap sides, 3 s of flashing arrows and horn before. The green arrow = the open half. Rivals (`cbaAim`) look 95 m ahead to the moment they will be there: 78 passes watched, none through a wall. Into it at 34 m/s: thrown back 5 m, standing, about 4 s lost. Down the very middle a car slips between the two. A car the wall lifts rolls off forward. Three phones on a bad line: walls at most 6 % of their way apart, one table. The spot: at most 125 draws / 205k. ![barriers](../images/feedback/racing_barriers.jpg)
**THE PEAK: THE CHUTE'S GATE**, 4,113 m. The short cut that wins 6 s is shut by the same wall 8 s out of 16; two arrows at its mouth tell it from 130 m before. Into it at 34 m/s: standing, gas held = the car is over it after about 3 s. THE RIDGE (3 s) stays open. Rivals do not use short cuts here. ![chute](../images/feedback/racing_chute.jpg)
**CUBE RACE: THE THREE DOORS**, 3,636 m, the last side before the finish. Three doors fill the road, one is open: left, middle, right, middle, a new one every 6 s. The new one is open a whole second before the old one shuts. An arrow hangs over each. The kit stands in the cube's flat world like anywhere (`cbrSpot`); a race is always lap 0 there. Rivals (`cbdAim`): 58 readings, none in a shut door. Four phones on a bad line, a whole race: doors at most 4 % apart, one table. Also raced with it: THE PEAK's gate with two phones. ![doors](../images/feedback/racing_doors.jpg)
All are off with `jax.racemoves` = OFF. `rmvSigns`, `rmvFace` = the arrows and the striped face any new one can use.
(For tests: never `vehPlace` a car she sits in without `T.ride = false` first, she climbs out.)

### Night and light, all hill tracks
- The moon lies on FUN TRACK's tarmac and grass too (end of `12zzz_funart.js`); the road was nearly black between its lines. ![night](../images/feedback/racing_night.jpg)

### Still open
- Nobody has driven these races on a phone yet: only an autopilot, without a screen. Touch, gamepad, the other rides and the truck on the city, cube and peak: not tried.
- Rivals do not use power-ups. They can be shot on all tracks now (city and cube: `src/15p_rivalhit.js`: a bullet takes 3.5 % of their speed, about 1.5 s of steady fire or one blast close by spins them round and they drop to walking pace; 4 s safe after that; never in the air).
- Balance is set for an autopilot (THE LEVELS above). A person has to say whether it feels right.
- Over budget (160 draws / 220k, LOW, upright): the city's shop street, 3,730 to 3,800 m (237k alone; five rivals placed close ahead: 253k at night, 276k in the evening; a whole medium race at night peaked at 230k, driven with the change named next still in). Tried and taken out: full detail for only one rival there, no gain, the cube's start line (246k), the intro films.
- Online each phone has its own snowmen, pins, boxes and ducks.
- Colours: evening and dream looked at on FUN TRACK and THE PEAK; the city in all four ([evening](../images/feedback/racing_city_evening.jpg)); the cube has its own six lights.

### CITY LAP: THE DRAWBRIDGE (15u_drawbridge, Dec 24, night)
- **Where**: 3,130 m, 530 m after the start, freeway, dead straight from 3,075 to 3,242 m, open sky, 12 m of air below. Not over the U at 3,240 m (a tower stands in the straight line there, the big jump stays) and not before the finish (the tram rail hangs 5 to 9 m over that road: a jump would hit it).
- **What**: the left 8 m of the deck are two rusty leaves of 13 m. Down = road, half up = ramp, up = jump (3 to 4 m high, lands about 45 m on). Every 5 s one step (half, up, half, down, down), horn (heard round the bend) and turning lamps 3 s before. The right lane is always open: two striped blocks make it about 2 s slower, a rail keeps everybody out of the gap.
- **How**: a new kind of part in the kit (`MVK.drawbridge`), so cars, shots and throws meet the real leaves. The hole: `rdRoadAt` says no road there while the ground or a shot asks (`CDBR.q`); in the picture the road's triangles are cut (`cdbrCut`, 168 of them, a small mesh for the edges).
- **Rivals** look ahead to the moment they get there: down = over it; up = the brave and fast ones fly, the others take the lane. Same answer on every phone.
- Driven at 7 to 40 m/s in every position: nobody stuck, nobody fell. Put into the gap by hand: back on the road after half a second. Draws and triangles there no higher than without it.
- **Its look** (second pass, the way it drives untouched): a 21 m tower on the left with a signal of three big lights (green = a road, yellow = a ramp, pink = a jump; while it warns, the NEXT one blinks), a short post on the right, a crooked sign PLEASE DON'T, a concrete weight that drops 9 m when the leaves go up, a chain, three painted arrows, teeth where the leaves meet. Sign, tower and arrows are merged into parts that were there; the weight, the chain and the one lit signal are a draw each. Phone upright, LOW: at most 134 draws / 171k triangles; the whole bridge costs at most 18 draws / 10k.
- **It can't be seen from the start**: the road runs across to it until some 120 m before the bridge (a tower twice as tall wouldn't change that). The horn is what tells her earlier.
- Two power-ups lay inside the leaf and a block: one now lies between the blocks of the slow lane, one where a jump lands (`CDBR.items`).
- Levels with it (test driver): EASY 1; MEDIUM 4, 2, 6 (the 6 after a bad hit); HARD 6, 5.
- Testing by clock: 1 s = down, 8 = half, 12.5 = up, 17.5 = half, 22 to 30 = down.
- Pictures: `images/feedback/racing_drawbridge.jpg` (80 m and take-off, before / after). Off with the other pieces (`jax.racemoves`).

### HER CAR BLOWS UP IN A RACE (15u_raceback)
It used to end the race: she stood beside the road on foot for good, on FUN TRACK, THE PEAK and CITY LAP, alone and online (on the cube her car can't break). Now a whole car stands on the road 1.6 s later, she is in it and rolling, and for 2.5 s it can't blow up again. Online on CITY LAP with three people: a guest blown up, the host blown up, a guest blown up while its line went: all three finished, one table.

### NOT BUILT: a page reloaded in the middle of a race gets its seat back
Not cheap. THE LINE BREAKS works because the page is still there: car, metres, lap, clock, rivals. After a reload all of that is gone, and it needs a "start in the middle" on each of the three engines (hills, cube, city), and the race has moved on by the loading time. What it would take: `sessionStorage` with the old id + race number (`was` in the first `hi`, as 15u_raceline does), the seat from `RLN.left`, and per engine a way to put her at a given metre and lap of a running race.

### THE LINE BREAKS IN THE MIDDLE OF A RACE (15u_raceline, Dec 24, evening)
- Before: two seconds without a line threw a phone into the waiting room, in an open race even into a room of its own. Now she drives on, her phone runs the rivals meanwhile (the other people are not there, a small sign says NO LINE), and she comes back under her old name with seat, place and time.
- How: the server gives a new number at every dial; her hello says who she was (`was`) and every phone goes on calling her that (`RLN.as`). Whoever runs the race remembers who fell out of it (`RLN.left`) and puts them back. The server is unchanged. A phone on an older build does not know `was` and sees her as somebody new.
- A bundle (15i `pk2`) hands its pieces in to `netMsg` a second time under the old name: they are let through (`RLN.nm`). Before that everything bundled from somebody who had come back was lost (measured 0 of 60, now 60 of 60).
- Silent line: nothing heard for 5 s while others are there = hang up and dial again.
- Tried at 150 ms / 3 % with browsers: CUBE RACE, three: a guest drops, then the host, one table of all three at the end. FUN TRACK, two: 10 s away; a line that goes silent; both out at once; out just before the line (podium of her own, both in the next race together).
- Known: finished while away and the race ended before she was back = the two tables differ, she is missing in theirs. **A page that is loaded anew** in the middle of a race is still a new person: friends' room = a place at the side and in the next race, open race = one of her own.
- Off: perf menu, or `jax.raceline` = OFF.

### THE PEAK's chute: the gate and the rivals (Dec 24, evening)
- **Shut is shut** (`hold` in 15u_racemoves): with the gas held a car used to climb the 2.4 m wall. Who comes from before it stays before it; jumping over from above still counts, and who is behind it is never held.
- **Rivals take the chute**: 1 of the five would like to on EASY, 2 on MEDIUM, 3 on HARD (`PKG.odds`, drawn anew each race); they turn in only when the gate will be open as they get there. On the race's rail, `C.rc.cut` = 1; it wins them about 4 s. Online the flag travels with the rival (5th number in `bt`), so a new host keeps them in the chute.
- Places of the test driver after it: easy 1, 1; medium 3, 3; hard 4, 2, 4. The same evening, HARD on CUBE RACE 5, 5, 5 and on FUN TRACK 6, 5, 4.

### Handover: what is new since build 3350, and how it was checked
- Power-ups for rivals and between people: `15u_raceitems` (above). Moving pieces: `15u_racemoves` (above). A new race starts with an empty hand and all pick-ups back (`rciFresh`).
- **The host leaves in the middle of a race** (his page closed, three phones, cube and FUN TRACK): another one takes over, rivals drive on without a jump, both others finish with one table. **AGAIN** takes everybody into the next race together, on the cube a rival gets the free seat; on FUN TRACK it stays free when the only rival left looks like somebody's own car (`nrcSlots`).
- Traps of the online rig: a rig draws 4 pictures a second, so places look 30 m wrong; switch the drawing off (`renderer.render` skipped) before measuring places. Compare places at the same shared time (`nrcNow()`), not at the same moment of asking. A message field called `to` sends it to that player alone.
- Cars of other people on the cube are another build (`o.c`, not `o.V`): anything that asks "is he there" must take both.
- Still open: a real phone and real network, four people on city / FUN / PEAK, motorbikes as rivals, sounds by ear, questions to Colin (how hard, do prizes stay locked until won).

### ONLINE RACING: handover (Dec 24, build 3350; the long version is `docs/ONLINE_BATTLE.md`)
Parts: `15l_netrace` (NRC: seats, clock, start, results), `15o_raceonline` (RCO: waiting card, links), `15t_racetwo` (RC2: cube + city online, the host's rivals), `15s_racefriends` (FRIENDS), `15j_netcars` (NCR: other people's cars), `15o_rgonline` (RGO: the ring in the garage). Room code's first letter = track: F fun, P peak, Q cube, L city.

**Where "only the nearest car is fine" lives. There are TWO rules, and each picks its own nearest:**
- Both are chosen in `nrcFrame` (`src/15l_netrace.js`), from the camera, with 3 m between two cars before it changes.
- `FRY.one`: cars from the breakable-car list `FRY.L`. Used in `src/12zzv_carbreak.js` ("an online race: only the nearest one is fine"): it switches ink, mirrors and antenna only. `FRY.low` (waiting card) = none fine.
- `NCR.fine` (new in 3350): cars with their own model `o.c`. Used in `src/15j_netcars.js`, the line with `c.far(f)`: near = fine within 14 m, all others far.
- Rivals: `rccDrivers` (`src/15p_racecube.js`) with `RCC.low` = metres from which the light copy is drawn (set in `15t`: 7 waiting, 9 with three or more people, 0 = the usual rule).

**Open, in this order:**
1. City with three: "NETCAR cyan" 24.6k AND "NETCAR kuro" 17.0k triangles in one measurement. Likely, from reading the code only: two rules mean two "nearest" cars, and `FRY.one` leaves the body itself whole. Not proven.
2. Done Dec 24 (builds 3361 to 3387): all four tracks raced online to the end with 2 to 4 browsers at 150 ms, 3 % loss.
3. Cube with four: 259k to 305k, measured BEFORE the 9 m rule; measure again. Its houses and trees alone are about 100k in that view.
4. City waiting card: 249k to 283k. The city's hiding (`15r_citysee`) does not run there; letting it run on state 'lobby' alone did nothing (`RCY.u` is still null then, and it still did nothing once I set that by hand).
5. The merged build 3350 itself had only `check.sh`; the tests ran on 3333 plus these changes. The fair-rivals table (23dcb061) was not looked at online (level, grid places).
6. Never tried: the real server, real phones, a whole lap driven online on cube or city, two cars over a cube edge, a fall with somebody watching, four people in the garage's ring, the garage online sideways, shoving and damage under the new car balance.
7. Idea: on an upright phone the waiting card hides the garage's ring; tilting the camera on the plate (`RGM.pan` towards 2.7 in `rgCamera`) showed the cars above the card.
8. The end card's buttons are changed by `src/17a_onemenu.js` (menu worker): rename AGAIN / LEAVE or `.rcbt` only together with it.

**The rig for 3 to 4 people** (one machine, LOCAL relay with our real server classes, never the real service):
```
mkdir -p /some/new/dir
HEROES=cyanbase,kuro,cyanbase,kuro ROOM=- node tools/netplay.mjs /some/new/dir 4 'sb=cuberace&race=1&match=QQWE&mode=race' &
# city: 'sb=street&race=1&match=LQWE&mode=race'
```
Drop the script below as `a.js` into the folder: the answer comes as `a.txt`, pictures beside it; a script `return 'quit'` ends the rig. One rig per folder. Loading takes 5 to 8 minutes with three or four on this machine: if "nobody is host" or `RCM.st` is 'wait', it is still loading; drop the script again.
```js
const N=P.length, I=[...Array(N).keys()], L=[], q=()=>all('JSON.stringify([RCM.st,NRC.S&&[NRC.S.st,NRC.S.racers.length],renderer.info.render.triangles,rc2Mine()|0,RC2.snap,+RC2.fix.toFixed(1),[RC2.err,RCC.err,NRC.err,RCO.err,NCR.err]])');
await ctl('delay=75&jit=15&loss=.03'); // 75 ms each way = 150 ms, 3 % lost
await Promise.all(I.map(i=>until(i,`RCM.st==='lobby'&&NRC.S`,118000))); await until(0,`nrcAll().length===${N}`,60000); await wait(5000); L.push(['lobby',...await q()]); await shot(0,'lobby');
const h=(await all('nrcIsHost()')).indexOf(true); await ev(h,'(RCO.start=1,0)'); await Promise.all(I.map(i=>until(i,`RCM.st==='race'&&NRC.went`,90000)));
await all('(RCC.k.auto(20),0)'); await wait(5000); L.push(['run',...await q()]); await shot(0,'run'); // autopilot: the cars MUST cross the start line first
await Promise.all(I.map(i=>until(i,`rc2Mine()>12`,70000)));
for(const i of I){ await ev(i,'(RCY.on?RCY.l+=RCY.len:CBR.lapN+=1,0)'); await wait(2500); } // the lap as a present, else it takes minutes
L.push(await Promise.all(I.map(i=>until(i,`RCM.st==='podium'`,70000)))); await wait(2500); L.push(await all('JSON.stringify(FRC.end&&FRC.end.L.map(q=>[q.n,q.t]))')); await shot(0,'pod'); return L;
```
Good = the same table on all, `RC2.snap` 0 (no rival jumped), all errors 0. (`rc2Mine`, `RC2` and the lap line are for cube and city; FUN TRACK and THE PEAK use `NRC` / `FRC` only.) Message rates: `await stat(5)`.

### Handover: the parts
15j race mode and the hill tracks | 15u_raceitems | 15u_racemoves | 15u_raceline | 15u_raceback | 15u_drawbridge | 15p_racecube shared race for city + cube | 15q city | 15r_cityjump, 15r_citycut, 15r_citysee | 15p_cubeducks | 15p_rivalhit | 12zzz_peakart, 12zzz_peakroad, 12zzz_funart | 15n_prizes. Tests: `tools/race/lap.sh` (hills), `cubelap.sh` (city, cube), `look.sh` (driver's eye), `citydiff.js`, `citysee.sh`. **Trap:** the light is `setTime('NIGHT')`, in capitals; `night` is no light at all and shows DREAM.

## 4. PRIZES (`src/15n_prizes.js`)
![won, bought, worn](../images/feedback/racing_prizes.jpg)

- **The crate of a race holds only what can be used now** (`rpzFits`): paint and stickers for the ride she picked, car parts if that ride has places for them (today CYAN's and KURO's cars), clothes for the hero who wears them. The ODDS page counts that same list (`DROP.pool`).
- **PUT IT ON** comes after the crate: the camera goes up to her car on the podium and it changes there. It is saved where the paint shop, the dressing room and the gun rack keep their things, so the next race, the garage and the showroom all have it.
- 15 real car parts are prizes now (flag, bull bar, saw blades, big bite ...): `CARPARTS` of 12zzzd, built by `bolt()` in `src/lazy/dropprize.js`.
- **THE PRIZE SHOP**: on the result card and in PLAY > DRIVE. Eight things she has not got, new after every race. 25 / 60 / 140 / 320 chips by rank. MY THINGS puts on what she has. No clock, no real money; chips only come from playing.
- A rival's car keeps its own art even when she has painted that model (`fryArt`).
- One race pays 8 to 80 chips: a common thing after one good race, a legendary one after 4 wins on HARD.

Open: parts for the other cars; the paint shop and dressing room still offer everything for free, so a prize is a gift, not a key (Colin's call); a sticker always takes the next free place.
