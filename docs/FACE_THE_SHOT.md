# She faces the shot (on foot, and in the air on skates)

Two of Colin's notes (NEXT_NOTES 4 and 5), builds 2893 and BUILDNO.

## 1. On foot: `src/08a_faceshot.js`
While she shoots, her hips and chest face the shot and her legs run the way she travels: forward, sideways, backwards. After the last shot she stays on it for a beat, then makes one eased turn into the run. Pad, mouse and touch, and rolling on skates (`S.strafe` in 05z).

- **Heading**: still written in one place, the facing block of `10_update`. 08a only gives it numbers: `faceHold` (the beat), `faceOut` (the turn back), `shotDir` (where a shot goes). `tpsSnap` (09) no longer writes `P.yaw`.
- **First shot**: if the aim is behind her, `P.fireOK` holds it (.2 s at most) until she faces it. A quick tap is kept.
- **Legs**: `legDir` picks one of two families, AHEAD (run + strafe clips) or BACK (backpedal). Never both: the Mixamo strafes turn the hips 77 degrees, and mixed with the backpedal the feet cancelled out (6.5 m/s of slip). `legWarp` turns the hips onto the travel, the spine back, stretches the backpedal's step (two-bone IK) and picks the swinging foot up.
- **Numbers**: `SHOTF.hold` .5 s (`holdTube` .9), `inRate` 22, `maxW` 26 rad/s, `outT` .22 s. `LEGW.inA / outA` 115 / 94 degrees (the dead band), `nat` 1.9 m a cycle, `maxS` 1.4, `pick` .13 m.
- **Measured** (cyanbase, cyanb, bunny, kuro): 180 degrees onto the shot in about .13 s, back in about .4 s. Slip toward the camera 4.7-6.7 -> 1.1-3.0 m/s.

## 2. Skates in the air: `src/05zu_airstand.js`
Flipping, then the jetpack or a shot: she comes upright the short way round, feet down; for a shot she faces it, for the jetpack she keeps her heading.

- `airStand` runs first in `bladeAir` and owns `S.bq` while `S.sdOn`. It is one spring on her turn that starts at the spin she already has. Past 150 degrees with the spin still on, it goes on round instead of back.
- **A double-jump tap also lights the jets** for a few frames. So that press counts as the jetpack only after `AIRSTAND.djT` .28 s; any other press after `jetT` .05 s. Without this the double-jump flip dies.
- A flick or a double jump during it plays its one turn, then she is upright again. Afterwards a stick that is still held must be let go or moved first (`S.rotOK`, as at a take-off), so taps do not flip her between shots.
- The FORWARD boost (`BOOST2.on`) is left alone: her nose steers it.
- **Numbers**: `k` 9, `w` 15 rad/s, `a` 30. Upright in about .3 s, at most 14 degrees a frame at 60 fps.
- `P.yaw` at the top of `bladeStep` has already been moved toward the stick by 10: use `S.airYw`.

## Switches (perf, PLAYER & MOVES)
FACE THE SHOT ON / OFF (`jax.shotface`), STAYS ON IT AFTER A SHOT (`jax.shothold`), SKATES IN THE AIR (`jax.airstand`).

## Tried and dropped
Blending backpedal and strafe clips by angle (the feet cancel). A turn onto the shot in one frame (a pop). Straightening from the first frame of the jets (ate the double jump).

## Still open
- Never tried on a real phone or pad. Ink, water and grenades not looked at on foot.
- Strafing right, pistols point 9-19 degrees to the side and sit high, as before this work.
- In the air the first shot can leave while she is still coming upright.
- The turn onto the shot is 50 degrees a frame at 30 fps.

## Test
`node tools/faceshot.mjs [--char=cyanb]` (about 2 min). Pictures: `images/feedback/onfoot2/`.
