# THE BATTLEGROUND (`?sb=battle`): four players, four homes, one map

Colin: "a design of a multiplayer level where we use kind of the road layout type design to start it... free-for-all, four people, everybody has one vehicle. You could drive, you can fight, it's a multi-terrain level: ups and downs, water and swamps and roads and trees... this is where the main hive is that you're trying to destroy... you can throw out robots and power-ups, drive your car around, grab the skateboard or your blades; there's jumps, there's gravity things that launch you, there's some streets."

## CHANGE IT YOURSELF: the numbers, in plain words
All in `src/12zzzzz_bgplan.js` unless it says otherwise. Change a number, reload, done.

| what | where | how |
|---|---|---|
| **How big the map is** | `BGP.K` = 1.3 | 1 = 250 m across, 1.3 = 320 m, 1.6 = 390 m. Try without touching a file: `?sb=battle&k=1.5` |
| **How many roads** | `BGP.roads` | one row = one road. Delete a row and the road is gone; the land closes over it. `dirt: 1` = a worn track, no kerbs, no lines. The first row is the big loop and has to stay |
| **Hills to hide behind and jump off** | `LAND.kick` | one row each: where, which way it throws you, how high |
| **The three big forms** (the table, two bluffs) | `LAND.ridges`, the rows with `big: 1` | each point = where, and how high the top is there. `t` = how wide the flat top is, `b` = the steep side. Their cliffs are the first three rows of `LAND.rock` (`h` = a list, one height a point): move both together |
| **Trees in groups, wrecks, the power line, posts by the tracks, grass on hilltops** | `BGW` in `src/12zzzzz_bgwild.js` | `groves`: where, how wide, trees, rocks. `wrecks`, `line`: one point each. `stake` = metres between two posts. `turf` = from which height the grass gets short, and how short. `&wild=0` = none of it |
| **Long ridges** | `LAND.ridges` | a line of points with heights; `a` = metres of slope on the easy side, `b` on the steep one |
| **Rock faces** | `LAND.rock` | a line and a height |
| **Hollows** | `LAND.dips` | where, how wide, how deep |
| **How bumpy it all is** | `LAND.rough` | 0 = a lawn |
| **The mountains round the edge** | `LAND.rim` | where they begin, where they are full, how high |
| **The pads you can hold** | `BGPAD` in `src/12zzzzz_bgmid.js` | `on` 0 = none (also debug panel, DEPLOY: BATTLEGROUND PADS, or `&pads=0`); `at` = one row a pad: name, x, z; `hold` = seconds alone on it; `every` = seconds between two chips; `bonus` = chips for taking it; `robots` 0 = only heroes can hold; `will` = how often a rival goes for one |
| **Which toys exist, and what they cost** | `BGTOY` in `src/12zzzzz_bgtoys.js` | one row a toy: `on` 0 = gone for everybody (also one button each in the debug panel, DEPLOY: TOY ...), `c` = chips, `ai` 1 = the rivals buy it too, `drop` = chips that fall out when it breaks |
| **What each rival loves to build** | `BGFAV` in `src/12zzzzz_bgyards.js` | `plans` = four lists (wasps, walkers, towers, cars), built in that order; `first` = how much stands at the start, `grow` = seconds until one more; `mix: 0` = always the same rival the same list; `size` = how big hives and towers stand |
| **How strong a shield wall is** | `BGSH` in the same file | `hp`, `back` = seconds until a fallen one returns, `cost` |
| **Switches that change the map** | `BGSW` in `src/12zzzzz_bgswitch.js` | `bridge.time` = seconds it stays up, `fuse.time` = seconds without shields and turrets, `rest` = seconds before it works again, `bots` = how often a rival throws one. Off: debug panel, MAP SWITCHES, or `&switches=0` |
| **Do the rivals drive, and what** | `BGDV` in `src/12zzzzz_bgdrive.js` | `cars` = one name a home (any car of the fun track, `null` = on foot); `trip` = how many metres to go before a car is worth it; `top` = its fastest, `lat` = how hard it takes a bend; `hurt`, `ram`. Off: debug panel, VEHICLES: RIVALS DRIVE, or `&drive=0` |
| **What a home is made of** | `BGHS` in `src/12zzzzz_bghomes.js` | one row a home: floor slabs, wall pieces, gate posts, shed |
| **The picture on a home's banners** | `BGEM`, same file | a name from the decal kit (docs/PAINTED_STYLE.md) |

