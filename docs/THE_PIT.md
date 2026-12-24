# THE PIT (`?sb=pit`)

Stand at the rim, throw robot balls into a pit, watch them fight. First generator down loses. One thumb, 3 to 5 minutes. Pink = you, cyan = the rival.

## How it plays
- **Touch the pit**: the arc of the throw. **Let go**: the ball flies there. Slide off the pit = no throw. She walks along the rim by herself towards where you aim.
- **The row of cubes** = balls ready (5 at most, a new one every 2.3 s).
- **Three cards** = upgrades, one tap, paid with chips. Robots earn chips by hitting and scrapping; whoever is behind gets a bit more for a kill.
- **LAST RESERVE**: a generator that loses a third turns its side's cards into three free ones for 8 s: WALL (12 robots at home, half of them shields), RAID (2 mine dogs and 14 walkers jump in behind the enemy), SCRAP (300 chips, all balls). Nobody picks: the wall. The same rule for both sides, and both see what was picked.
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
| `tools/pit/many.mjs` | hundreds of matches, several sets of rules side by side |
| `tools/pit/tune.mjs` | looks for better numbers |
| `tools/pit/view.mjs` | pictures of robots and place without the game (10 s) |
| `tools/pit/check.mjs` | the game on a phone screen: cost, touch, jump, the pit's changes, end |

Two traps. A shader patch must call its inner ones `prev` and `pk`: the game's fixed patch order (`00_core.js`) reads those names, any other name throws the earlier patches away (all robots then stand folded in the middle). And a mesh with its own instances needs `geometry.userData.dyn = 1`, or the phone's SHARED GEOMETRY makes both sides one mesh.

## Balance (self-played, equal players unless it says otherwise)
| | build 2 | build 5, with flyers | **build 6** | wanted |
|---|---|---|---|---|
| matches | 60 | 1400 | **1000** | |
| wins, side 0 : side 1 | 32 : 28 | 658 : 742 | **519 : 481** | even |
| length: short / middle / long | 203 / 274 / 331 s | 197 / 261 / 312 s | **199 / 269 / 308 s** | 180 to 300 s |
| matches where the lead changes | 33 % | 33 % | **55 %** | about half |
| the one behind at 2:00 still wins | | 32 % | **48 %** | |
| winner's generator left at the end (middle) | | 1228 of 1500 | **823 of 1500** | |

Better players still win: skill .9 against .7 wins 356 of 600, .7 against .4 wins 476 of 600. The three choices are worth about the same: when both bots always take the same one, the numbers hardly move.

- **Where the bias came from**: side 0 always moved first in a step, and the second one won 53 of 100. Now the sides take turns.
- **What keeps it open**: the last reserve, and a generator strikes back at every tenth it loses (kills most small ones within 14 m). Still working quietly for whoever is behind: balls come faster (less than half as much as before), more chips for a kill, more robots out of the gates.
- All numbers stand in `BPS` at the top of the sim. `play.mjs` plays matches, `tune.mjs 60 20` looks for better numbers by itself (about 80 s).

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
| from 2:55 | the generators' guns die down, both crack by themselves: it always ends |

## The look
- **Paint** on the floor: ours pink, theirs cyan, thin enough that the robots stand out on it; a chip as big as the raised middle; acid green line and words.
- **Floodlight** over the pit, on robots and place, stronger the darker the hour (`BPLU.uPitK`, set in `bpqTick`), on a floor of worn pale metal. Robots have an edge of light in their side's colour. Brightness of the floor from the stand (0 to 255): dream 58 to 64, night 45 to 52, evening 49 to 57, day 75 to 80; keep it above 45.
- **Fused robots** (`bpgBody`): a skull of a head pushed forward, a big painted shoulder and a spiked one, a grin across the chest, thin waist, flared legs, another weapon in each hand, pipes or a sign behind the shoulder. 1.4 to 1.7k triangles.
- **The small kinds** by outline, from the stand: walker = round, four legs spread wide; gunner = tall and narrow, two barrels ahead; shield = a wide wall; mine dog = long and low, tail up; flyer = wings. Only stance and folding, no extra triangles (`BPW` in `bpt1_crowd`; `TOP=1 node tools/pit/view.mjs out.png walker,gunner,shielder,minedog,flyer` shows them).
- **Crowd**: 51 of the game's own slackjaws, 33 on the tiers and 18 at the corners of the stands, most on their phones. Four draws at most, only those in the picture; their shader moves them, nothing is computed for them. When a generator loses a third or falls they look up one after another and turn to it for a few seconds, their phones lit and flashing (`BPQC.u.uPcF`). Debug panel: THE PIT, CROWD.
- **Screens**: two over the tiers, one over the rival: robots alive, both generators, what just happened. One picture, redrawn 2.5 times a second.
- **The rival**: the biggest machine, its cannons out.

