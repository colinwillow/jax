# BIG MOVING MAP PARTS: the shared kit

Try them: `?sb=moving` (DEV PLACES, MECHANICS, MOVING PARTS). Test menu: "RUN: ..." for each part, robots over, a car. `&still=1` = nothing moves by itself.
The kit: `src/12zzzzzz_moving.js` (bridge, floor section), `src/12zzzzzz_moving2.js` (tower, crane). The test place: `src/12zzzzzz_movingtest.js`. The plan of THE CHANGING ONE: `images/feedback/moving/changing_plan.jpg`.

## Put one in your map

```js
MOV.clock = () => MGM.t;                                   // your MATCH clock in seconds, once. In an online match: the host's clock
mvAdd('bridge',  { id: 'mid', x, y, z, yaw, len: 18, w: 6, plan: [[120, 0], [240, 1]] });   // world metres, y = the ground
mvAdd('section', { id: 'hill', x, y, z, yaw, w: 8, len: 6, ramp: 6, h: 2.8, d: 2.2, plan: [[120, 1], [240, -1]] });

mvAdd('tower',   { id: 't0', x, y, z, yaw, h: 12.4, link: 't1', plan: [[240, 1]] });       // falls along its own +z
mvAdd('crane',   { id: 'crane', x, y, z, R: 20.6, plan: [[120, .5], ...mvEvery(135, 1800, 13, i => 1.5 + i)] });
```

`plan` = [second the MOVE starts, where it goes]. The warning runs before it by itself. Something that repeats: `mvEvery(from, to, step, [0, 1])`.
A lever or a button: `mvFire('mid', 0)`. That is an EVENT: the move starts after the warning. A new match: `mvClear()`. Take one away: `mvDrop(P)`.

| part | k | needs |
|---|---|---|
| `bridge` | 1 = out, 0 = folded up, two walls | a gap of `len` along its own z |
| `section` | 0 = flat, 1 = hill, -1 = pit; `ramp: 0` = a wall | a hole in the ground: (w + 1.1) x (len + 2 ramp + 1), 0.8 m deeper than `d`. On a ROAD, only 0 and 1: `rim: false, flat: true` = no hole, no posts, the lamps lie in it (FUN TRACK, 15u_racemoves) |
| `tower` | 0 = stands, 1 = lies along its own +z, its back is the way. Once a match: 60 hp, shots and blasts bring it down, else its plan. `link` = the id of a second tower that falls with it | its foot at y; its back ends 0.2 above y (over flat land it lies half sunk: step on from any side) |
| `crane` | one step of k = half a turn; at x.5 both platforms hang low at the two ends of its own z, between them they lift 3.4 m | a clear circle of R + 4; a pier at each end from R + `pl` / 2 + 0.3 on |

## Online

Where a part is follows from the clock and the events only, so send almost nothing: set `MOV.send = e => ...` and give what arrives to `mvHear(e)` (it refuses what cannot be true). Late joiner: `mvState()` on the host, `mvLoad(state)` there, and the host's clock.
A clock that jumps more than 0.4 s puts the parts straight in place and lifts whoever is inside one.

## A new kind of part = one row of `MVK`

