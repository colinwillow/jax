# THE PIT (`?sb=pit`)

Stand at the rim, throw robot balls into a pit, watch them fight. First generator down loses. One thumb, 3 to 5 minutes. Pink = you, cyan = the rival.

## How it plays
- **Touch the pit**: the arc of the throw. **Let go**: the ball flies there. Slide off the pit = no throw. She walks along the rim by herself towards where you aim.
- **The row of cubes** = balls ready (5 at most, a new one every 2.3 s).
- **Three cards** = upgrades, one tap, paid with chips. Robots earn chips by hitting and scrapping; whoever is behind gets a bit more for a kill.
- **BOMB**: tap, then the next touch throws the bomb. **JUMP IN**: the game's own controls down in the pit; knocked out = back on the stand, 6 s without throwing. **BACK UP** = out again.

## What the phone pays (iPhone 13, LOW, measured headless in the game)
| | draws | triangles | limit |
|---|---|---|---|
| start, upright | 57 to 72 | 114 to 118k | 160 / 220k |
| **64 robots fighting, upright** | **61 to 78** | **147 to 170k** | 160 / 220k |
| late in a match, with fused robots and the big one | 65 to 88 | 115 to 158k | 160 / 220k |
| 64 robots, sideways | 55 | 149k | 160 / 220k |
| down in the pit among 50 to 60 | 59 to 77 | 144 to 170k | 160 / 220k |

(Lowest and highest of a few single frames; it varies from frame to frame. Speed on a real phone is not measured.)

The robots are the real ones, but their movements are baked into a small picture once, and all robots of one kind and colour are one draw. So more robots cost triangles, hardly any draws. 64 is the match's own cap (32 a side), not the phone's.

## Files
| file | what |
|---|---|
| `src/12zzzzz_bpt0_sim.js` | the match: all rules and numbers, no picture. State in one object `S`, every action through `bptAct` (ready to go online), sides are a list (room for four) |
| `src/12zzzzz_bpt1_crowd.js` | the many robots |
| `src/12zzzzz_bpt1b_flyer.js` | the flyer's body |
| `src/12zzzzz_bpt4_team.js` | robots that help each other: docs/TEAMWORK.md |
| `src/12zzzzz_bpt2_place.js` | the pit, stands, what she stands on |
| `src/12zzzzz_bpt3_play.js` | touch, camera, HUD, sounds, her jump |
| `tools/pit/play.mjs` | the match plays itself: `node tools/pit/play.mjs 40 .7 .7` (10 s) |
| `tools/pit/tune.mjs` | looks for better numbers |
| `tools/pit/view.mjs` | pictures of robots and place without the game (10 s) |
| `tools/pit/check.mjs` | the game on a phone screen: cost, touch, jump, the pit's changes, end |

A trap: a mesh with its own instances needs `geometry.userData.dyn = 1`, or the phone's SHARED GEOMETRY makes both sides one mesh.

## Balance (self-played: `play.mjs`, build 2)
| | build 1 | build 2 | wanted |
|---|---|---|---|
| wins, equal players | 20 : 20 | 32 : 28 | even |
| length: short / middle / long | 111 / 167 / 341 s | 203 / 274 / 331 s | 180 to 300 s |
| matches where the lead changes | 4 of 40 | 20 of 60 | about half |
| much better player (skill .9 against .5) | | wins 36 of 40 | most |
| a bit better (.75 against .55) | | wins 24 of 40 | more than half |
| robots at once: average / most | 30 / 64 | 37 / 64 | |

What keeps it open: whoever is behind gets balls faster and more chips for a kill, and more robots out of the gates; a generator strikes back at every tenth it loses (kills most small ones round it) and throws out six robots at two thirds and at one third. All numbers stand in `BPS` at the top of the sim. `node tools/pit/tune.mjs 60 20` looks for better ones by itself (about 80 s).

## Growing wild
- **Fusing**: three of a kind within 3.4 m fold up, roll together and stand up as one: the lower two are the legs, the third opens into shoulders, arms and head. One side fuses at most every 5.5 s and only with 6 robots or more. Three of those make the biggest, with two cannons on its back.

| | life | hits | height |
|---|---|---|---|
| small | 1 | 1 | about 1.3 m |
| three in one | 2.55 x | 2.5 x | about 3 m |
| the biggest | 6.2 x | 6.1 x | about 5 m |

- **The pit changes**

| when | what |
|---|---|
| 0:55 | the middle rises 1.1 m; whoever holds it earns 0.9 chips a second more |
| 1:40, then every minute | the gates open: two robots for each side, up to eight for whoever is behind |
| 2:10, then every 75 s | a big one comes down on a cable for 9 s, in the colour of whoever would get it; whoever has more robots round it when it lands has it |
| from 3:10 | the generators' guns die down, both crack by themselves: it always ends |

## Builds
1. Grey: the pit, throwing, fighting, generators, chips, upgrades, a rival, win and lose, bomb, jump in.
2. Fusing, the pit's three changes, the generator strikes back, balance.

## Open
- The look: light on the robots in the evening, the crowd, screens, the rival's own body, the stand's floor.
- The shared gunner and shield do not fold to a clean cube, so there is a small jump when three of them become one (dust covers most of it).