## Builds
1. Grey: the pit, throwing, fighting, generators, chips, upgrades, a rival, win and lose, bomb, jump in.
2. Fusing, the pit's three changes, the generator strikes back, balance.
3. The look: paint, floodlight, crowd, screens, scrap, the rival's body, four times of day.
4. Light at every hour, faces and shapes for the fused robots, robots 14 % bigger, the game's own bottom row and the hero's glow hidden on the stand. (Flyers and team moves: ROBOT TEAMWORK, docs/TEAMWORK.md.)
5. Upright camera nearer (robots about a quarter bigger): the pit is now wider than the picture, which slides along with her; the aim stays under the finger. The crowd reacts, a little violet light everywhere at night.
6. Last reserve: a choice of three. The sides take turns at moving first. The small kinds told apart by outline. The crowd's phones light up.

## For whoever makes it online
Two people with a code: built, `src/16u_netpit.js`, docs/ONLINE_BATTLE.md (THE PIT). What it is built on:

| | where |
|---|---|
| the whole match | one object `BPT.S`, made by `bptNew(seed)`, moved on only by `bptStep(S, 1/30)` |
| what a player does | `bptAct(S, side, act)`: `{k:'throw',x,z,from}`, `{k:'bomb',x,z,from}`, `{k:'buy',n}`, `{k:'rescue',n}`, `{k:'shot',j,d}`. It returns false if not allowed, so the owner can check a guest's act |
| what to show and hear | `S.ev`, a list of events; `bptEvents` plays it once a frame and empties it |
| which side this phone is | `BPT.me` (0 or 1). Tried with 1 on one phone: camera, aim, throw and cards work from the other stand |
| the bot | `S.sides[i].bot = {q}`; `null` = a person |

- **One phone owns `S`** and sends snapshots; the other sends acts. Do not let both compute the match: `Math.sin`, `atan2` and `hypot` may differ between browsers, and the matches would drift apart.
- **A snapshot** needs, for each living slot (at most 160, mostly under 64): `id sd ki ti st x z y yaw hp hm tm fire hit wp lm ln tb on`, for cubes in the air and fusing also `x0 y0 z0 x1 z1 T fl fs`; then the sides, `t lift gate crate mid`, the shots, bombs and team moves (`S.tms`, `S.tbm`), and the events since the last one.
- **To change**: `bptTick` always steps the match itself (a guest must not); `bptHero` writes her place straight into `S.sides[me].hero` instead of sending `{k:'hero'}`; `bptStart` always gives the other side a bot, and `bptTick` moves the rival's body by chance; `BPLIFT` (how high the middle is) is a global set in the step: a guest sets it from `S.lift`; `bptThrow` waits for the answer of `bptAct`.
- **Colours**: robots and floor are pink for side 0. A guest as side 1 would be cyan while the HUD paints its own bar pink; "you are pink" needs the two styles swapped on that phone.

## Open (handover)
- Never tried: a real phone (speed, heat, thumb), the sounds by ear, a whole match by hand.
- The shared gunner and shield do not fold to a clean cube, so there is a small jump when three of them become one (dust covers most of it).
- On an upright phone the tiers and screens are outside the picture; you see the slackjaws at the corners. All of it shows sideways and from inside the pit.
- The crane is two cables, no machine. The crowd could cheer or throw things.
- Colin's to decide by playing: is 4 and a half minutes right, does the last reserve feel fair when the rival gets it.
- Later: four stands, online (above).
