# THE BATTLEGROUND (`?sb=battle`): four players, four homes, one map

Colin: "a design of a multiplayer level where we use kind of the road layout type design to start it... free-for-all, four people, everybody has one vehicle. You could drive, you can fight, it's a multi-terrain level: ups and downs, water and swamps and roads and trees... this is where the main hive is that you're trying to destroy... you can throw out robots and power-ups, drive your car around, grab the skateboard or your blades; there's jumps, there's gravity things that launch you, there's some streets."

**Where it stands:** steps 1 (the plan) and 2 (the grey build) are done: you can walk, drive, fly, swim and be thrown round it alone. No Mothers, no bots, no match yet.

## The grey build
`src/12zzzzz_bgplan.js` = every number of the map (the timing tool reads the same file). `src/12zzzzz_battle.js` = what is built from it, on the road kit and the arena's piece kit. Test buttons (stand in a home, go to a place, all rides home): the shared test menu. Console: `JAX.battle`.

A browser that stays open: `node tools/battle/live.mjs <dir>`. Real drives without a picture: `tools/battle/drive.js` (`bgDrive('truck')`, `bgJump('buggy', 0)`).

Measured in the game, by a simple autopilot in the truck, from the parked car:

| from | to the crossing | to the next home, clockwise |
|---|---|---|
| CITY | 8.2 s | 20.3 s round by the crossing; the jump is the short way, not timed end to end |
| QUARRY | 7.9 s | 10.8 s |
| WOODS | 8.1 s | 8.6 s |
| SWAMP | 8.3 s | 13.2 s |

- The four throwers land on their spot after 3.3 to 3.4 s; both lifts put her on the giant's back; deep water floats her; roofs, both road levels and the giant's back hold her.
- The jump: 2.0 s in the air, about 11 m high, lands on the road from both sides at 32 m/s.
- `tools/roadthrow.mjs battle`: all 15 spots hold whatever is thrown or fired at them.
- LOW, phone upright: at most 107 draws and 182k triangles in the views measured, day and night.

**Known weak:** neighbours are not equally far by car (8.6 to 13.2 s); the two ends of the jump have ugly banks of earth; the race kerbs are everywhere, even in the swamp; the grass stands inside the yards; the giant is dark at night but for her lamps.
**Not checked:** a real phone; evening and dream; the rails (they are in, nobody has ridden one); bots walking here; online.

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
- **Weak on paper:** city to quarry on foot is slower than the other sides, because the lake is in the way.

## The middle: THE OLD MOTHER (my addition, Colin can say no)
A dead Mother, 32 m tall, cyan, on legs over the crossing. She belongs to nobody. It is Colin's "main hive": everybody sees her from their own home. The press and the jackpot chips sit in her belly. Under her is THE LIFT, a column of air that carries you up on to her back. It is a push and not true ball gravity, because the bots only work with flat gravity.

## The four sides
Cyan stays the enemy machines, pink stays the good side: **you are always pink on your own screen.** The three others: amber `#ffa31a`, green `#86d62a`, violet `#8f6bff`. Each corner also gets its own emblem, so nobody needs to tell colours apart. Not tested yet for colour blindness or at night.

## The match (proposal)
Last Mother standing wins, or most chips when the time runs out. Your Mother dead = you play on without one until the end. One ride per home.

## Order of work
1. The plan (done). 2. The grey build at `?sb=battle` (done). 3. The match with four Mothers and three bots, through `mtgThrow`, `mtgBuy`, `mtgTake`, `momHurt`, `momKid`; `?sb=mother` keeps working. 4. The look, one corner at a time.

Budget: LOW, phone upright: 160 draws and 220k triangles at most.
