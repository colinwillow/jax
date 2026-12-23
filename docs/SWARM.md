# THE SWARM: the thrown robots' brains, their orders, the battleground

`src/12zzx_swarm.js` (brains, bolts), `src/12zzx_swarmcmd.js` (giving orders, the marks), `src/12zzx_swarmground.js` (the sandbox). Try it: DEV list > MECHANICS > ROBOT BATTLEGROUND (`?sb=swarm`, floats alone).
The bodies stay where they were: 12zzx_hiveball asks `swmBird`, 12zzx_hivewalker asks `swmWalk` / `swmStep`, once a frame. No answer = they do what they always did.

## Who has a brain
A UNIT is a little walker, or one flyer PLACE of a hive (3) or a wasp tower (4). Outside the sandbox a unit without an order behaves exactly as before.
A flyer rebuilt in a place keeps that place's order. DEBUG > DEPLOY > SWARM ORDERS turns all brains off.

## The orders (`swmOrder(units, 'attack' | 'defend' | 'follow', { at, tg })`, `swmAll(order)`)
- ATTACK: they wait at the rally place until three are there (or 10 s), then go out as a squad; the front ones slow down for the last. At their range (walker 5.8 m, flyer 3.9 m) they
  circle: walkers on an arc, flyers all round. Up to 4 share a target, then the next one is chosen; hurt targets first.
- DEFEND: a loose ring round `at`, else the base, else its own hive. Meets what comes within 15 / 18 m of the PLACE and never goes farther than 10 / 13 m from it.
- FOLLOW: with her, shoots what comes within 13 m, never farther than 7 m from her.
- In all three, under 36 % = RETREAT: faster, smoke behind it, flyers low and weaving; to the nearest hive or base, 3.3 s of repair with sparks, then back to its order.
- `at` = a place to hold, `tg` = one enemy first (an aim candidate).
Finding the way (12zzx_swarmnav, `JAX.swarmnav`): one walking grid per arena, both sides, robots and dummies alike. Cells of .5 m, two floors each, read once from the solids (`navArena(min, max, seeds)`: about .3 s on the test
computer); only ground that can be reached on foot from the seeds (the two bases) counts, so kerbs, wall tops and roofs do not. Each walker asks `navWay` about six times a second: a straight line when it is clear, else a path (A*, at most
two a frame), and one going the same way shares it. A step is .3 m; a path may jump DOWN up to 2.6 m, never up. Something solid that comes or goes calls `navPatch` (hives do by themselves). No arena = the old feelers (`swmSteer`).
A hop on the jet is now only the way out when there is no path at all, or it has been stuck for four looks. `SWMK` has every number.

## Giving orders (`JAX.swarmcmd`)
- THE BUTTON shows only while she owns thrown robots (its number = how many are out). Tap = ATTACK / DEFEND / FOLLOW for all. Hold it, or tap it again = THE COMMAND VIEW. The HUD solver places it.
- THE COMMAND VIEW: the world at 14 % speed (not online), the camera up behind the squad. Tap robots (34 px round a finger) or draw a loop, then an order; or a spot (they hold it), or
  an enemy (they go for that one first). Two fingers move and zoom. No robot picked = the order is for all; a spot or an enemy needs a pick. DONE = out. Riding: the menu works, the view does not.
- THE PAD: docs/GAMEPAD.md (D-pad DOWN held).
- THE MARKS: a plate over each ordered robot, in the scene: orange blade = attack, yellow shield = defend, lime heart = follow. One draw a kind; bigger in the command view. Picked = a cage
  of corners. A pin shows where they were sent.
- After an "all" order new robots get that order too, until none are left. A flyer rebuilt in a place keeps that place's order; a rebuilt walker takes the order of the last one lost.

## The battleground
Her base at z -32, theirs at +32; ridge in the middle (1 m), ledge on one side (2.2 m, a ramp), cover, two lane walls. Buttons: RESET (dummies, both bases, their hive, all robots
whole, the start squad of 4 walkers + hive + wasp tower), DUMMIES: STAND / MOVE / FIGHT BACK, HOW MANY 4 / 8 / 12, AUTO RESET (dummies 2-5 s, bases 10 s, their hive 9 s, a lost robot
every 5 s; off = what is gone stays gone until RESET). Her throwables are refilled. In FIGHT BACK the dummies hunt the nearest robot, then walk on her base; their flyers raid too.
The dummies are instanced (5 draws for all); a beaten one is the same parts flying apart. The base has 160, theirs 90; a base that is down repairs nobody.

## Cost (LOW, upright, 4 walkers + 7 flyers + 3 enemy flyers + 8 dummies)
At most 90 draws, 159k triangles in play, 92 / 166k in the command view with all picked (budget 160 / 220k). Brains about 0.1 ms a frame, brains + bodies + dummies about 0.55 ms, on the test computer's processor; not measured on a phone.

## Online (not built)
Every order goes through `swmOrder`: send that call (unit ids, order, place) to the owner's phone. Brains run only on the owner's phone; others see walkers through the messages that exist
(docs/HIVE_BALL.md), but not flyers' fights or bolts: those need one more message.

## Tools
`node tools/swarm.mjs <out> sim,fightback,defend,follow,cycle,dummy,base,wide,look,cost,orders,marks,pad,nav` (one boot, about 70 s, then 5-70 s each).

## Weak / open
- The builder robot (12zzx_hivebuilder) takes no orders: it has its own work.
- The marks are fixed to the robot, so from its side they are thin.
- The pad was tested with a faked pad only; the view's slow motion touches the whole world, her too.
- A goal that lies inside a wall's shadow (a ring place behind cover) leaves one walker standing beside it: it waits, it does not hop.
- The big two-legged walker (05zn) and the drone (05zm) have no brain here: only the hive family does.
- Outside the sandbox there is no base to guard: DEFEND without a place means its own hive, or where she stood.

The wasps themselves, theirs and the tower's: docs/WASPS.md
