# BIG ONES: things to throw that make a difference

Colin: "I love the little things ... I kind of like the idea of bigger and smaller ones ... you're just fighting tiny little things. I guess it's the damage that matters, but you don't actually feel like they're doing a whole lot. You want to throw things that make a difference and put up towers that make a difference."

## What everything did before (build 3278, 24 Dec)

Nine matches the game played by itself: six on the battleground (`?sb=battle`; in three of them the rivals bought every toy of the table at random, so that each one got its turn) and three in the two-sided match (`?sb=roads&two=1&mom=1`). 58 minutes of match. Matches last 5:46 to 7:21. Measured with `tools/battle/whodoes.js`: only damage that landed counts.
A Mother has 420 health, a little walker about 6. **Works** = seconds of its life in which it landed anything at all.

| thing | chips | bought | stands (s) | damage / s | in its whole life | works (s) | hits at (m) |
|---|---|---|---|---|---|---|---|
| hive | 9 | 44 | 262 | 0.23 | 60 | 21 | 3.8 |
| wasp tower | 9 | 42 | 230 | 0.25 | 57 | 16 | 4.2 |
| gunner | 7 | 1 | 89 | 0.48 | 43 | 4 | 4.4 |
| heavy turret | 10 | 38 | 204 | 0.17 | 36 | 4 | 14 |
| walker garage | 12 | 33 | 198 | 0.17 | 33 | 10 | 3.1 |
| egg cluster | 10 | 3 | 135 | 0.21 | 29 | 10 | 0.5 |
| little walker | 4 | 533 | 68 | 0.36 | 25 | 10 | 4.1 |
| mine dog | 5 | 5 | 43 | 0.42 | 18 | 1 | 0 |
| **folding wall, shield robot, power gate, builder, scout, beacon** | 3 to 8 | 23 | 90 to 250 | **0** | **0** | **0** | |

(One or a few bought: gunner, eggs, mine dog, builder, scout, beacon. Those rows are a hint, not a measurement. Walls, gates, carriers and builders are not meant to shoot; nothing here shows what they save.)

**He is right, and this is why:**
1. **A tower is worth ten robots in four minutes.** A quarter of a point a second. It works 16 seconds out of 230.
2. **Nothing that stands ever hurts a Mother.** Not one point in nine matches. The crowd of little walkers does it (about 11 points each), with a little help from gunners and mine dogs.
3. **Everything happens at 4 metres.** Only the heavy turret reaches 14 m, and it works 4 seconds of its life.
4. **Six toys of fourteen land nothing at all.** The heavy turret is also never shot at: the robots' aim list leaves out everything that defends.
5. Since build 3277 what stands in a yard on the battleground is three times bigger (about 3 m). That is the look of it; it does the same work.

## The three big ones (BUILD 1 to 3)

The small ones stay as they were. The yard things of the battleground (3 m) are the middle size. New are three big things, one of a kind for each side at a time; when one has gone its side waits 45 s for the next. All three are thrown as a small canister; where it comes to rest a crate falls out of the sky.

| | BIG GUN | BIG HIVE | BIG LUG |
|---|---|---|---|
| chips | 24 | 22 | 28 |
| health | 240 | 170, 230, 300 (three stages) | 340 |
| height | 5.2 m | 3.1, 4.3, 6 m | 4.7 m |
| does | one shell every 4.6 s, 40 m, throws and breaks everything within 3.5 m; what hides behind a wall gets a high shot over it (`BTU.lob`) | left alone it grows; from stage 2 on it lets out one BRUTE (1.7 m) every 36, then 25 s, two at most | walks (2.8 m/s) to the Mother it is after: gun arm 15 m, stamps 3.4 m round its boot, jumps over what it cannot break |
| weak spot | the drum behind (x3), any shot from behind x2 | the pump behind (x3), the open gate (x2.5) | the pack behind (x2), its head (x1.6), from its shoulders (x2) |
| breaks | shoulder plates, one leg buckles, slower; then leg by leg, then it bursts | plates fall off one by one, it shakes, the lid goes up like a cork | plates, claw arm, a leg (then it crawls), kneels, bursts |

