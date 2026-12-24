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
2. **Nothing that stands ever hurts a Mother.** Not one point in nine matches. Only the crowd of little walkers does (13 points each).
3. **Everything happens at 4 metres.** Only the heavy turret reaches 14 m, and it works 4 seconds of its life.
4. **Six toys of fourteen land nothing at all.** The heavy turret is also never shot at: the robots' aim list leaves out everything that defends.
5. Since build 3277 what stands in a yard on the battleground is three times bigger (about 3 m). That is the look of it; it does the same work.
