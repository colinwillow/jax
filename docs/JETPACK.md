# The jetpack

Colin, Dec 24: "You should design a jetpack, more like a cyberpunk retro one, again one that folds out of your actual body. So you get the jetpack power-up and your little back thing folds into a little jetpack with little stub wings. Again, based on some of the folding robots."

- Code: `src/12zzs_jetpack.js` (shape, pose, paint, game). Material and builder: the boards' kit (`src/05zv_boardkit.js`), so no new shader program.
- Paint: `textures/characters/jetpack_plates.webp`, 512, 4 x 4 cells, painted with `tools/paint_sheet.sh`. The code only lays her two colours over the white cells and the third over the flame licks.
- Flying itself (thrust 40, cap 8.5 m/s, 5 s of fuel) is still in `09_combat.js` / `10_update.js` and was not touched.
- Switch: debug panel, PLAYER & MOVES, `JETPACK: NEW / OLD`. Test buttons (fold out, fold in, slow motion, full tank): the shared test menu, with `?jp=1` or in any sandbox (`?sb=`).

## How it works
- **Pack space**: centimetres, 0 = the middle of her back unit, x = her right, y = up, z = out from her back. On Cyan it comes from her suit (`jpSuitM`). On everyone else `jpSeat` measures the skin between the shoulder blades in the bind pose; run on Cyan it lands .5 cm from her real unit.
- **`jpPose(S, M, q)`** places all 33 bones from one number, `q.k` (0 folded, 1 open), plus what is alive: `gx gz` the bells' lean, `wing` how far back each wing is swept, `flap`, `open` the covers as air brakes, `shake`. Every part is at its real size all the time; nothing is scaled in.
- **The order**: claws let go and the unit lifts off (0 to .16), pods run out of its sides (.1 to .36), swing down (.3 to .56) with their covers thrown open and slapped shut (.7), bells run out (.52 to .68), petals spread (.62 to .78), wings shoot out and snap up (.54 to .82), tips and flaps (.72 to .97), the unit clamps down (.7 to .9). `JP.T` = .8 s; 2.2 times as fast if she already burns.
- **Empty**: `jpCough` (.55 s of sputter and steam), then the same in reverse in `JP.back` = .75 s. On a hero without a unit the closed drum lets go, tumbles off and goes in its own smoke.
- **Pickup**: in the world the open pack. Touched, 05g's own flight carries it; it folds shut on the way, and the closed drum is what lands on her back.
- **Drawn where she is**: the pose runs again when the mesh is drawn, and the flames are laid on the bells again at the same moment (they trailed by a frame, 14 cm at full climb).
- **Others online**: nothing new is sent. The pack's old place in the gear list says "on", `j` says "burning"; every phone folds and burns it by itself, always with the light version.

## Room for her arms
- The wings give way: `jpDodge` looks where each arm is and sweeps that wing back just far enough.
- The arms give way: `jpElbow` turns an arm out at the shoulder just enough to miss the pod and the bell (0 to 6 cm, only in the backswings, never while both hands hold a gun).
- Measure it: `node tools/jetpack_view.mjs out.png clips=/_clips.json evalf=tools/jetpack_clear.js` lists the nearest distance (cm) for every clip, at 8 moments each, against arms, legs, hair, tubes and arm plates. `_clips.json` = the clips of a running game as `AnimationClip.toJSON` by name; do not commit it.

## Look at it without the game (3 s)
`node tools/jetpack_view.mjs out.png w=500 h=500 [lo] [bare] [clips=/_clips.json] k@clip@u@yaw@pitch@size@up ...`, e.g. `.4@-@0@200@10@.3` = 40 % open in the bind pose, seen from behind and a little to the side.
