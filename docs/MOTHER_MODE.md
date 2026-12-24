# MOTHER: the two-sided battle mode (Colin's idea, Dec 23 2026; being built: `?sb=mother`)

## What he said
- Hives may need another word: "hives sounds like a bigger thing"; the small ones are "a mini hive that still makes guys".
- "Maybe you have like a mother hive and the goal is to destroy that... maybe it starts out protected by a few defense hives, or you start with a few coins or credits and you have to build the defenses. You can build them defensively or offensively, it's kind of a strategy thing."
- Building: "either you throw the ball and it folds out and starts building", or "the hive itself: you go up to it, click interact, and choose what it builds on itself; you can upgrade it and it has towers and stuff to build around parts of it".
- "You don't just build stuff right away. You have to get points... it's a progression where you go out and fight."
- The mother: placed at the start, or in a designated area, or "maybe you can literally move it... a little generator flag, you can go and pick it up and move it if people are coming, that's part of the strategy".
- The map (same day): two sides first, four later. A river in the middle, a central bridge, a few jumps, maybe a central court; roads plus terrain, some woods, maybe a building. Shooting, grenades, cars and rocket launchers WHILE throwing out reinforcements.

## Proposal (the orchestrator's, not approved)
- Names: the big one = the MOTHER; the small thrown ones = PODS.
- Win: destroy the other side's Mother.
- Chips: earned by fighting + from the map's middle; a trickle at home so nobody is stuck. Spent on throwing pods and on upgrades.
- Throwing makes a new pod anywhere (fast, weak). Walking up to one upgrades it (slow, strong): guns / armour / a second maker / repair.
- Carrying the Mother: folds into a pack on her back; slow, no big guns, makes no robots, everyone gets a hint where she is; a few seconds to unfold again.
- Start: Mother + 2 pods + a few chips.
- First test: the robot battleground sandbox with two Mothers and no new map.

## Open
Can the Mother be moved at all; how long a match lasts; what happens to pods when their owner dies; whether bots play the other side first (yes, proposed).

# HANDOVER (Dec 24, build 3130: stopped here until Colin has played; his opinion counts more than more machine matches)
**Open, in this order**
1. **Nobody has played it yet**: only machines, no phone. Ask first: is the throw fun, is the power worth the race, do the arrows read as the front, is the rival fair at each level.
2. **Matches run a bit over the wanted 5 to 6 minutes** (battleground 5:13 to 6:48 on the last numbers, arena 6:18 and 6:42; two each, so rough). Turn: `MTGR.ramp` / `ramp2` (hits at a Mother grow over time, battleground / arena), `MTGR.pack` (most the robots together take a second), `MTGR.heat` (overheating from, s).
3. **Robots and pods may pop in at 68 m** in the arena on LOW (`marTick`, the `cT` part): not seen in motion. If it shows: a longer distance, but watch the 220k triangles at home.
4. Not checked: the wheel on pad and keys, a tap beside it closing it, the sounds, evening light, the path grid's second of work at the arena's start (it has no start screen of its own).
5. Not built: the builder robot making upgrades by itself; online (hooks only: chips, purchases and throws each go through one function with a side, `mtgGain`, `mtgBuy`, `mtgThrow`).

