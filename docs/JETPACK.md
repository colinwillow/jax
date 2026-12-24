# The jetpack

Colin, Dec 24: "You should design a jetpack, more like a cyberpunk retro one, again one that folds out of your actual body. So you get the jetpack power-up and your little back thing folds into a little jetpack with little stub wings. Again, based on some of the folding robots."

- Code: `src/12zzs_jetpack.js` (shape, pose, paint, game). Material and builder: the boards' kit (`src/05zv_boardkit.js`), so no new shader program.
- Paint: `textures/characters/jetpack_plates.webp`, 512, 4 x 4 cells, painted with `tools/paint_sheet.sh`. The code only lays her two colours over the white cells and the third over the flame licks.
- Flying itself (thrust 40, cap 8.5 m/s, 5 s of fuel) is still in `09_combat.js` / `10_update.js` and was not touched.
- Switch: debug panel, PLAYER & MOVES, `JETPACK: NEW / OLD`. Test buttons (fold out, fold in, slow motion, full tank): the shared test menu, with `?jp=1` or in any sandbox (`?sb=`).

## Read at phone size
Colin sees it small, from behind, at 400 x 800. So the big shapes carry it and the small parts are only for close up:
- The wings stick out past the arms and up. Dark, with one broad bright leading edge. They telescope: the tip runs out of the inner plate, which runs out of the tank (`JPB.W`, `JPB.O`).
- A black heat shield behind each tank keeps a dark gap between the pack and the body. The licks only cover the lower half of the tank.
- Two separate flames: the bells lean apart, the tongues are slim. `jpLong`: short in a hover, twice as long in a climb, a flare for the first quarter second.
- The tint: against the bright pink-white sky the sheet washed out to white. `uDeep` (05g_loot.js, 1 only on `JFB.pack2`, same shader) keeps the hero's own colour, saturated, right out to the edge, with a small light core and denser edges. Checked with all 18 hero colour pairs, by day and at night. Before / after: `jetpack/p2_tint_before_after.jpg`.

## How it works
- **Pack space**: centimetres, 0 = the middle of her back unit, x = her right, y = up, z = out from her back. On Cyan it comes from her suit (`jpSuitM`). On everyone else `jpSeat` measures the skin between the shoulder blades in the bind pose; run on Cyan it lands .5 cm from her real unit.
- **`jpPose(S, M, q)`** places all 33 bones from one number, `q.k` (0 folded, 1 open), plus what is alive: `gx gz` the bells' lean, `wing` how far back each wing is swept, `flap`, `open` the covers as air brakes, `shake`. Every part is at its real size all the time; nothing is scaled in.
- **The order**: claws let go and the unit lifts off (0 to .16), pods run out of its sides (.1 to .36), swing down (.3 to .56) with their covers thrown open and slapped shut (.7), bells run out (.52 to .68), petals spread (.62 to .78), wings shoot out and snap up (.54 to .82), tips and flaps (.72 to .97), the unit clamps down (.7 to .9). `JP.T` = .8 s; 2.2 times as fast if she already burns.
- **Empty**: `jpCough` (.55 s of sputter and steam), then the same in reverse in `JP.back` = .75 s. On a hero without a unit the closed drum lets go, tumbles off and goes in its own smoke.
- **Pickup**: in the world the open pack. Touched, 05g's own flight carries it; it folds shut on the way, and the closed drum is what lands on her back.
- **Drawn where she is**: the pose runs again when the mesh is drawn, and the flames are laid on the bells again at the same moment (they trailed by a frame, 14 cm at full climb).
- **Others online**: nothing new is sent. The pack's old place in the gear list says "on", `j` says "burning"; every phone folds and burns it by itself, always with the light version.

## Everyone else
- The same model, on a round housing (`unit` in `jpGeo`) that a hero without a back unit wears. `jpSeat` finds the back: the outermost 80 % of the skin and hair in the middle of it, then 1.5 cm in, so the housing bites into the cloth.
- Colours: `JPLOOK`, one row per hero, taken from their clothes. A hero not in it gets their board's colours. My own equipped style paints only my pack, never another player's (`brdLookId`).
- Three shapes: 3,400 triangles on Cyan (4,034 with the housing); 3,002 light, on LOW phones and for other players; 1,094 far, for other players from 14 m (back to light under 12 m). The light and far ones cast no shadow.

- **They wear a pack already** (`JPOWN`: HAVOC, KILO, RELIC, FUSE = `robot`): no round housing; the tanks, bells and wings come out of the sides of their own pack, `dx` cm further out. Nothing drops off when it is empty.
- Hair is left out when the back is measured, so the module sits on the clothes and long hair falls over it (KURO).

## Room for her arms
- The wings give way: `jpDodge` looks where each arm is and sweeps that wing back just far enough.
- The arms give way: `jpElbow` turns an arm out at the shoulder just enough to miss the pod and the bell (0 to 6 cm, only in the backswings, never while both hands hold a gun).
- The pack gives way too: `jpGive` slides a tank off an arm that still comes too near, up to 8 cm (a katana swung round behind, a jog).
- On the hero of a running game (their clips are fitted to them only there): run `tools/jetpack_clear_hero.js` in the page; it lists how deep arms, legs and head go into the pods and bells. Wait until all clips are loaded (`Object.keys(rec.full).length` about 60). MAMMOTH: 1 cm in `sweep`, .4 and .3 in the two floats, the rest clear.
  KURO: 1.1 cm in `sweep`, the rest clear (without the arms and the pack giving way 18 clips, up to 5.1).
- Two-handed guns and the rocket launcher are 37 cm or more in front of the pack in the standing holds.
- **A cape goes under the pack** (`jpCapeOn`, the `capeBody` hook): the rows of cloth that lie under the housing are held flat to the back; the part below hangs free but stays in front of the flames.
- Cyan: .4 cm of an arm plate in `katana_360h`, the rest clear. `node tools/jetpack_view.mjs out.png clips=/_clips.json evalf=tools/jetpack_clear.js` lists how deep anything goes in (IN ...) and then the nearest distance (cm) for every clip, at 8 moments each, against arms, legs, hair, tubes and arm plates. `_clips.json` = the clips of a running game as `AnimationClip.toJSON` by name; do not commit it.

## Look at it without the game (3 s; every hero 10 s)
`node tools/jetpack_view.mjs out.png w=500 h=500 [lo] [bare] [clips=/_clips.json] k@clip@u@yaw@pitch@size@up ...`, e.g. `.4@-@0@200@10@.3` = 40 % open in the bind pose, seen from behind and a little to the side.

`node tools/jetpack_view.mjs out.png lo w=300 h=240 cols=6 heroes=kuro:models/characters/kuro_game.glb,...` = other heroes from behind and from the side in their colours; `lo` or `far` = the lighter shapes.