`{ warn, go (seconds for a step of 1), k0, range: [poses], keys, build(P, C, o), pose(P, k), show(P), onwarn(P), ongo(P), onend(P) }`
- `build`: draw into nodes (`C.node(name, [x, y, z], parent)`, the arena's builders `tsB`, `tsT`, `tsBeam`, its paint) and hang the solid boxes on them: `P.slab(node, x0, x1, y0, y1, z0, z1, { deck: 1 })`. What stands still goes into the node `base` (`C.k`). The whole part is one draw, its lamps a second.
- `pose`: set the nodes from k. **Only from k**: no `dt`, no `Math.random`, nothing kept from the last frame, or two phones differ.
- The kit does the rest: walking, wheels, robots' ways, throws, shots, carrying, pushing out, sliding off what is too steep.

## A part of one map only

`MVK.swing` (`src/12zzzzzz_lwswing.js`): LONGWAVE's turning bridge, 88 m on a drum, k 1 = north-south, 0 = west-east. It shows how to write a part of your own that also switches launch pads (`P.off` on a pad, `LPAD.keep`) and the robots' and cars' nets. docs/LONGWAVE.md, BUILD 5. Still without a moving bridge: LONGWAVE's west jump.

## Rules

A warning of 3 to 5 s. Nobody is hurt or pushed down by a part. A car left on something too narrow creeps off by itself after a second. No camera shake, no popups. A box thinner than 0.4 m can be missed by something fast.

## THE CHANGING ONE (`?sb=roads&two=1&mom=1&chg=1`, `src/12zzzzzz_changing.js`)

The Mother Match's land, bases and rules with a new middle; the Mother Match itself is not touched. Test menu: PHASE 1 / 2 / 3 NOW.
0:00 the bridge is out. 2:00 it folds up, two hills rise in the court, the crane swings. 4:00 (or when somebody shoots one down) both towers fall and meet over the river, the hills sink to trenches.
Times: `CHMAP.at`. The parts: `chgPlan`. The robots' two ways in each phase: `chgLanes`; they and the arrows on the ground change with it.

### Is it fair?
The lean of 16 to 4 for side 1 was in the shared rules, not in the map: found and mended, see docs/MOTHER_MODE.md "Fair: one rule for every side". How to measure: `PAGES=4 node tools/fair.mjs <out.json> 48 'sb=roads&two=1&mom=1&chg=1'`.
This map's land is an exact mirror since build 3372 (0 of 6660 points differ).

## The end of a match: approved, NOT built

Approved by the orchestrator (Dec 24) for the changing map only. At 5:30 the horn sounds, the court's two floors sink away and the front wall of both Mothers' yards folds down, so the shortest way leads straight in. Overheating from 5:00 (`MTGR.heat`) ends every match already; this makes the end something you see. In the last series 18 of 20 matches lasted to 5:30; all 80 ended between 4:23 and 7:34.
How: a fourth time in `CHMAP.at`, a `[330, ...]` step for `hill` in `chgPlan` (deeper than k -1: a new pose in `section`), a new row or a `section` with `ramp: 0` for the yard walls (the base is `TS.P.base`, shared with the Mother Match: replace its wall in the changing map only), a fourth pair in `chgLanes`, `chgPhase`.

## Known weak

- **The truck** was not carried by any moving part and crept off it: its middle stands 1.43 m over its wheels, the kit counted up to 1.4 m as standing. Fixed in `mvTall` (LONGWAVE build 5).
- **The shove under the falling tower.** Who stands right under it when it lands is moved up to 1.8 m in one frame (tested at z 20, 16, 11 and on the middle; nobody ended inside it or under the ground). From `mvOut` in `src/12zzzzzz_moving.js:84`: up to .8 s it pushes 14, then 34 m/s, after that all the way at once; and near the top it lifts at once. To try: let the tower's tip push sideways already from the last third of its fall, or spread the last step over 5 or 6 frames.
- The court still carries over half the robots in every phase (the best way: bridge 45 %, towers 32 %).
- The groan and the horn are made by the synth. A phone has not heard them.
- `next` of the crane (its RUN button) turns on in one direction; the plan swings there and back.

## Left for BUILD 3 (not started)

1. The look: junky, painted, on brand (acid green, hot pink, cyan on near-black violet, ink, rust); BUILD 1's parts too. Keep the option `flat: true` of a section (lamps flat in the corners; FUN TRACK uses it, `src/15u_racemoves.js`). It is not the row field `flat` of the tower (`P.K.flat`, its time of falling).
2. Sound by ear: groan, horn, landing. No metal tink.
3. Day, evening, night, dream (dream is the default): pictures of each phase. So far only DAY and DREAM were looked at.
4. Two browsers side by side: `node tools/netplay.mjs <dir> <n> '<query>'`. `MOV.send` / `mvHear` / `mvState` are ready, but nothing calls them in an online match yet, and damage to a tower (`{ i, d }`) is sent and not yet taken in by `mvHear`.
5. The phone budget again after the look: upright, LOW, 24 robots it was at most 111 draws / 195k triangles from five fixed cameras (limit 160 / 220k), before the land was mirrored.
6. Not checked: a real phone; rockets and mines on the parts; walking and driving over the parts since the land was mirrored; bot heroes on a moving part, watched.
7. The menu: OFF until the orchestrator says so. Then `src/17a_onemenu.js`, row `mother`, a `maps:` list (docs/MENU_FLOW.md "A new mode"): `[['yard', 'THE YARD', 'short line', 'sb=roads&two=1&mom=1'], ['<id>', '<NAME>', 'short line', 'sb=roads&two=1&mom=1&chg=1']]`; ONLINE BATTLES works in the same row (its letter M).

Pictures: `images/feedback/moving/`: `changing_plan.jpg`, `build1_bridge.jpg`, `build1_floor.jpg`, `build2_tower.jpg`, `build2_crane.jpg`.
Tests of a part (stand under it, ride it, park a car on it): `?sb=moving&still=1`, then in the page `mvFire('wall', 1, 0)`, `mvtCar(x, z)`, `mvtRobots(4)`, `update(1/60)` in a loop, and look at `mvSolid(x, y, z, -.05)` for "inside a part". In the arena: `JAX.changing.go(seconds)` puts the match clock there.