A car into BIG LUG faster than 6 m/s: it is down on its knees for 3.4 s. Slow cars are pushed aside. She can land on its shoulders and ride.

**Files:** `src/12zzzzz_big0.js` (what they share: `BIGO`, `bigKind`, the blow `bigBlast`, the end, who buys them, the switches), `12zzzzz_bigtower.js` (`BTU`), `12zzzzz_bighive.js` (`BHU`, the brute `BRU`), `12zzzzz_biglug.js` (`BLU`). Switches: debug panel, DEPLOY, `BIG GUN / BIG HIVE / BIG LUG (BIG): ON / OFF`.
**A rival buys one** by saving: `BIGO.from` s into the match the first time, `BIGO.save` s after each one (mtgBrain in big0).
**Who hurts them:** her shots count once, a rival hero's 2.2 times, a small robot's bolts 2.5 times (`BIGO.foes`); heroes see them from 27 m, small robots turn off their way from 34 m. Without this nobody attacked them (2 of 18 ever fell).
**To look at one:** `node tools/battle/bigview.mjs` (model alone); in a match: paste `tools/battle/bigshow.js` with live.mjs, then `bzPlay('')`, `bzThrow(0, 'bigtower', 8, 10)`, `bzStep(5)`, `bzCam(__B.site, __B.yaw, .6, 12, 4, 2.4)`. `tools/battle/bighot.mjs` puts a changed file into the running game.

**LOW phone, three big ones + 12 walkers in view:** 104 draws, 185k triangles (without the three: 114 draws, 167k; drawn whole only nearer than about 10 m).
**Trap:** never freeze the game with `update(0)`: cars and walkers divide by the step, everything they touch turns NaN and the floor search never ends. bigshow.js uses 1e-4.

## BUILD 4, first round: 20 self-played matches (level medium, the settings of build 3331; replaced by build 5)

| | battleground, 4 sides | arena, 2 sides |
|---|---|---|
| matches | 13 | 7 |
| length, mean (shortest to longest) | 396 s (351 to 439) | 373 s (345 to 426) |
| over 7 minutes | 3 | 1 |
| big ones for each side | 2.2 | 1.6 |
| first one of a match (median) | 101 s | 136 s |
| shot down before the end | 42 of 113, after 120 s on average | 7 of 23, after 80 s |
| robots killed by them, a match | 55 | 18 |
| their share of the harm to the Mothers | 2 to 36 %, mean 20 % | 0 to 34 %, mean 14 % |
| the winner had bought the most of them | alone 0 times, equal 5 times, of 13 | alone 5 times, equal 2 times, of 7 |

No errors in any of them. The share is rough: it is counted before the match's own multipliers (ramp, open oven). In the arena the winner never had fewer than the other; in three of the five the extra one was bought in the last 25 s, when it no longer mattered. Seven matches are few: if the arena feels decided by them, raise the prices there first.
**To turn it:** prices `c` in each bigKind(); how often rivals buy `BIGO.from / save / purse`; how tough against rivals `BIGO.foes`; the gun `BTU.cool, BTU.d`; brute `BRU.d.mom`; BIG LUG `BLU.walk, hp, stomp`.
**Not checked:** a real phone and its frame time, two players over the network, the sounds by ear, a gate breaking under BIG LUG.

## What a big one is made of, for ONLINE

