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
| **64 robots fighting, upright** | **76 to 82** | **172 to 189k** | 160 / 220k |
| 64 robots, sideways | 76 to 82 | 193 to 207k | 160 / 220k |
| down in the pit among 64 | 69 to 74 | 159 to 179k | 160 / 220k |
| 2:13 into a match, four times of day, upright | 75 to 79 | 165 to 173k | 160 / 220k |

(Build 5, the first three rows. Lowest and highest of a few single frames; it varies from frame to frame. Speed on a real phone is not measured.)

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
| `src/12zzzzz_bpt4_look.js` | paint, crowd, screens, scrap, lamps (the floodlight itself is `bpcLamp` in the crowd's file) |
| `tools/pit/play.mjs` | the match plays itself: `node tools/pit/play.mjs 40 .7 .7` (10 s) |
| `tools/pit/tune.mjs` | looks for better numbers |
| `tools/pit/view.mjs` | pictures of robots and place without the game (10 s) |
| `tools/pit/check.mjs` | the game on a phone screen: cost, touch, jump, the pit's changes, end |

Two traps. A shader patch must call its inner ones `prev` and `pk`: the game's fixed patch order (`00_core.js`) reads those names, any other name throws the earlier patches away (all robots then stand folded in the middle). And a mesh with its own instances needs `geometry.userData.dyn = 1`, or the phone's SHARED GEOMETRY makes both sides one mesh.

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

## The look
- **Paint** on the floor: ours pink, theirs cyan, thin enough that the robots stand out on it; a chip as big as the raised middle; acid green line and words.
- **Floodlight** over the pit, on robots and place, stronger the darker the hour (`BPLU.uPitK`, set in `bpqTick`), on a floor of worn pale metal. Robots have an edge of light in their side's colour. Brightness of the floor from the stand (0 to 255): dream 58 to 64, night 45 to 52, evening 49 to 57, day 75 to 80; keep it above 45.
- **Fused robots** (`bpgBody`): a skull of a head pushed forward, a big painted shoulder and a spiked one, a grin across the chest, thin waist, flared legs, another weapon in each hand, pipes or a sign behind the shoulder. 1.4 to 1.7k triangles.
- **Crowd**: 51 of the game's own slackjaws, 33 on the tiers and 18 at the corners of the stands, most on their phones. Four draws at most, only those in the picture; their shader moves them, nothing is computed for them. When a generator loses a third or falls they look up one after another and turn to it for a few seconds. Debug panel: THE PIT, CROWD.
- **Screens**: two over the tiers, one over the rival: robots alive, both generators, what just happened. One picture, redrawn 2.5 times a second.
- **The rival**: the biggest machine, its cannons out.

## Builds
1. Grey: the pit, throwing, fighting, generators, chips, upgrades, a rival, win and lose, bomb, jump in.
2. Fusing, the pit's three changes, the generator strikes back, balance.
3. The look: paint, floodlight, crowd, screens, scrap, the rival's body, four times of day.
4. Light at every hour, faces and shapes for the fused robots, robots 14 % bigger, the game's own bottom row and the hero's glow hidden on the stand. (Flyers and team moves: ROBOT TEAMWORK, docs/TEAMWORK.md.)
5. Upright camera nearer (robots about a quarter bigger): the pit is now wider than the picture, which slides along with her; the aim stays under the finger. The crowd reacts, a little violet light everywhere at night.

## Open (handover)
- Never tried: a real phone (speed, heat, thumb), the sounds by ear, a whole match by hand.
- The shared gunner and shield do not fold to a clean cube, so there is a small jump when three of them become one (dust covers most of it).
- On an upright phone the tiers and screens are outside the picture; you see the slackjaws at the corners. All of it shows sideways and from inside the pit.
- The crane is two cables, no machine. The crowd could cheer or throw things.
- Colin's to decide by playing: is 4 and a half minutes right, and is the comeback strong enough.
- Later: a card in the menu (ONE MENU worker), four stands, online (the state is already in one object).
