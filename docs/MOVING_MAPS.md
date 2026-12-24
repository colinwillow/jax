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

## Asked for, not built

LONGWAVE: a bridge over 88 m, 14 m wide, between ramp lips 8.5 m up (its west jump and its lake). `len` takes any number, but two leaves of 44 m would stand as tall as a house when folded: it wants a row of its own (leaves that slide out in sections), and it must agree with that map's lever (`BGSW.up`).

## Rules

A warning of 3 to 5 s. Nobody is hurt or pushed down by a part. A car left on something too narrow creeps off by itself after a second. No camera shake, no popups. A box thinner than 0.4 m can be missed by something fast.

## THE CHANGING ONE (`?sb=roads&two=1&mom=1&chg=1`, `src/12zzzzzz_changing.js`)

The Mother Match's land, bases and rules with a new middle; the Mother Match itself is not touched. Test menu: PHASE 1 / 2 / 3 NOW.
0:00 the bridge is out. 2:00 it folds up, two hills rise in the court, the crane swings. 4:00 (or when somebody shoots one down) both towers fall and meet over the river, the hills sink to trenches.
Times: `CHMAP.at`. The parts: `chgPlan`. The robots' two ways in each phase: `chgLanes`; they and the arrows on the ground change with it.

### Is it fair? (Dec 24, matches played by the machine, both heroes at medium, 20 a series)

| map | side 1 won | what was changed before it |
|---|---|---|
| changing | 10 | first cut: two of three squads over the court in every phase |
| changing | 16 | two of three squads over the best way of the phase |
| changing | 13 | the crane swings there and back, stones on both banks |
| changing | 16 | the land an exact mirror (0 of 6660 points differ) |
| **Mother Match, not touched** | **16** | the control |

So it does NOT pass "no side over 60 %", and neither does the Mother Match itself. The lean goes with the side's NUMBER, not with the bank: side 1's robots do about 14 % more to the other Mother (159 against 140 a match) with equal chips, pods and K.O.s. Not found: why. Places that treat own and foe differently: `12zzx_hiveball.js:54` (a pod of ours settles after .3 s, theirs .5), the gun crowns' aim (`12zzx_mothergame.js`, `HBKIND.gun.live`), `swmPlan` in `12zzx_swarm.js` (who has no target). A fix belongs there and changes the Mother Match too. Until then a win count cannot prove a map fair here: compare it with the control.
