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
| 64 robots, sideways | 55 | 149k | 160 / 220k |
| down in the pit among 50 to 60 | 59 to 77 | 144 to 170k | 160 / 220k |

(Lowest and highest of a few single frames; it varies from frame to frame. Speed on a real phone is not measured.)

The robots are the real ones, but their movements are baked into a small picture once, and all robots of one kind and colour are one draw. So more robots cost triangles, hardly any draws. 64 is the match's own cap (32 a side), not the phone's.

## Files
| file | what |
|---|---|
| `src/12zzzzz_bpt0_sim.js` | the match: all rules and numbers, no picture. State in one object `S`, every action through `bptAct` (ready to go online), sides are a list (room for four) |
| `src/12zzzzz_bpt1_crowd.js` | the many robots |
| `src/12zzzzz_bpt2_place.js` | the pit, stands, what she stands on |
| `src/12zzzzz_bpt3_play.js` | touch, camera, HUD, sounds, her jump |
| `tools/pit/play.mjs` | the match plays itself: `node tools/pit/play.mjs 40 .7 .7` (10 s) |
| `tools/pit/view.mjs` | pictures of robots and place without the game (10 s) |
| `tools/pit/check.mjs` | the game on a phone screen: cost, touch, jump, end |

A trap: a mesh with its own instances needs `geometry.userData.dyn = 1`, or the phone's SHARED GEOMETRY makes both sides one mesh.

## Balance (self-played, both sides equally good)
| 40 matches | build 1 | wanted |
|---|---|---|
| wins, side 0 : side 1 | 20 : 20 | even |
| length: short / middle / long | 111 / 167 / 341 s | 180 to 300 s |
| robots at once: average / most | 30 / 64 | |
| matches where the lead changes | 4 of 40 | about half |

## Builds
1. Grey: the pit, throwing, fighting, generators, chips, upgrades, a rival, win and lose, bomb, jump in.

## Open
- Balance: who gets ahead stays ahead. Fusing. The pit's own changes. Then the look, the crowd, screens.