How it looks (earth, rock, night light, how far a shadow is drawn): `BGL` at the top of `src/12zzzzz_bgland.js`. See the land from above without starting the game: `node tools/battle/land.mjs out.ppm`.

**Where it stands (Dec 24):** the plan, the map, the match; THE LAND, THE FOUR HOMES, THE MIDDLE AND THE PADS, THE TOY BOX, RIVALS WHO DRIVE.

## IS IT FAIR BY SIDE NUMBER (Dec 25)? Half mended
`PAGES=4 CARS=1 node tools/battle/fair4.mjs out.json 48`: homes, favourites, cars and machine heroes all change sides, so each shows by itself. Average place, 2.5 = even, chance alone +- .16 for 48 matches:

| | side 0 (the player's) | 1 | 2 | 3 | CITY / QUARRY / SWAMP / WOODS |
|---|---|---|---|---|---|
| before, last 48 of 112 | 1.94 | 2.79 | 2.79 | 2.48 | 2.60 / 2.58 / 2.27 / 2.54 |
| mended, 96 (+- .11) | 2.24 | 2.42 | 2.58 | 2.76 | 2.53 / 2.75 / 2.30 / 2.42 |

- **Why:** robots leave a target that is crowded. `swmCount` (12zzx_swarm) counted the three rival sides as one crowd, so they turned away from side 0's Mother early and piled up on the others' (robot fire on a Mother: 126 for side 0, 216 for side 1; now 136 to 176). Now each side counts, and keeps apart (`swmApart`), its own. Two sides: the same count as before.
- Also mended: a rival's beacon sped up another rival's robots, a gate opened for them.
- **Still open:** a slope from side 0 to side 3 is left (wins 34 / 28 / 18 / 16 of 96; chance does that about one time in 25). It follows the number, not home, car or hero, so look at what is done in the order 0, 1, 2, 3 each frame (`SWM.U` before `SWM.F`, `MOM.L`, `MGM.S`). For people in a match the owner's phone has its own side at 0.
- Mended on the way: a rival got into its car even when there was no road to where it wanted to go; it sat there up to a minute, and the cars after it stood still too (`fry drive` errors).
- **A rule for four sides:** `u.foe` means "not side 0". Never use it for "one side"; use `u.sd`, `swmOwnL(s)`, `SWM.BY`.
- Weak: TOWERS as favourite come out last in nearly every series (2.67 to 3.21). Not looked into.

## HANDOVER (Dec 24): is it fair, and what is left
**24 whole matches played by themselves** (build 3369 with overheating from 4:30; medium; every favourite six times in every home; no errors):

| | result |
|---|---|
| **Length** | 6:32 on average, 5:33 to 7:14; 15 of 24 at 6:45 or less, 7 at 7:00 or more, none under 5:30 |
| **Wins by home** | WOODS 9, QUARRY 7, SWAMP 5, CITY 3 (even = 6). Average places: 2.38 / 2.25 / 2.88 / 2.5 |
| **Wins by favourite** | WALKERS 7, CARS 7, TOWERS AND WALLS 6, WASPS 4. Average places: 2.54 / 2.25 / 2.33 / 2.88 |
| **The core** | hooked 19 times, set off 17 times, in 13 of 24 matches; 16 hit a Mother, about 55 of her 420 each time. By QUARRY 8, WOODS 4, SWAMP 3, CITY 2 |

- **CITY is not favoured.** It won 11 of 24 in the BIG ones' series, 3 of 24 here: 14 of 48, 29 %. The map was left as it is.
- **WOODS and QUARRY together won 16 of 24 here**, and 9 of the 12 matches before it. That may be a lean of the east side or chance; the two series were on different builds. If you look for a lean, look there first: they are nearest to a core cradle (125 and 147 m by road), and QUARRY fetches it most.
- **No favourite stands out.** Towers are not weak, wasps not too strong (six wins each would be even).
- **The core turns a match, it does not win one alone.** No Mother was thrown out by it. The nearest thing: one match where, with two left, it took CITY from 99 to 41, 13 seconds before the end.
- To repeat it: `tools/battle/match.js` in a `live.mjs`, then `bgmWatch(); bgmCore(); bgmFair(24)`; about two hours.

**Left open**
- Sideways, in the middle of a match, one look at the city's gate still reached 229k triangles (limit 220k).
- No rival flies a ship: the game has no machine pilot for it.
- Pale banner pictures by day; the high street is still plainer than the homes; dream has the flattest light.
- Not checked: a real phone, real thumbs, the sounds, how heavy the core feels; LONGWAVE, which shares the match file, with overheating from 4:30.

## The land (`src/12zzzzz_bgland.js`)
- Everything on it is the race track's: its ground, turf, painted cliffs, boulders, water, far mountains. New is only where they stand and where earth and rock show through the grass.
- **Off the road at speed:** `tools/battle/offroad.js` (`bgOff('truck', 40)`) drives flat out in straight lines from 40 places. What stops a car are houses, the rock faces, the footbridge and the undersides of road bridges; never the ground itself.
- Night: the land has a small light of its own (`BGL.self`), so a hill is dark green, not black.
- The worn tracks have no painted lines.
- Checked: a whole match played by itself (5:21, CITY won, no errors), throwers, lifts, footbridge, breaches, side gates, the jump both ways, truck from every home to the middle and to the next home; day, evening, night, dream, upright and sideways. LOW upright, no fight in view: 76 to 118 draws, 109k to 207k triangles. Sideways it is up to 163 draws and 223k.
- Weak: a view straight at two hatcheries and a fight can reach 226k to 266k for a moment.
- Pictures: `images/feedback/bigpush/battle/land_upright.jpg` (day, night), `land_wide.jpg`, `land_evening_dream.jpg`.

### Worth a car (`src/12zzzzz_bgram.js`, numbers in `BGRM`, `&ram=0` = off)
- **The weak wall** (`BGRM.wall`): in every home's front wall, on the side away from its side gate, 5 m are only planks with hazard stripes. A car at 10 m/s or more goes through it straight into the yard and keeps 78 % of its speed; slower, on foot or by shooting it holds. 25 s later it stands again, once nobody is in the way. No trees in the 38 m before it. (Not in the side walls: outside them is the edge of the map.)
- **The core** (`BGRM.core`): a bomb too heavy to carry, a pink drum with a glowing green skull on both sides, hanging on a crane's swinging hook. Drive into it and it hangs on the car's tail. The car feels it: 18 m/s at most, half the push, lazier steering, the bomb sways. Get out within 19 m of a rival's Mother and it is lit: 5 s to run. Five lamps on top go out one by one, each with a higher beep; no text. It takes up to 100 of her 420, at any time of the match and through her shutters, and hits **everybody** within 19 m: robots, toys, shield walls, heroes, also the side that brought it. Get out anywhere else and it only drops; the car blows up and it falls off; 25 s later it is back. After a blast the next one comes after 40 s.
- **Two cradles**, one by each of the two big roads that cross in the middle on two levels; the core changes sides every time, and the skull sign on the empty crane is dark. By road: CITY 214 m and WOODS 125 m to one, QUARRY 147 m and SWAMP 195 m to the other.
- **Rivals** (`core.bots`, `core.detour`, `wall.bots`): on 60 % of their drives to a Mother they fetch the core first, if the detour is short enough (they stay on the road and hook it in passing, `rb`), and on 40 % they go in through the weak wall (one long bend from the gate road, `wall.off`). Forced in a test, 8 of 8 drives arrived. The one that lit it runs home.
- For playing online: all state is in `BGRM` (`st t s V p v sp`, `W[i].on / t`); only the owner of the match may run `bgrCore` / `bgrBoom` and break walls.

### Cost, sideways (the widest view)
On LOW a car or the truck more than 105 m off is not drawn (`BGM.car`; 220 m on other settings; it keeps its place and its rules), at most three of the sky's squids fly here (`BGM.squids`), and the giant ring on the horizon is left out when it is behind her. Night, sideways, no match running: city gate 158 draws / 220k -> 131 / 193k, table top 161 / 203k -> 143 / 175k. In the middle of a match the gate was still 169 / 229k in one look. The two "hives" that show up in such a list are rival Mothers far off (5.7k each): they are the goal, so they stay.

### The big forms and the wild side (`src/12zzzzz_bgwild.js`, pass 1b)
- **THE TABLE** (east, between quarry and woods): 18 m high, a dirt track over its back, a cliff on the crossing's side. From its top you see the whole map. A buggy going straight at the edge flies about 20 m high and lands by the crossing.
- **TWO BLUFFS** by the river, 12 m, one on the city's shore, one on the woods': grass behind, rock and water in front. The west stays low: THE HOLLOW and calm ground, so the high side and the low side are two different fights.
- Between them the ground is calmer (`rough` .34) and has fewer kickers.
- **The dirt tracks**: grass eats their edge (`BGW_EDGE`, a few lines in the road's own shader, only on tracks), stones, ruts, no puddle on a slope, posts with reflectors that burn at night. The land comes up to them.
- **A power line** of six masts across the south, one cable torn; groups of trees and rocks; four wrecks.
- The thin hoops of light in the night sky ("night sky rings") are taken out here.
- `node tools/battle/land.mjs out.ppm 1.3` draws the land from above in 3 seconds, without a browser. Do that first.
- Weak: the cliffs cannot be climbed on foot (on purpose: go round, or jump); sideways the views from the city's gate and the table's top cost up to 161 draws / 232k.
- **Less grass in a crowd** (`BGW.crowd`): from 6 robots within 26 m the near grass thins, at 20 it is thinnest (90 -> 18 near clumps, 50 -> 24 far ones); a phone held sideways always has it at .6. The outermost clumps go first. Sideways on LOW (draws / triangles): city gate 124/206k by day, 151/220k by night (just at the limit), table top 150/194k and 157/205k.

## The four homes (`src/12zzzzz_bghomes.js`)
- The same yard, walls, gates, pads and colliders for everybody, so it stays fair. Only the skin differs, and the landmark behind the back wall that you see from the whole map:
  - **CITY**: shop shutters and vending machines; a stack of flats with lit windows, a blade sign, a water tank.
  - **QUARRY**: boulders and rust sheets; a pit head with two wheels, a belt, a heap.
  - **WOODS**: a palisade, planks; a giant stump with a lookout, a hut and lanterns.
  - **SWAMP**: hull plates and a pipe; a ship standing on its nose, its screw in the air.
- All in the arena's paint (`textures/arena/kit.webp`): no new textures of their own; the pictures on banners and yard floors are the shared decal sheet. A home is 1 draw, a landmark 1, all lamps in the four side colours together 1 (`BG.lamps`).
- LOW, upright, in a match, at each home: 122 to 134 draws, 176k to 210k triangles.
- Weak: the banner pictures are pale by day; the high street beside the city is still plainer than the home; the landmarks cannot be climbed.
- Pictures: `homes_upright.jpg` (day, night), `homes_inside_her_view.jpg`, `homes_wide.jpg`, `homes_from_the_middle.jpg` in `images/feedback/bigpush/battle/`.

Floors: a yard's ground is lifted to its home's height (`yards` in bgland, after the road beds are dug), every slab, plinth, pod pad and the launcher's plate has a floor of its own shape. Check: `node tools/battle/floor.mjs battle` (docs/MOTHER_MODE.md, "Feet and floor").

## The middle and the pads (`src/12zzzzz_bgmid.js`)
- **Four pads**: THE LAKE (on the footbridge), THE SHOULDER, THE JETTY, THE HOLLOW. Alone on one for 3.5 s and it is yours: 2 chips, then 1 every 7 s. Two sides on it: nothing moves. A side that is out loses its pads.
- **It is read from the lamps**: ring, claws and head = whose it is, the mast fills from below in the colour of whoever is taking it. In the match bar: four small bars under the Mothers. Nobody's = grey.
- **THE OLD MOTHER** (`TS.P.crown`): three stacks, shoulder plates, a crane, a furnace, and lamps (eyes, corners, masts, knees). Blue while nobody leads; the colour of the side that alone holds the most pads.
- **Paths**: every pad and both ends of the footbridge are tied into the net of ways (`link` in `bgmNet`: up to three straight, dry, walkable paths each). `BGM.ways` says how many each has; 0 = nobody will ever get there. A new pad needs dry ground (or its own `y`) and gets its paths by itself. Before this no robot used the footbridge.
- **A rival far off** (past `BGL.thin` 14 m) wears a third of her triangles: the same vertices, bones and paint, a thinner index made once at run time. Four heroes in the middle: 254-271k before, 191-201k after.
- All lamps of the pads are one draw, hers one more; a change of colour rewrites a few vertices. No light sources, no rings, no glow discs.

## The toy box (`src/12zzzzz_bgtoys.js`)
- Nothing in it is new: every row is something the game already had, bought with chips from the same picker she throws from. In a match the picker shows only the table's rows (and grenades), each with its price; what she can't pay is dark.
- **Thrown**: little walker, hive, wasp tower, walker garage, egg cluster, beacon, builder, gunner, scout, shield robot, mine dog, heavy turret, folding wall, power gate.
- **Planted**: SHIELD PYLON (docs/DEPLOY_MOTION.md's workshop). Two within 14 m close a wall between them. In the workshop that wall was only a look; here a rival's bolts and bullets end in it, from both sides. Bodies and cars go through.
- **YOUR SHIP**: the jet of `?sb=jet`, put down 5 m in front of her; buying it again brings it back to her.
- The rivals buy rows with `ai: 1`. Their heavy turret got a list of its own to aim at; before, only hers could shoot.
- **Missing in the game** (not invented here): WORKER BEES do not exist in any form. The HEALTH STATION and the old workshop TURRET are models that unfold and do nothing. The shield has no health: nothing brings it down but its pylons' number (8, the oldest goes). Rivals do not use shields, walls, gates or the ship.
- What it costs: a full yard (9 thrown things + pylons) looked at upright is 126-146 draws and 188-218k triangles, day and night; sideways up to 176 / 256k. `BGTOY.far` (11 m): further off a robot is its plain far self; a robot's shadow is always the far self's; a pylon that stands is drawn as 4 meshes, not 31.
- The ship HOVERS (about 1.6 m up, a held jump leaps to about 10 m): that is the game's own jet mode; perf BIKE / JET > JET MODE: FLY = free flight, up to 90 m over the battleground (`JETV.ceil`).

## Favourites: yards that grow (`src/12zzzzz_bgyards.js`)
- Before a match every rival is dealt a favourite: WASPS, WALKERS, TOWERS AND WALLS, or CARS. The line at the start says who got what. You play CITY, so one of the four sits out.
- Its yard starts with the first two things of its list, and may have one more every 40 s, up to seven. What you shoot down it builds again. A full purse (22 chips) ends a push: it goes home and builds.
- CARS: drives from 30 m on, its car takes about half the damage, running into you costs 3 hearts instead of 2.
- Hives, towers, garages and turrets stand three times bigger here than elsewhere (about 3 m): at their old size a full yard looked empty. Yours too.
- MISSING: no rival flies a ship. The game has no machine pilot for it, and that would be a new thing to build.

## The shield wall
- Two pylons within 14 m. It stops everybody's shots but its own side's: robots', heroes' and yours. You can walk and drive through it.
- 45 damage: cells crack and glow, drop out, it flickers and falls. 14 s later it is back. Not hit for 5 s = it mends.
- Rivals plant one across their gate, in their colour. Your own two pylons follow the same rules.

## Switches (`src/12zzzzz_bgswitch.js`)
Levers on striped stands with a mast and a lamp. Stand by one and use it, or kick it. Rivals use them too, and what they do holds for everybody.
- **THE LAKE BRIDGE** (yellow lamp, one lever on each shore by the high street): seven decks come up out of the water. For 45 s CITY to QUARRY is 251 m by car instead of 490. It shakes, then sinks; who is on it goes into the lake. The jump works only while the bridge is down.
- **THE MAIN FUSE** (pink lamp, by the Old Mother): for 20 s every shield wall and every heavy turret sleeps, everybody's, yours too, and the lamps go dark. Then it needs 40 s.
- Debug panel, DEPLOY: BRIDGE UP NOW, FUSE OUT NOW.

## Rivals who drive (`src/12zzzzz_bgdrive.js`)
- A car for each rival, in its yard: QUARRY the mammoth, WOODS the buggy, SWAMP the scout. They are the fun track's rival cars: they break, burn and blow up, and are whole again at home 4 s later.
- **When**: at least 55 m to go, the car within 34 m, nobody close to fight. It walks to it, gets in, drives there by road, gets out 13 m before the place and walks on.
- **It is a real car**: the same wheels, springs and engine as hers (12zv). `bgvStick` only holds the stick: along the road net, slower before a bend, round what stands in the way, back and round when stuck; after three tries it gets out.
- **In the car** a rival can't shoot. What hits it hits the car. The car blows up = it is thrown out and loses 2 hearts. A car at 9 m/s or more that runs into her on foot, or into another rival, costs 2 hearts. It leaves robots alone, as hers does.
- A car left somewhere stands at home again when its owner is home and nobody sees it go.
- The driver is the race's simple figure in the side's colour (one draw for all).
- Look: `JAX.battleDrive.n` (trips, arrived, stuck, blown, rams, metres).


## The match (`src/12zzzzz_bgmatch.js`, on top of 12zzx_mothergame)
- `?sb=battle` = `?sb=roads&bat=1&mom=1`; `?sb=roads&bat=1` alone = the empty map with three fighters. Card: play menu, BATTLEGROUND, VS BOTS.
- **It is the Mother match, not a copy of it** (docs/MOTHER_MODE.md): same chips, prices, wheel, stages, brain. There are now SIDES 0 to 3 instead of ours / theirs; with two sides everything is as it was. 0 is always the player of this screen, side s lives in home s.
- **Who wins:** the last Mother standing. A side whose Mother falls is out, its hero plays on without her. From 4:30 (`MTGR.heat` in `12zzzzz_bgmatch.js`, for this map only; the Mother Match keeps 5:00) all Mothers overheat, so a match always ends. "Most chips when the time runs out" is not built: overheating does that job.
- **Who goes for whom:** robots and machine heroes go for one Mother at a time (`bgmVs`): a hurt one, a near one, one that is not already everybody's. Yours go for the rival whose home you were near last. What is within 17 m is fought in any case (`MOM.pickK`).
- **How they get about:** a grid of 1 m cells for the last metres (`bgmNav`, about 0.4 s once at the start), a net of points along the roads and the footbridge for the long way (`bgmNet`, `bgmWay`). Robots and heroes both use the throwers. Heroes ride the lift.
- **The press and the power are on the Old Mother's back** (23.6 m up). The power comes every 75 s: whoever stands there 3.2 s first has it.
- Fewer robots a side than in the two-sided match (`MTGR.cap` 2 to 4 at once from the Mother, 3 pods), twice as quick on their feet.
- HUD: one plate, four bars in the four colours, the clock. End card: the four in their order, with chips.
- **Test it without playing:** `tools/battle/match.js` in a `live.mjs` (`MGM.auto = 'medium'; mtgStart('medium')`, then `bgmRun(600)`): about 2.5 times real speed, one line of state every 15 s.

## The grey build
`src/12zzzzz_bgplan.js` = every number of the map (the timing tool reads the same file). `src/12zzzzz_battle.js` = what is built from it, on the road kit and the arena's piece kit. Test buttons (stand in a home, go to a place, all rides home): the shared test menu. Console: `JAX.battle`.

A browser that stays open: `node tools/battle/live.mjs <dir>`. Real drives without a picture: `tools/battle/drive.js` (`bgDrive('truck')`, `bgJump('buggy', 0)`).

**The scale is one number: `BGP.K` = 1.3** (`&k=1.5` in the address tries another). Every place is multiplied by it; homes, houses and the giant keep their size. So the map is about 320 m across. The loop is as wide as the race track (14 m), the other roads 10.4 m. The plan picture and the times below it are the old size, K = 1.

Measured in the game at K = 1.3, by a simple autopilot, from the parked car:

| from | to the crossing, truck | to the next home clockwise, truck | the same, rambler on boost (up to 48 m/s) |
|---|---|---|---|
| CITY | 8.8 s | 24.1 s round by the crossing (the jump is the short way, not timed end to end) | 9.1 / 20.3 s |
| QUARRY | 8.9 s | 12.5 s | 8.6 / 11.7 s |
| WOODS | 8.6 s | 10.0 s | 8.4 / 7.3 s |
| SWAMP | 8.7 s | 15.3 s | 9.5 / 14.3 s |

(The truck's times to the next home were taken before its parking place moved a few metres.) At normal speed the bends hold. On full boost it runs up to 3 m off the road in the bends by the homes and comes back.

- **Ways into a home:** the front gate, the side gate (both by road), THE BREACH in the outer wall (on foot only), and whatever flies over the wall.
- **City to quarry on foot:** THE FOOTBRIDGE over the lake, 12 s bank to bank; high enough for a car to float under.
- Throwers 3.8 to 3.9 s in the air, lifts, all four breaches and side gates: walked and landed. The jump: both sides, truck, buggy and rambler, 31 to 34 m/s, 2 s in the air.
- **Three bots**, everyone for themselves, start in the homes that are not yours. In 30 s they covered 170 to 250 m each, fought, and none fell in the water. They do not drive, use the throwers on purpose, or know about homes. On / off: the test menu.
- **Handover (Dec 24):**
  - **Eleven whole matches played by themselves**, all ended with a winner. With the last code: 5:24, 5:40, 6:13 and 6:22; winners WOODS three times, CITY once. So few say little about fairness.
  - Tried by script as the player: hitting each rival Mother (your own cannot be hurt by you), buying guns, throwing a walker, a K.O. and coming back at home, losing your Mother and playing on, both end cards, PLAY AGAIN by its function.
  - `?sb=mother` (5:23) and the two-sided arena (6:54) each played one whole match after the change to sides, both won by our side.
  - **LOW, phone upright, in a match, at each home beside its ride: 116 to 129 draws, 164k to 219k triangles.** Every hero near you is 12k, and 12k more for its shadow within 16 m (`BGL.shadow`).
  - **Nine whole matches on the land of build 3301** (medium, before the BIG ones existed): 5:56 to 6:54 long. Wins CITY 2, QUARRY 3, WOODS 3, SWAMP 1; average places 2.33 / 2.67 / 2.44 / 2.56. So no home is favoured as far as nine matches can tell; CITY's five wins in a row before that were chance. By favourite: WASPS won 4 of 9 with an average place of 1.78, the others 2.56 to 2.89. That may be too strong: look at it again in the full 20 with the BIG ones in.
  - A bug worth knowing: the throwers of SWAMP and QUARRY flung their robots into their own yard wall, so CITY won the first seven matches. `bgmWatch()` in `tools/battle/match.js` shows who reaches whom.
  - **Weak:** machine heroes never drive; they walk home to buy; at the thrower's plate its ring stands right in the camera; neighbours are not equally far by car.
  - **Done with it:** no race kerbs in the southern half (woods, swamp), no grass inside the yards.
  - **For online later:** the five functions already take a side number (`mtgThrow`, `mtgBuy`, `mtgTake`, `momHurt`, `momKid`); side 0 is "me" on each screen, so a host has to turn the numbers round for the others.
**Not checked:** a real phone; real thumbs in a match; dream; the sounds; sideways; carrying the Mother; rides running into Mothers or robots; the rails (nobody has ridden one); online.
Pictures: `images/feedback/bigpush/battle/match.jpg`.

## The three plans
`images/feedback/bigpush/battle/plan.jpg` (all three, to scale, with the times). Numbers: `node tools/battle/measure.mjs`. The drawing: `node tools/battle/plan.mjs out.jpg`. The plans themselves: `tools/battle/plans.js` (metres, home = the middle of a base).

| | A THE WHEEL | **B THE KNOT** | C THE SNAIL |
|---|---|---|---|
| idea | lake, island, ring road, four causeways | one loop that crosses itself on two levels under the landmark | a hill with a moat, one road winding up it |
| road | 820 m | **1040 m** | 860 m |
| home to centre by car | 8.0 to 8.3 s | **6.8 to 7.1 s** | 12.8 to 16.7 s |
| home to a neighbour by car | 11.5 to 12.3 s | 10.0 to 10.9 s | 13.8 to 14.2 s |
| ground that sees the landmark | 96 % | 91 % | 93 % |

**Picked: B, THE KNOT.** It has the most road, the shortest way to the middle, a real crossing on two levels, and a different shortcut for each way of moving. A is as fair but plainer: every way is the same way. C is unfair by car (30 % between the best and the worst home).

These are times on paper, from before the roads were moved for the build: a path search over a 2 m grid with assumed speeds (road up to 23 m/s and less in bends, off the road 11, shallow water 9, hover 13, running 6.8, wading 5, swimming 3.8). Nobody has driven it.

## THE KNOT
- About 250 x 250 m. Four homes, each about 120 m from the middle: CITY north-west (+1 m), QUARRY north-east (+4), WOODS south-east (+3.6), SWAMP south-west (-0.4).
- One closed loop. City to woods goes over the crossing (7 m up), quarry to swamp goes under it. Each home has a gate road on to it.
- **North, THE HIGH STREET:** city to quarry through the streets, with a 42 m car jump over the lake. **South, THE BOARDWALK:** swamp to woods on planks over the marsh.
- **Water lane:** from the north lake, under the crossing, to the south marsh: hover cars and floating bikes only.
- **Rails (blades, boards)**, one along each side: TRAM WIRE, CONVEYOR, LOG FLUME, PIPELINE.
- **On foot:** each home has a thrower to the middle. The one in the woods stands nearer its home, which makes the four times equal (7.2 to 7.4 s).

## The middle: THE OLD MOTHER (my addition, Colin can say no)
A dead Mother, 32 m tall, cyan, on legs over the crossing. She belongs to nobody. It is Colin's "main hive": everybody sees her from their own home. The press and the jackpot chips sit in her belly. Under her is THE LIFT, a column of air that carries you up on to her back. It is a push and not true ball gravity, because the bots only work with flat gravity.

## The four sides
Cyan stays the enemy machines, pink stays the good side: **you are always pink on your own screen.** The three others: amber `#ffa31a`, green `#86d62a`, violet `#8f6bff`. Each corner also gets its own emblem, so nobody needs to tell colours apart. Not tested yet for colour blindness or at night.

## Order of work
1. The plan (done). 2. The grey build at `?sb=battle` (done). 3. The match (done). 4. The look, one corner at a time, once Colin has played it.

Budget: LOW, phone upright: 160 draws and 220k triangles at most.
