# THE HELPER ROBOTS (one at a time, with the hive kit)

Files: `src/12zzx_rb0_robots.js` (what they share), one file per robot: `12zzx_rb1_gunner.js`, `12zzx_rb2_scout.js`, `12zzx_rb3_shielder.js`, `12zzx_rb4_manylegs.js` (what every robot with more than two legs shares), `12zzx_rb5_minedog.js`. The kit itself is in docs/HIVE_BALL.md, orders and fights in docs/SWARM.md.
The first half of every file (above `//@GAME`) is the model and its folding only: `tools/hive/view.mjs` draws it without the game.

## The robots
| | GUNNER | SCOUT |
|---|---|---|
| cube | crown | gear |
| is | two legs, big feet, twin barrels | one eye, two side thrusters |
| walks | IK legs, planted feet, stomps | flies: leans, jets swing against it |
| fights | volleys of 4 double shots, recoil through the body, brass | a small bolt out of its eye |
| alone | looks, shifts its weight, flexes, shakes | LOOKS for things (below) |
| hp | 45 | 22 |
| triangles near / far | 9,728 / 2,944 | 6,704 / 2,604 |

**The Scout's looking** (`rbScan`): every .45 s: an enemy within 22 m that she can't see (behind her, behind a wall) first, then any enemy, then loot within 15 m (drops, cores, greens) it has not shown yet. It flies a little way there, looks at the thing, looks back at her, looks again (chirps). Over the thing hangs an inked arrowhead, seen through walls: cyan = enemy (9 s), gold = loot. A pinned enemy takes x1.5 from every robot's bolt (`rbMarked`, asked by `swmLand`). It keeps out of her body and out of the line camera to her.
Moods: `RBMOOD` (upper lid, lower lid, brow tilt, brow height, pupil). All numbers: `RBSX`.

**The shield carrier** (`shielder`, 6,512 / 2,428 triangles, hp 60, never shoots): its cube IS its wall, folded. `R.wq` 0..1 opens it: the middle plate goes to the ground, the side plates swing round on its edges, outer plates slide out of them, upper plates rise: 1.7 m wide, 1.0 m high, 11 plates, none changes size. `rbShieldPost` says where it stands: with her / FOLLOW between her and the enemy, DEFEND between the place and the enemy, ATTACK in front of the enemy; it folds up when she is 4.4 m away, the enemy is gone 1.8 s or has gone round it. The wall stops the mechs' balls, the wisps, the big robot's bolts (`rbWallTick`), bot bullets (`K.hit` in `hvbAt`) and the other side's swarm bolts (`rbBlock`); her own shots go through. A hit on the wall costs .22 of its damage (`RBWX`). It does not stop people walking.

**Many legs** (`12zzx_rb4_manylegs.js`): `rbPods` = the legs (each has its own hip, lengths, place on the ground, folded foot, which way its knee points; `l.air` + `l.ak` hold a foot up, `l.off` = that leg is gone), `rbTrot` = the walk (a cycle with a place in it for each leg: `gt.walk`, `gt.run` from the speed `gt.at` on), `rbTrotShow` = the same on the spot. `l.hx` is signed (left +, right -).

**The mine dog** (`minedog`, 10,368 / 4,424 triangles, hp 34, 4.5 m/s): folded, the plate with the X is its front; it runs down like a garage door and ends under the belly, the head goes up, the tail with the lamp swings out. It trots, gallops (flight phase, ears on springs), and when it stands: sits, scratches its ear, sniffs, barks, bows, shakes itself, wags its tail at her. An enemy within `RBDX.see` 9 m: `rbDogPost` sends it at full speed, at 2 m it crouches (`fuse` .62 s, lamp and beeps faster and faster), jumps, and the mine goes off: `explode` + `RBDX.dmg` on its target. It is used up. Only one dog at a time goes for the same enemy's last two metres. Shot down on the run: the mine goes off there. Its blast does not hurt her other machines (`RBDX.safe`, asked in the hive ball's `explode`).

