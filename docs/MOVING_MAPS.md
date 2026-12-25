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

The Mother Match's land, bases and rules with a new middle; the Mother Match itself is not touched. Test menu: PHASE 1 / 2 / 3 NOW, THE END NOW. **In the menu since Dec 24:** MOTHER MATCH > MAP > THE SHIFTYARD, alone, online and with friends (room letter C, map id `shift`; the name is a working name).
0:00 the bridge is out. 2:00 it folds up, two hills rise in the court, the crane swings. 4:00 (or when somebody shoots one down) both towers fall and meet over the river, the hills sink to trenches.
Times: `CHMAP.at`. The parts: `chgPlan`. The robots' two ways in each phase: `chgLanes`; they and the arrows on the ground change with it.

### Is it fair? Yes (Dec 24)
192 matches of two machines at medium (48 + 96 + 48, the last 48 on the merged code just before shipping; banks changed every second match): side 0 won 95, side 1 won 97 (49.5 %). The series alone: 29 : 19, 44 : 52, 22 : 26. South bank 79 of the first 144; in the last 48 the banks were 28 : 20. Robots' harm even (2 +- 10). A match 431 s.
`PAGES=4 node tools/fair.mjs <out.json> 48 'sb=roads&two=1&mom=1&chg=1'`, about 25 minutes. Why it leaned before: docs/MOTHER_MODE.md "Fair".

## The end of a match (BUILD 3)
| clock | what |
|---|---|
| 5:30 | the horn; the yards' lamps flash, both front walls strain, THE WALLS COME DOWN |
| 5:34 | the court's two floors sink away (k -1.5: open pits, the water in them stands), the gate goes down, both front walls of both yards fold outwards |
| 5:37.4 | open: phase 3, the robots' lanes lead straight in over the boards |

`CHMAP.at[2]` = 334 (the warning is 4 s of it). The walls: `MVK.yardwall` (`12zzzzzz_moving2`), ids `yard0`, `yard1`; the base is built without its front there (`TS.P.base.front`), THE YARD's is untouched. Button THE END NOW.
- **Nobody jumps any more:** `MVO` = the most a part may move a body: 11 to 24 m/s to the side, 13 up; it keeps the speed it got. Under the falling tower at most .49 m a frame (was 1.8), and she ends free, never inside.
- `mvBoxes`: a fall inside a box's edge does not lift her on top of it. `TS.still`: no river pull in the pits (it took her through the wall).
- **Felt from up on it:** a floor going down breaks loose (`chgDrop`, table `CHGJ`): one hard jolt at 4:00, three at the end, each a thud with dust out of all edges; chips on it slide 1.3 m and robots are thrown off their step, towards the river on both banks. Low lamps let into the rims flash in turn (`rimlamps`). The drop is read from the clock alone. She goes down with it, never inside it, at most .05 m a frame. Picture: `build4_floor_jolt.jpg`.
- `TS.bare`: bare earth where the walls land, or grass grows through the boards.

## Two phones
`16r_netthings.js` carries it: the clock is the owner's, so the plan runs alike; levers, damage and a late one's state go too. Measured (75 ms, 3 % lost, no picture drawn): same phase, health, robots, winner and end; parts at most .08 of a move apart, the guest .1 to .2 s behind.

## Budget
Phone upright, LOW, six cameras in each of the four phases, up to 25 robots: at most 107 draws, 179k triangles (limit 160 / 220k).

## HANDOVER (Dec 25)
Done: the kit of moving parts, THE SHIFTYARD (192 matches 95 : 97), its place in the menu and online, floors that jolt loose. Next to it: the EMP stops robots (docs/GRENADES.md), ONLINE looks for the picked map first (docs/ONLINE_BATTLE.md), BATTLEGROUND's side number mended (docs/BATTLEGROUND.md).
First thing to look at, on a real phone: how the horn, the thuds and the jolt sound and feel; two phones that pick different maps. After the jolts went in only 4 whole matches were played on it, not a new series; the drawing cost of the rim lamps was not counted.

## Known weak, not checked
- A real phone; sound (groan, horn, landing are synth) by ear; cars and rockets on the walls that fold; hero bots on a moving part, watched.
- Who stands in a pit when the end comes has to jump out.
- The ground as it is walked on is not a perfect mirror: its grid (`RDK.gs` 2.5 m) starts at the roads' box, not on the river's middle, so heights differ by up to .3 m, .6 near the towers. No measurable effect. To mend: in `rdTerrainG` (12z_roads) shift `z0` so that `O.z` lies on a node, for this map only.
- **The truck** was not carried by any moving part and crept off it: its middle stands 1.43 m over its wheels, the kit counted up to 1.4 m as standing. Fixed in `mvTall` (LONGWAVE build 5).
- `next` of the crane (its RUN button) turns on in one direction; the plan swings there and back.

Pictures: `images/feedback/moving/`: `changing_plan.jpg`, `build1_bridge.jpg`, `build1_floor.jpg`, `build2_tower.jpg`, `build2_crane.jpg`, `build3_end.jpg`, `build3_lights.jpg`, `build3_strip.jpg` (her own camera: horn, walls, open; court; day, then night).
Tests of a part (stand under it, ride it, park a car on it): `?sb=moving&still=1`, then in the page `mvFire('wall', 1, 0)`, `mvtCar(x, z)`, `mvtRobots(4)`, `update(1/60)` in a loop, and look at `mvSolid(x, y, z, -.05)` for "inside a part". In the arena: `JAX.changing.go(seconds)` puts the match clock there.
