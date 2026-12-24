# SECURITY CAMERAS

Cameras that look, spot her, and call little wasps. Being seen is never a fail, it is a fight.
Painting: `images/reference/bigpush/security_cam/cams.webp`. Pink is OUR side; enemy cameras are the same paint in worn teal. Red only for the siren.
Try it: DEV list > ENEMIES > SECURITY CAMERAS (`?sb=cameras`, floats alone). Showroom: ROBOTS > SECURITY CAMERA.

## Files
- `src/12zzx_camkit.js` the body: one skinned mesh + one for its lights, built from the painted atlas; `camPose(R)` puts `R.P` (pan, tilt, lean, iris, lid, siren ...) on the bones.
- `src/12zzx_camlight.js` the light: the patch cut by walls, the dusty air, lit lamps, siren blades. TWO draws for all cameras together.
- `src/12zzx_cams.js` what they do: the round, seeing, hearing, the alarm, the wasps, every way to beat them.
- `src/12zzx_camyard.js` the test yard.
- `images/cams/` the paint (teal, pink) + the light's picture, packed by `tools/cams/atlas.py` from `images/reference/style_guide/sheets/security_cams.webp`.

## How it plays
- THE LIGHT IS THE TRUTH: the view is a pyramid with cut corners, clipped by the real boxes of `STATIC`. The same planes draw the patch and answer "does it see her" (head or hips in the light, nothing between).
- SUSPICIOUS (about 1 s): the head snaps to her, the iris narrows, the shutters half close, a chirp climbs. Step out and it shrugs.
- SPOTTED: siren out of its hatch, the whole line turns to her, the lamps along the cable run red, the tower throws six little wasps. They fly to where she was LAST SEEN and only know her when they see her themselves.
- Out of sight 2.6 s = it searches 8 s round that place, then all is calm and the wasps go home into the tower.
- BEATING IT: the lens (blind, but it still hears: runs within 6.5 m, shots, blasts) / the head, 6 hits (hangs on its hose, sparks, falls after 16 s or 5 more hits) / EMP (asleep 15 s) / the box at the end of the cable, 5 hits (the whole line goes dark, camera by camera) / its back / a timed run.

## Making more
`camLine({ cams: [{ p, yaw, a, b, tilt, sp, wait, ph, cable }], box: { p, yaw, door }, lamps: [points, box first], tower: i => ({ p, v }) or null })`. `yaw` = the way the wall looks, `a` `b` = the two ends of the sweep, `ph` = its own rhythm, `cable` = seconds until it dies after the box.
`line.solids = C => [[x0, y0, z0, x1, y1, z1], ...]` gives boxes that are not in `STATIC`. A solid with `camSkip` lets the light through. `ours: true` = a pink one that never alarms.
All numbers: `SCAM` (game) and `CLGT` (light). Asleep beyond 75 m, plain body beyond 30 m. Switches: DEBUG > ENEMIES.

## Testing
`node tools/cams/game.mjs <out> look,beat,way,cost` in the game (iPhone 13, LOW). `serve` keeps the browser open and runs `<out>/cmd.js`. `way` works out the safe way through, every cell and every moment.
`node tools/cams/model.mjs shots.json out.png` = the body alone, 3 s.
Yard, measured: a timed way through takes 13 to 22 s at 4.5 m/s, from every start; the never-seen ground ends at 15 of 45 m. Three cameras = 5 to 8 draws, 2 of them shared; no new shader programs; under 1 ms a frame on the test computer.
- `images/feedback/bigpush/security_cams/build1.webp` = the painting beside ours: day, night, spotted by day + night, the light by night, the hanging head, the cut box.