**The little walker** (second pass, `12zzx_hivewalker.js`): a real round dome (`ball`), its hatch and cheeks are pieces of a ball (`shell`) that lie on it, slimmer legs, yellow eyes (`R.warm`: a player's own style gives its second colour, foes stay cyan). Bones and folding as before; 6,408 / 2,704 triangles.

## A new robot
1. New file `12zzx_rbN_name.js`, in `src/PARTS.txt` AND `index.html`. Model: `rbRig(kind, D, Z, E)`, geometry with `HVKit`, keys with `dpT`, pose on top in `R.onPose` (must call `hvPoseAll`).
2. `RBMAKE.name = make` for the viewer. `node tools/hive/view.mjs shots.json out.png cols`.
3. After `//@GAME`: `rbAdd({ k, a, n, make, Z, r, h, hp, spd, live | gait, shoot, sw, ev, show, moves, icon })` = the kind row, the throwable, its icon and its showroom row (`robot-<k>`).

What the kit got for this (all optional, the old kinds don't use it): sticker cells `m0..m3`, swatches `warm glass white hot`, `loft()`, `ball()`, `R.legPose`, `R.lmap`, `R.feet`. In the ball / walker / swarm files: `K.hp, K.spd, K.fire, K.gait, K.shoot, K.live, K.sw, K.post` (where to stand), `K.hit`, `K.armor, B.alt`; the net message `hvm` also carries the wall (`w`) and its heading (`y`). The atlas is 1280 high, on LOW still 512 x 512.
`hvwUnder`: a walker no longer jet-hops on the spot under a tall or flying enemy (the little walker too).

## See it
`?sb=showroom&piece=robot-gunner`, `?sb=showroom&piece=robot-scout`, `?sb=showroom&piece=robot-shielder`, `?sb=showroom&piece=robot-minedog`; `?sb=hiveball` to throw one; `?sb=swarm` for orders. In the game: among the throwables.
Pictures: `images/feedback/bigpush/robots/`.

## Open
- Not checked: online with two players, DREAM, a real phone, a gamepad.
- Next, sheets are drawn (`images/reference/bigpush/robots/helpers_two.webp`, `enemies.webp`): repair crab, jammer; cyan crawler and the slow brute.

## Handover, Dec 24 2026 (paused after the mine dog, build 2973)
- Her helper robot (the one she calls from her hand) is a puck that unfolds: docs/HELPER_ROBOT.md.
**Next, in this order:** repair crab, jammer (both in `images/reference/bigpush/robots/helpers_two.webp`), then the enemies' cyan crawler and the slow brute that comes apart leg by leg (`enemies.webp`, `foeOnly`, docs/WRECKS.md; `l.off` in `rbPods` is there for lost legs, never used yet).

**Repair crab: no code yet, only this plan.** Files: `12zzx_rb6_repaircrab.js`.
- Shape: a toolbox with a handle on top. Its two side plates hang down over the folded legs (clean cube sides) and swing up into the eaves of a wide shell; two eyes on stalks rise out of the front; gear mark `m2` on the front plate.
- Legs: six, `rbPods` + `rbTrot`, knees pointing up, in two groups of three.
- Arms: two links to a hand whose place and turn are given in the body's space (solved like a leg). Left a big wrench, folded flat on the back; right a small claw with a welding tip, folded on top.
- Acts: goes to the most damaged of her own machines near it, welds (sparks, wrench taps), about 5 % of its health a second (a first guess; the pods' repair arm, `12zzx_podarm.js`, already heals in place: compare them). Hangs back in a fight, hits what comes within 1.6 m with the wrench. Walks sideways.

**Not checked, all robots:** online, DREAM, a real phone, a gamepad, robots retreating, a full fight in the city.
**Not checked, shield carrier:** the wall opening on ATTACK or DEFEND, bot bullets, the other side's swarm bolts.
**Not checked, mine dog:** the showroom after the last fix to its legs, the merged build beyond check.sh, DEFEND against a real enemy, shot down on the run, its blast on the big mech after `RBDX.dmg` went from 22 to 30 (before: about 27 of 200 a dog).
**Not checked, little walker:** its new look in the showroom.

**Showroom review of the first two (from the showroom check, upright, LOW, DREAM, standing only: no errors, 2 draws each), not acted on yet:**
- Scout: the thruster flames are flat pink drips with a hard edge: two or three crossed ragged tongues that flicker, or only hot nozzles with a few sparks.
- Scout: no face at phone size: one big dark lens with a lit rim.
- Gunner: nearly all one pink: some bare dark metal and worn edges on the shins and shoulders.

The wasps are not on this list: the hives worker makes them.
