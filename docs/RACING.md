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
| 1 | FUN TRACK | the toy box: jumps, loop, stompers, lake | a painted world by the road |
| 2 | THE PEAK | climb, one huge launch, a mad way down | everything but the road |
| 3 | CITY LAP | our city at night in the rain, flat and fast | a race; one big moment; a second route; the budget |
| 4 | CUBE RACE | gravity: six sides of a cube | the shared race |
| 5 | TRINITY | Colin's own drawing | not built; only once the four are finished |

Waiting: RACE TRACK (a double), CUBE TRACK (replaced by CUBE RACE), BIKE TRACK (a test lot). Their pages stay; they leave the PLAY menu.

## 3. HOW A RACE WORKS NOW (`src/15j_racemode.js`, `?race=1&lvl=easy|medium|hard` on a track's page; short: `?sb=race`, `?sb=racepeak`)
PLAY > RACE > track + rivals > START. A film along the grid (tap = skip), 3 2 1, the race, the finish film, the podium, the card: chips, OPEN YOUR CRATE, AGAIN, NEXT TRACK, GARAGE.
Without `race=1` the pages are what they were. The race's heart (grid, count, laps, places, rivals) stays 12zzz_funrace; this part only says who drives, how fast, and how it starts and ends.

![upright](../images/feedback/racing_loop_upright.jpg)
![sideways](../images/feedback/racing_loop_sideways.jpg)

- **She starts seated** in the ride she picked. On foot or BIG LUG picked: her own car.
- **Rivals** (`RCT.riv`, `RCR`): five heroes in their own cars, never hers, a driver in each (one draw for all). Shuffled every race: who is fast changes. A blown car throws its driver.
- **Levels** (`RCL`): `pace` = how fast the best one laps, `band` = how much the field waits for her (3 to 7 %, it was up to 25 %). Fun track, best rival: about 3:23 on HARD, 3:30 to 3:38 on MEDIUM. A lap at 34 m/s without any mistake or boost: 3:27.
- **A mistake costs seconds**: she comes back where she went off, 2 s. At the one big gap she tries again from the run-up; the third time she is over.
- **Prizes**: 40 / 28 / 20 / 14 / 10 / 8 chips, x 1.5 on MEDIUM, x 2 on HARD. A crate for the first three; the winner's is UNCOMMON at least. The odds are on the crate's own page.
- **The PLAY menu**: one RACE card first. FUN TRACK, THE PEAK, CUBE RACE, RACE TRACK and BIKE TRACK have no card of their own any more (CUBE RACE is in RACE); all pages still open from the sandbox list.
- Tests: `node tools/live/page.mjs "$PWD" 9811 race`, then `bash tools/race/lap.sh 34 medium` (a whole race by the autopilot, ~60 s) and `bash tools/race/look.sh`.

### Still open
CUBE RACE still has its own race and card. CITY LAP has no race. What the crate gives is kept but not yet put on. Rivals do not use power-ups. The race may be too easy or too hard for a person: only an autopilot has driven it.
