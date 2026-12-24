# ROBOT TEAMWORK: thrown robots that help each other

Colin: "I like the idea of the robot guys having sort of complex interactions with each other. Maybe combos ... the flyers will pick up the walkers and carry them while the walkers shoot their cannons, or the flyers will pick up bombs and drop them."

One file, `src/12zzzzzz_teamwork.js`. Works for every side wherever the swarm's brains run (docs/SWARM.md): `?sb=swarm`, Mother Match, the battleground. Off while online (NET.on): not built yet.
Try it: `?sb=swarm`, the test menu: TEAM-UPS OF: OURS / THEIRS, then the move's button (NOBODY FREE = nobody there for it: THEIR WALKERS +2 and SHIELD CARRIER +1 bring some). Debug panel, DEPLOY: ROBOT TEAM-UPS ON / OFF.

## The rules
- A robot is in one team-up at most: `u.tm` = its team. While it is set the swarm's brain is silent and this file moves the robot. `u.tmH` = it hangs on cables; `B.tmF` = it falls.
- `RTW.cap` (1) at once a side. A side waits the row's `cd` seconds, each robot `RTW.rest` (9 s). Twice a second a good moment is taken with chance `RTW.rate`.
- Whatever breaks it: a carrier dies, the load dies, or the load takes a blow of 8 or more. Then everybody is let go by itself.
- Half of the enemies within 9 m go for the carriers (`swmPick`).
- A team: `{ id, k: row, s: side, ph: phase, t, t0, c: [carriers], a: carried }`. For online later: send start (row, robots), phase changes and the end; the owner's phone decides.