**How to test without playing**: `JAX.mothergame.MMG.auto = 'medium'` puts a machine on our side, `.start('hard')` begins against that rival, `.step(1/60)` runs one frame (about five minutes of match in four to five real minutes, headless); each finished match is a line in `MMG.log` (winner, length, health, chips, `dm` = damage by hero / robots / burn, `tl` = both Mothers' health every 30 s). `JAX.motherarena.n` counts throws and powers. Set `JAX.hiveBall.HBL.hold = false` first.

# BUILT (the battle on the robot battleground, `?sb=mother`)

## The Mother (12zzx_mother = her shape, 12zzx_motherplay = her life)
Picture: `images/reference/bigpush/mother/mother_sheet.webp`. 2.8 m, metres, on the hive kit: one skinned mesh of 70 bones + one for the lights (2 draws, 20k triangles near, 5.7k far). Her style is the player's; theirs is cyan.
- She stands in for the battleground's base (`SWM.base` / `SWM.foeBase`, same fields), so the robots' brains guard her, shoot at her and are patched up beside her.
- She comes as a pack from the sky, unfolds in 4.5 s (`momCome`), breathes, blinks, looks at whoever hurts her, at her newest child, at you; angry when an enemy is near.
- She makes a little walker about every 15 s (`MOMK.make`, at most `MOMK.cap` alive): she shakes, the oven opens, a cube rolls down the ramp and unfolds.
- Damage in stages (`MOMST`, at 75 / 50 / 25 %): a shoulder hangs; plates fall off, one eye flickers, smoke; more plates, her head droops, sparks. HER PLATES ARE HER BONES: a fallen plate is the same bone let go and lies there; mended, it flies back on.
- Death (`MOMDY`): she shakes, steam, eyes wide, plates pop off; she is still, her eyes close; she goes up in all her real parts, her head comes down last.
- `JAX.mother`: `hurt(M, d)`, `fix(M, v)`, `die(M)`, `come(M)`, `MOM.L` = [hers, theirs], `MOM.hold` = makes none.

## Chips, the wheel, the rival, the match (12zzx_mothergame; what a pod can grow = the shared parts of 12zzx_podup)
Everything about a match is in `MMG` (`JAX.mothergame.MMG`; in the file `MGM`), every number in `MTGR`, the levels in `MTGLV`.
- **Chips**: `mtgDrop(p, n)` throws real chips on the ground (green = 5); whoever walks over them has them (`mtgTake`). A walker drops 2, a pod 5, a wasp now and then 1, a hero who is down a third of the pocket. 1 every 5 s while the Mother lives, half as fast again for the side whose Mother is a quarter worse off. The PRESS on the ridge stamps one every 2.6 s, 12 lie there at most.
- **Pods cost chips** (`MTGR.cost`): the throwables' numbers show how many she can pay (`mtgAmmo`); paid when it leaves the hand (`ballSpawn`).
- **The wheel**: stand at the Mother or a pod, hold interact (right thumb still / G / the pad's Y), slide to one and let go, or tap it, or 1 to 4. `mtgBuy(side, thing, 'guns' | 'armour' | 'oven' | 'arm')`; on the Mother it unfolds in 2.6 s and works only then: guns shoot by themselves, armour takes 40 % off, a second oven makes robots faster, the arm mends her slowly (until 3:30 into the match). On a pod it is `podUp` (docs/HIVE_BALL.md): GUN CROWN, ARMOUR SKIRT, SECOND BAY (two wasps more), REPAIR ARM; the enemy's gun crown is given our side as targets here. A broken one can be bought again.
- **Two equal sides**: in this mode both sides' bolts can be dodged and cost a hero 1; robots flee home only from their own half, and mend slowly there unless their Mother has the arm; wasps guard their own pod; walkers go for hives before wasps.
- **The rival** is a 12_bots hero with `mtgBrain`: it builds up, then PUSHES with its robots (`MTGLV.push`), or at once when the other hero is down; it walks to what it buys and holds as long as she does. It knows and gets nothing extra. Easy / medium / hard change aim, dawdling and how often it pushes.
- **The match**: 8 chips, a Mother and two pods each. Theirs broken = won. After 5:00 both OVERHEAT (`MTGR.burn`), only so that a match always ends.
- **THE PUSH** (what makes a Mother fall):
  - Her robots come faster for each pod that stands, and more may be out at once (`MOM.rateFn`, `MOM.capFn`): losing pods means smaller waves.
  - Every third walker goes for her Mother whatever happens; after a hero's K.O. the other side SURGES: for 13 s all its walkers do, running (`MOM.siege`, `MOM.haste`).
  - A STAGE (three quarters, half, a quarter of her health) opens her oven for 12 s: a hero's hits count three times then, a robot's one and a half (`M.weak`). She answers with two quick robots, then shuts tight for 10 s (hits count .6, `M.shut`), so a Mother does not fall in one go.
  - Every hit on a Mother grows from 1 to 3.3 times between 0:45 and 5:00 (`MTGR.ramp`).
  - The rival spends: when it has chips over it throws a walker from where it stands, also in a push (`MTGLV.save`, `every`).
- **Measured by itself**: `JAX.mothergame.MMG.auto = 'medium'; JAX.mothergame.start('medium')` puts a second bot on her side; `JAX.mothergame.step(1/60)` runs it; `MMG.log` has one line per match.
- **More than two sides** (the BATTLEGROUND, docs/BATTLEGROUND.md): `MGM.N` = 2 or 4. A side is a number: `swmSide(B)` of a thrown thing, `u.sd` of a robot, `M.sd` of a Mother; `mtgVs(s)` = who it goes for now, `mtgFoes(s)` = all others, `swmOwnL(s)` / `swmVsL(s)` / `swmTgL(s)` = its robots, everybody else's, what it may shoot at. Never write `1 - s` or `[0, 1]` in this file again: use those.
- **Online later**: all that changes a match goes through mtgThrow, mtgBuy, mtgTake, momHurt, momKid. Those five go to the owner of the match.

### Feet and floor, the counters (Dec 24)
- WHAT YOU SEE IS WHAT SHE STANDS ON. Round and many-sided plates are `C.round({x, z, n, ph, P: [[radius, height], ..rim inwards]})` (12zzzzz_twoside): give it the SAME list the drawn one gets. A yard of slabs is `C.tiles` with the drawn heights, NaN where no slab lies. Every platform's edge is a slope she walks up; no step over .55 m (`STEP`).
- It used to be: drawn slabs with no floor at all (`?sb=battle`: the ground under the yards was dug 63 cm deep by the road beds beside them, so she stood waist deep, and the plinth's edge was 1.13 m over her feet), rectangles under round plates (two-sided arena: up to 34 cm at the rim), a square under an eight-sided deck (`?sb=mother`: 22 cm).
- `node tools/battle/floor.mjs two | mother | battle` fails when feet and floor differ by more than 4 cm, or when a Mother's platform cannot be walked onto. Run it after moving a plate, a road or a yard.
- THE COUNTERS: one 132 px plate `#mtgbar` (chips, clock, one bar per Mother; the battleground adds a small mark per pad). `mtgPlace()` puts it at the first free edge: under the map and the frame rate, else beside her own health, else under it at the left; ids it keeps clear of: `MTGNB`. Messages (`mtgSay`) hang under it. Nothing of this mode goes in the middle of the picture, except the start and the end card.

### Fair packs (Dec 24)
- Robots together take at most `MTGR.pack` = 3.8 health a second from a Mother (after a first 30): a pack that came in at once had one from 99 % to 0 in 20 s. A hero's hits are not limited.
- Their robots go home only for attackers within 15 m of their Mother, one for one, the nearest first, and only from their own half (`mtgCall`). Before, half of them went home for every hit and stood there with nothing to shoot at (about 40 % of their time): the rival lost every match on every level. In a machine-only match our side does the same.
- The arena has its own ramp (`ramp2`): a longer way, fewer hits.

### Fair: one rule for every side (Dec 24)
In a match between two machines side 1 won about 16 of 20. It was the NUMBER of the side, and not one cause but several places where side 0 ("ours") ran older or other code than the rest. Now both go one way. Nothing was added to balance it, and nothing favours the player in secret: no intended kindness was found in the log or here. What is easier alone is the rival's LEVEL (`MTGLV`), which only machine heroes have.

| what | it was | now |
|---|---|---|
| whom robots aim at | side 0 used the player's own aim list: a walker counted as a flyer (13 m worse), an upgrade as a pod. Side 0 shot at walkers 27 %, side 1 43 % | `MOM.targets`, one list for all |
| who waits, holds, goes for the Mother | side 1 by its pod, side 0 all together, by a number both sides shared | the same rules, `u.no` counts per side |
| gun crowns | side 1: 14 m and a third fewer shots | `PGC` for both |
| a chip or the press with two heroes on it | side 0's, always | the nearest hero's (`mtgFirst`) |
| **the mine dog's blast** | went through `explode()`, which hurts for the player: side 1's dog hurt its OWN Mother and hero, never side 0's; side 0's counted as a hero's shot (no limit per second) | `bigBlast` by side, a robot's hit |
| **the first two pods** | side 0's were thrown, rolled 4 m on and opened .5 s later | both rise and land on their spot |
| marks of the scouts, limits of thrown walkers, upgrades of a dead pod, landing | small differences | the same |

**Rule for new code:** ask `mtgSide(B)` / `swmSide(B)`, loop over the sides, never "ours or the rest". `explode()` belongs to the player's own weapons: a machine's blast is `bigBlast(p, side, R, {...})`.

**Measured, two machines at medium, THE YARD (`?sb=roads&two=1&mom=1`), banks changed every second match:**

| code | matches | side 0 won | side 1 won |
|---|---|---|---|
| before | 18 | 8 | 10 (an older script counted 4 : 16) |
| one rule, the dog mended | 135 | 68 | 67 |
| the first pods too = shipped | 48 | 24 | 24 |

One series on the way gave 16 : 26, the next 49 : 35: chance alone is that wide. 66 battles of walkers only: 27 : 23.
**Not the number but the PLACE still leans:** the south bank (`+z`, where side 0 stands when nobody changed banks) won 144 of 243, 59 %. The land of THE YARD is not a mirror: 5 % of the walkable cells and half of the ground heights differ between the banks, most of it the houses round x 24, z 30. The land stays as Colin likes it.

**So the bank is drawn** (`src/16zz_bank.js`; switch MOTHER MATCH BANK: DRAWN / FIXED, ENEMIES, the owner's phone decides). First match of a room: by lot from the room's code. The next one: whoever starts it changes banks, so both do. A match under 20 s old does not count (somebody just came in). Alone the same. The owner's word goes with the whole state (`bs`, `bk`): seat i stands on bank `i ^ bk`; a late one, one who comes back and a new owner have the same. It turns the PLACE only (`NBT.setFlip`): your side, colours, Mother and camera stay yours. Not for the four corners of the BATTLEGROUND.

**Measure it:** `PAGES=4 node tools/fair.mjs <out.json> 48` (about 25 minutes, no picture; with the map as the third word). It changes the banks every second match, so a lean of the number and a lean of the place show apart. `DUEL=1` = six robots against six, 45 s. `HZ=30` = twice as fast, to search with only. A fair coin itself gives a side more than 60 % in about one of eight series of 40: never judge one series, add them up (`tools/fair.mjs sum a.json b.json`).

### In the two-sided arena: `?sb=twoside&mom=1`
The same match, other places. The whole mode counts in the battleground's metres (ours z -32, theirs +32, middle 0); `swgAt` turns those into the world, and in the arena `swgAt2` (12zzx_swarmground) lays them out over `TS.bases()`: from 19 on = round that side's Mother, under 7.5 = the court, between = the way to the bridge. `SWG.two` = we are there, `SWG.yaw` = the way our side looks. `swgBuild2` builds no ground, only what the match needs, and asks for `TS.nav()` (about a second, at the start). Robots walk `MTGR.far` times as fast (113 m from base to base, not 64). The press stands on the court, beside the hand. A third place needs only its own `swgAt2`.

The fall through the land (builds 3071 to 3085): a jump from inside a slope took the ground's underside for a ceiling. Fixed at the root in `moveAxis` (07_player.js, build 3090).

### Measured (Dec 24, build 3106; a medium machine plays our side; overheating still from 6:00)
| place | rival | length | who won | Mothers' health at the end, ours / theirs | robots idle |
|---|---|---|---|---|---|
| battleground | hard | 6:05 | rival | 0 / 24 | 17 % |
| battleground | hard | 4:36 | ours | 273 / 0 | 16 % |
| battleground | medium | 7:02 | ours | 80 / 0 | 19 % |
| battleground | medium | 8:04 | ours | 86 / 0 | 20 % |
| battleground | easy | 5:06 | ours | 288 / 0 | 19 % |
| battleground | easy | 7:01 | ours | 100 / 0 | 18 % |
| arena | medium | 7:05 | rival | 0 / 143 | 13 % |
| arena | hard | 6:35 | rival | 0 / 211 | 12 % |

All eight ended with a Mother broken. After these the overheating was moved from 6:00 to 5:00, to cut the long ones; two on the battleground since: medium 6:48, hard 5:13 (ours both). Two or three matches a level is few: the order (hard > medium > easy) is likely, the exact odds are not known. No person has played it.

### The big arena's own things (`12zzx_motherarena.js`, `MAR`, only `?sb=twoside&mom=1`; menu: MOTHER MATCH, BIG ARENA)
- **The throw**: a plate beside each Mother throws a hero over the wall on to the court in 1.75 s (`marPad`, `marThrow`, `marFly`). She starts right behind hers. The machine hero uses it whenever it saves 14 m or more.
- **The power**: 1.2 s into the match the press on the court is full. Whoever reaches it first has its chips, a 12 s rush of robots (as after a K.O.) and two quick ones from the Mother. Loads again after 70 s. For 10 s after it the machine heroes fight each other when they are near, before they shop.
- **The lanes**: two squads of three go over the court, the third over the bridge (`MOM.laneFn`, `marLane`). Arrow plates in the ground show both; each has the colour of the side whose robot passed last and points its way: that is the front.
- **The gates** stay open in a match: they knew the player and the robots, not the other hero, which stood behind its own.
- **LOW**: pods and robots beyond 68 m are not drawn (the Mother is). Worst view with everything grown 125 draws / 198k triangles (was 169 / 261k).
- Measured: the two heroes meet after about 6 to 18 s (before: often not in the first minute). Full matches with all this: medium 6:18 (ours, 157 / 0), hard 6:42 (rival, 0 / 163).

## Carrying her (OFF until Colin has tried it: debug panel DEPLOY, CARRY THE MOTHER; or `?sb=mother&carry=1`)
CARRY stands under the four upgrades in her wheel (tap it; keys / pad: keep holding without choosing). She folds in 3 s, goes up on the player with the heavy lift of 12z_gawkcarry (guns away, a slow trudge), makes no robots, can be hit, and throws sparks every 3.5 s so anyone sees where she is. Hold interact or fire = down; a K.O. drops her there. She unfolds in 4.5 s wherever she stands. Only the player can do it: the rival never does. Code: `mtgCarry`, `mtgCarryDown(fall)`, `MTGC`.
Open: plates she had lost are back on her after folding and fall again at the next hit.

## Hitting them (Dec 24): `src/12zzx_robohit.js`
One reaction for every small robot (walker, builder, gunner, scout, shield carrier, mine dog, a pod's flyers), whoever hits it with whatever: `hvbHurt` -> `rbhHit`.
- Knocked back (`RBH.v`, slides about a ninth of it), tips over its far feet (`RBH.tip`), a dull knock (`imp_knock`, low), sparks + a chip. No ping, no light, no camera shake.
- The flash is on its own paint, only round the place that was hit: `rbhFlash` puts a twin of its material on for .13 s (same shader program, a uniform more).
- `RBH.shed`: under .7 and .42 of its health a plate / lid / dish comes off and lies there (12zzx_podlife `podHurt`; it goes back on when mended). At half: `B.stg`, a stagger of .6 s without shots.
- Her body: enemy robots stand in `heroBodies()` ONLY while `melAim / melLock / meleeGo / smashGo` look (`RBH.mel`), so nothing else sees them. Blows arrive through `conMelee`, a slam through `slamImpact`, coming down on one = `rbhStomp` (squash, then breaks; throws her up 6.4 m/s on foot).
- Never her own side's: the list is `swmVsL(0)` plus enemy builders (they take no orders, so they are in no unit list).
- Numbers: fist 11, sword 20, smash 24, last blow of a chain x 1.7; walker 30, scout 22, mine dog 34, gunner 45, shield carrier 60.
- Trap found on the way: `12zzzzz_bgmatch` hides robots off the screen (`R.mesh.visible`). One that died hidden went back to the pool hidden, and the next one walked round as two floating eyes. `hvbSpawn` now shows it again.
- Switch: DEBUG > ENEMIES > SMALL ROBOTS REACT + MELEE.
- BY SIZE (`rbhSize`): nothing = small (slides .5 m, tips over). `K.mid: 1` = medium (slides .15 m, staggers at 3/4, 1/2, 1/4). `K.big: 1` = big (stands, a small flinch, the flash on the hit part grows with `K.top`; pieces come off as its `K.shed` says). Medium and big ones can't be squashed.
- A big / medium thing in `HBL.list` that stands (no `K.walk`) is found by her melee by itself: `K.r` and `K.top` in metres (solid + shots: `hvbAt`), she aims at the side nearest to her. It must be `B.sand = true`, `B.sd = 1..3`, `st === 'live'`.
- The tilt goes ON TOP of the pose and is taken back before the next frame (`rbhUntilt`): what stands still isn't posed anew every frame, and leaned 43 degrees after five hits (build 3307). BIG LUG's paint (`lgTex`) carries the flash too.
- LOW, a crowd (`rbhCrowd`, `RBHL`): the three nearest robots and the ONE nearest pod have every bolt; other pods near by keep shape, ink and lights without the small parts (`R.cr`, `hvLod`, `userData.mid`: hive 12.5k -> 6.8k, wasp tower 11k -> 5k, garage 14.4k -> 9.7k, turret 7.7k -> 5.6k); past the match's `HBL.far` (10 m on LOW) the plain far shape as before. 6 detailed wasps, not 16 (`LWK.nearL`).
- A whole fight on LOW, upright, `tools/battle/fight.js` (build 3318: pods' cut, less grass, big ones in it): 60 moments, two looks each; 54 within 160 draws / 220k triangles, 6 over it, worst 267k; never more than 154 draws. All six at one home's yard (-118, 108).
  The script turns her half round in one frame, and what is behind the camera is only looked at every .15 s (`bgmTick`): the two worst looks measured again .3 s later were 249k -> 95k and 221k -> 142k. So it is a moment after a very fast turn, not the fight itself.