One decides, the others show it: only the phone whose big one it is (or the host, for a rival's) runs aim, growth, walk and harm. Every big one is an entry `B` in `HBL.list` with `B.K.big`.

| | field | how often |
|---|---|---|
| **all**: kind | `B.K.k`: bigtower, bighive, biglug; a brute is its own entry, `brute` | once |
| side, id | `B.own` (hers) or `B.sd` 1..3; `B.id` | once |
| place, facing | `B.site`, `B.yaw` | once (BIG LUG: below) |
| state | `B.st`: fly, settle, build, live, broke; how far unfolded `B.T` of `B.R.T` | when it changes |
| health | `B.hp`, `B.hpM` (the hive's top grows with it) | when hit, 5 a second at most |
| **BIG GUN** lost parts | `B.shed` (0 to 3; follows from the health, `bigHurt(B, dir)` lets go what is due) | follows |
| aim | `B.R.a`, `B.R.p` (turn, lift) | 5 a second, eased |
| a shot | the moment it draws back (`B.gu.st = 'wind'`, 1.05 s) and `B.gu.at`, `B.gu.lob`; the shell's way follows from those, the harm only from the owner | each shot |
| **BIG HIVE** growth | `B.gu.stage` 0, 1, 2 (then `B.gu.up` runs 0 to 1 in 1.6 s) | when it changes |
| gate | `B.gu.st` = 'open' when a brute comes out | when it changes |
| **BIG LUG** place | `B.W.pos`, `B.W.yaw` (the legs find their own steps) | 10 a second, eased |
| target | `B.at` (the point its gun follows), firing: `B.hd.on` | 5 a second |
| a stamp | with which foot, where | each stamp |
| down, lost parts | `B.down` s on its knees (a car); plates, arm `B.armOff`, leg `B.crawl` follow from the health (`bluBreaks(B)`) | when it changes / follow |
| **the end** | `bigBreak(B, dir)`: everything after it runs by itself; its last blast (`bigBlast`) hurts only on the owner's side | once |

One of a kind for a side, then 45 s of waiting (`bigCan2(side, kind)`, `BIGO.lost`): ask the host, not the phone that throws. **None of this is sent today** apart from what the hive ball sends by itself (`hvbNet`: thrown, broken).

## BUILD 5: a steady share, a moment in every match, bought by hand

18 self-played matches, level medium, no errors. The share is now counted for real (what left a Mother's health, without her overheating).

| | battleground, 12 matches | arena, 6 matches |
|---|---|---|
| their share of the harm to the Mothers | mean 24 %, 11 to 43; 7 of 12 between 15 and 30 | mean 24 %, 16 to 32; 5 of 6 |
| length | mean 423 s (370 to 464), 6 over 7 minutes | mean 403 s (374 to 434), 1 over |
| all three kinds stood | 12 of 12 | 6 of 6 |
| had their moment: hive / LUG / gun | 33 of 36 / 29 of 42 / 15 of 29 | 8 of 8 / 10 of 12 / 3 of 7 |
| the winner had bought the most, alone | 3 of 12 | 2 of 6 |

A moment = a shell that breaks two or more at once, a brute out of the gate, a boot on a Mother or an arm shot off (`bigMo`, counted in `BIGO.mo`; what stood: `BIGO.bu`).
**What holds it steady** (`BIGO.fair` = [low, high, up, down, hide]): under the low mark they hit a Mother up to 4 times as hard and shots do as little as half to BIG LUG, so that it gets there; over the high mark they hit her with a tenth. The outliers are matches in which very little harm was done at all.
**Who buys what:** first what nobody has shown yet in this match, BIG LUG before all. When a rival has the chips and its hero is out fighting for 8 s, its Mother throws the canister out herself. The next one after `BIGO.save` s, in the arena `BIGO.save2`.
**By hand, in the real page (battleground):** all three picked in her tray and thrown with a tap, one also with drag and aim; with a pad (D-pad, LB) all but the hive; paid once each; a second one refused with ONE BIG GUN AT A TIME. The pad's menu (`12zzl_quickbar`) showed only 6 of the 24 things and not the lit one: now it breaks into rows, and shows prices.
**Trap:** in the arena `MOM.L[s].yaw0` is undefined. A big one facing nowhere = NaN in its boxes = the page hangs. hvbSpawn now guards it for the big ones.
