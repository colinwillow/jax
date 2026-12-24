# THE BATTLEGROUND (`?sb=battle`): four players, four homes, one map

Colin: "a design of a multiplayer level where we use kind of the road layout type design to start it... free-for-all, four people, everybody has one vehicle. You could drive, you can fight, it's a multi-terrain level: ups and downs, water and swamps and roads and trees... this is where the main hive is that you're trying to destroy... you can throw out robots and power-ups, drive your car around, grab the skateboard or your blades; there's jumps, there's gravity things that launch you, there's some streets."

**Where it stands:** steps 1 (the plan) and 2 (the grey build) are done: you can walk, drive, fly, swim and be thrown round it, against three bots on foot. No Mothers and no match yet.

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
- LOW, phone upright: at most 99 draws and 168k triangles alone. **With all three bots right in front of you 126 draws and 249k: over the 220k limit.** The fighters themselves are the heavy part.

**Known weak:** neighbours are not equally far by car; the two ends of the jump have ugly banks of earth; the race kerbs are everywhere, even in the swamp; the grass stands inside the yards.
**Not checked:** a real phone; evening and dream; night at the new size; the rails (nobody has ridden one); online.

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

## The match (proposal)
Last Mother standing wins, or most chips when the time runs out. Your Mother dead = you play on without one until the end. One ride per home.

## Order of work
1. The plan (done). 2. The grey build at `?sb=battle` (done). 3. The match with four Mothers and three bots, through `mtgThrow`, `mtgBuy`, `mtgTake`, `momHurt`, `momKid`; `?sb=mother` keeps working. 4. The look, one corner at a time.

Budget: LOW, phone upright: 160 draws and 220k triangles at most.