## The table (`RTR`)
| row | who | when | what | what beats it |
|---|---|---|---|---|
| `gunner` CARRIED GUNNER | a little walker + two flyers of a small hive (one, if the hive is a yard's big one) | it has a target 4 to 22 m away, flyers within 13 m | they meet, claws round the dome, up; it hangs 1.9 m over the ground, circles the target, shoots half as often again; 9 s, then down | shoot one flyer: the other cannot hold it and sinks. Both: it falls, 6 damage and a stagger. A hard hit on the walker shakes it loose |
| `bomb` BOMB DROP | a flyer | two or more enemies stand within 2 m of each other, within 34 m | its hive pushes a bomb up out of the bay (or it takes one lying in the field), carries it swinging, lets go over them (17 damage in the middle, 2.5 m) | shoot the bomb: it goes off in the claws and takes the flyer along. A bolt that hits the flyer sets it off three times in ten. Shoot the flyer: the bomb drops there and hurts everybody |
| `snatch` SNATCH | two flyers (one yard flyer) against an enemy walker | one stands within 12 m, not in a team | they circle up, dive; it freezes and stares up; claws on, hauled up kicking (1.5 m a second) to 5.4 m, let go: it breaks. Only little walkers: everything bigger is too heavy | shoot one flyer: it is free at once. From low down it only staggers, from high up it breaks all the same. Four seconds from the grab to the drop |
| `rider` RIDER | a little walker on a shield carrier, a brute or a BIG LUG of its own side | one within 9 m | runs over, crouches, jumps up, holds on with its feet, shoots from there (11 m); 45 s at most. The one below keeps its own brain. Does not count for the cap (`free`) | shoot the rider (a blow of 8 throws it off), or the one below: when that breaks it jumps clear |

## Special moves (`src/12zzzzzz_teamspecial.js`)
A team of one, rows of the same table, buttons in the same test menu. They do not count for the cap (`free`). `hurt(T, u, d)` = what a hit does to the wind-up.

| row | who | when | what | what beats it |
|---|---|---|---|---|
| `pounce` POUNCE | little walker | a little enemy walker 1.8 to 4.6 m away | sinks down, wiggles (.85 s), springs onto it: 8 damage, the other one staggers | 3 damage while it crouches. It misses who walks away: then it lies on its back for 1.1 s |
| `bash` BASH | shield carrier | one .8 to 3.6 m away | folds its wall, leans back, runs up to 4.8 m; little ones fly aside (7 damage), a big thing stops it (9) | 14 damage before it runs; its back; its wall is down for about 3 s |
| `kick` KICK | brute | one within 2.6 m | the little one freezes; a leg goes far back, then it flies 7 m or into its friends, who fall over as well (9 and 4 damage) | 12 damage during the wind-up (.85 s), or gone before |

Not built, in this order: wasp tower ARROW, hive SNAP, mine dog PLAY DEAD, builder PATCH-UP.

**A new one** = `RTR.name = { n, cd, find(s, force), lost(T, u), tick(T, dt) }`. `find` gives `{ c, a, ... }` or null (`force` = the test button: whoever is nearest). `lost` = one of them is gone. `tick` moves them and calls `rtEnd(T)`.
Building blocks: `rtFly` (a flyer with a weight), `rtHold` + `rtHang` (a load on a cable), `rtClaw` (cable and claw), `rtFall` (let a walker go in the air), `rtBomb`, `rtBoom`.
**For other modes:** `rtBomb(point)` lays a bomb in the field (6 at most). `rtEv(name, team)` is called at call, latch, act, drop, end, broken: wrap it. `RTW.top` = free height in metres. `rtDo(key, side)` = now.

## Two more (`src/12zzzzzz_teamideas.js`)
| move | who | what you see | how it is countered |
|---|---|---|---|
| TOTEM | three little walkers | they climb on each other's backs and fire one after the other, walking slowly, up to 16 s | 9 damage to the bottom one: all tumble, the bottom one staggers. Any of them scrapped: the same |
| LIVE SHELL | a little walker + the BIG GUN | the gun bows down, the walker dives into the barrel (legs kick out in front), the gun rises, winds up and shoots it 11 to 50 m into the rivals; it knocks aside who stands there (7 damage, 1.5 m), shakes itself, fights on | 5 damage in the air: it drops like a stone (about 25 of its 30 health gone). Break the gun: it falls out |

Numbers: `RTT` (totem), `RTSH` (shell). While the shell team has the gun its own brain is silent (a wrap of `BIGK.bigtower.live` at the end of the file); it does not fire its own shells for those 5 s, a cost by itself. A row may say whom rivals should shoot with `weak(T)`.

## Who wins (build 3360)
Mother Match playing itself, medium, team-ups for ONE side only. Without TOTEM + LIVE SHELL (3326): that side won 6 of 10. With all moves: 8 of 19 (first reach/rest numbers 6 of 10, today's 2 of 9). Few matches, and in this test THEIR side wins most anyway (16 of 19: our hero is taken off the field), so read it as "does not decide the match", not as a percentage.
How often, one side, one match: about 25 pounces, 6 snatches, 5 gunners, 1 to 5 totems, 2 bombs, 1 to 3 riders, 0 to 5 live shells (only while a BIG GUN stands). A battleground match with four sides (427 s): 45 pounces, 12 snatches, 10 gunners, 7 riders, 7 live shells, 5 bombs, 4 totems, 2 kicks.

## The Pit
Its own cheap robots, so its own rules: `src/12zzzzz_bpt4_team.js` (numbers in `BTM`, moves in `BTMV`, pure numbers like the match itself; the drawing stands below `//@GAME`). The flyer's body: `src/12zzzzz_bpt1b_flyer.js` (578 triangles, a cube that folds out wings). Card FLYERS, 30 chips. Flyers never fuse.
| move | who | how it is countered |
|---|---|---|
| SNATCH | two flyers lift a small enemy, let go: it breaks | shoot one flyer, the victim drops free |
| BOMB DROP | a flyer fetches a bomb at its generator, drops it on a crowd | scrap it on the way: the bomb falls where it is |
| BASH | a shield carrier runs a few steps, bowls small ones over | it cannot turn; fused robots stop it |
| RIDER | a walker on a shield carrier or fused robot | break the one below |
| POUNCE | a walker jumps onto a walker | it misses, lies on its back 1 s |

`S.y` = height, `S.lm` = pose, `S.tb` = moved by a team; `bpsY(S, i)` = ground + height. Cables and bombs share the bolts' draw.
`node tools/pit/team.mjs 26` (`ALL=0` = normal unlocks): the side with the moves wins 25 of 52 (48 %), all kinds from the start 24 of 52 (46 %). Both sides, normal match of 258 s: 25 pounces, 22 bashes, 20 riders, 10 bombs, 6.6 snatches. 64 robots with flyers, upright on LOW: 72 draws, 169k triangles (one frame, headless, with the look of build 3343).

## Hidden hives
The arenas do not draw a hive that is far away or behind the camera (`bgmTick`, `marTick`), and its flyers are part of its mesh. They ask `rtAt(B)`: where a flyer of that hive carries something.

## Cost
All cables and claws: one draw, the bolts' own program. A bomb: one mesh with the hive's own paint. The robots are the ones that are there anyway. Measured in the sandbox, same picture with and without a team: 0 to 1 draw more, no new programs. Battleground on LOW (headless), a team-up in the middle of the picture: 20 moments of one match, 58 to 140 draws, 60 to 181k triangles; without the carrying hive's cables 58 to 140 and 60 to 193k (so the team-up itself is within the noise).
A hive's flyers are part of the hive's mesh, so the far cull (12f_prof) used to hide them when only their hive was past the fog. Its box now follows the flyers.

## Handover (Dec 24)
- Online: TOTEM and LIVE SHELL compared on two phones (`tools/netplay.mjs`, `sb=roads&two=1&mom=1`): same phases, robots within about half a metre, same landing. A guest's BIG GUN stood 1.3 m lower than the owner's when it stood on a platform (site y 259.97 against 261.3): not from here, open.
- A row that uses a place on somebody's model must pose it first (`dpPose(R, R.T)`): far from the camera nobody does, and the place stays where it was.
- RIDER sprints (up to 6 m/s) after a friend on the run; a brute was too fast for it before.
- Not checked: a real phone; the Pit's win shares after its new look; the Pit's cost in the fullest late fight; the older moves online by us (their worker did).
