# SECURITY CAMERAS

Cameras that look, spot her, and call little wasps. Being seen is never a fail, it is a fight.
Painting: `images/reference/bigpush/security_cam/cams.webp`. Pink is OUR side; enemy cameras are the same paint in worn teal. Red only for the siren.
Try it: DEV list > ENEMIES > SECURITY CAMERAS (`?sb=cameras`, floats alone). Through the gate at the end of the first yard is the second. Showroom: ROBOTS > SECURITY CAMERA, TRAFFIC LIGHT CAMERA, CEILING EYEBALL, TATTLER ON THREE LEGS.

## Files
- `src/12zzx_camkit.js` the body: one skinned mesh + one for its lights, built from the painted atlas; `camPose(R)` puts `R.P` (pan, tilt, lean, iris, lid, siren ...) on the bones.
- `src/12zzx_camlight.js` the light: the patch cut by walls, the dusty air, lit lamps, siren blades. TWO draws for all cameras together.
- `src/12zzx_cams.js` what they do: the round, seeing, hearing, the alarm, the wasps, every way to beat them.
- `src/12zzx_camkinds.js` the other bodies: `CMK.light`, `CMK.eye`, `CMK.walk` (each: rig, pose, where its lens is, what counts as lens or head).
- `src/12zzx_camyard.js`, `src/12zzx_camyard2.js` the two test yards.
- `src/12zzx_camcity.js` the places in the city, the hacked pink camera, its marks.
- `images/cams/` the paint (teal, pink) + the light's picture, packed by `tools/cams/atlas.py` from `images/reference/style_guide/sheets/security_cams.webp`.

## How it plays
- THE LIGHT IS THE TRUTH: the view is a pyramid with cut corners, clipped by the real boxes of `STATIC`. The same planes draw the patch and answer "does it see her" (head or hips in the light, nothing between).
- SUSPICIOUS (about 1 s): the head snaps to her, the iris narrows, the shutters half close, a chirp climbs. Step out and it shrugs.
- SPOTTED: siren out of its hatch, the whole line turns to her, the lamps along the cable run red, the tower throws six little wasps. They fly to where she was LAST SEEN and only know her when they see her themselves.
- Out of sight 2.6 s = it searches 8 s round that place, then all is calm and the wasps go home into the tower.
- BEATING IT: the lens (blind, but it still hears: runs within 6.5 m, shots, blasts) / the head, 6 hits (hangs on its hose, sparks, falls after 16 s or 5 more hits) / EMP (asleep 15 s) / the box at the end of the cable, 5 hits (the whole line goes dark, camera by camera) / its back / a timed run.

## The other three
- TRAFFIC LIGHT (`kind: 'light'`, on a pole: `camPole`): it looks out of ONE lens at a time, the top one when calm, the middle one when it doubts, all three + the big siren when it has her. A shot lens is one of three lives, then it uses the next.
- CEILING EYEBALL (`'eye'`, the point = the ceiling): looks right round and straight down, a wider view, notices twice as fast in the yard (`sus: .5`). `round: [['go', pan, tilt], ['stop', s], ['back', pan, tilt], ...]` = its own round. Beaten it hangs like a yo-yo.
- TATTLER (`'walk'`, `path: [[x, z] ...]`, `tell: [x, z]`, `y`): walks its loop, stops, looks about. Sure of her, it squeaks and RUNS to its box; the alarm comes only when it gets there, about 6 s, so there is time to shoot it (6 hits). Box cut = it finds nobody to tell and strolls on. EMP = it sits down asleep.

## In the city
Three hives of the story city have cameras (`CCT.places`: city chunk = list of kinds):
- `c3,-2` the FLYING hive (100, -72): ceiling eyeball + wall camera. The wasps drop out of the hive itself.
- `c-2,1` a walker hive (-68, 40): traffic light + the tattler, which walks round the hive.
- `c-4,-2` a walker hive (-120, -64): wall camera, traffic light, and the PINK one.
The hive is the alarm's tower: spotted = six wasps out of its top. Hive gone = its cameras go dark. The box stands beside the walk, the cable runs to every stand, 5 shots cut it; the pink one hangs on the same box and goes dark with it.
Each place finds its own free spots round its hive when it is built, away from the roads' middle and with open ground before the lens. It is built in steps, one a frame, at 66 m, and taken away at 92 m or when the hive's piece of city goes. The city's blocks hide her: they are read row by row into boxes (`ccRow`), so shot-away cover stops being cover a moment later.
Another place = one more line in `CCT.places`. Switch: DEBUG > ENEMIES > CAMERAS IN THE CITY.

THE PINK ONE (`kind 'pink'`, `ccLook`) looks round until something hostile stands in its light, stays on it, and puts four pink corners round EVERYTHING hostile in the light. She sees the corners through walls. A mark lasts 6 s after the light has left it. It marks what the aim help calls an enemy (`aimCands`, tier 1), not cameras, boxes or armour (`CCT.skip`).
THE EMP GRENADE (`src/12zzx_empnade.js`) is a normal choice in the grenade picker everywhere: 4 of them. It lands, clicks, and lets lightning crawl over what is really there (ground, walls, robots; no ring) within 7 m. Cameras sleep about 15 s; at the grey box ALL cameras of that box sleep; walking robots and spiders stand still 4 s, the big robot 2.5 s; homing missiles burst; flyers and wasps only take a little damage. Every camera can also be beaten without it.

Measured there: three cameras with stands, cable, box and light = 12 draws (4 each, the limit) and 27k triangles, no new shader programs, 0.4 to 3 ms a frame on the (slow) test computer, measured twice, not on a phone. The longest single building step was 40 to 87 ms there (the first time a body is made). That view of the city is by itself about 155 draws / 230k triangles, so with the cameras it is over the LOW budget.

Not checked in the city: a real phone, walking in with real keys, the sounds by ear, evening and dream, a hive really blown up (only its flag was set: cameras go dark), cover shot away while a camera looks.

## Later, with others (an idea, nothing built)
Cameras could be ground to fight over. Every line of cameras belongs to nobody, to pink or to teal, and whoever holds its box for a few seconds paints it: the teal panels flip to the other side's colour one after the other along the cable. A camera of yours marks the others for your whole team, the same corners as now, and sends its wasps at them; for them it is the enemy camera of today, with everything that beats it. So one player can sneak to the box while the others keep the lenses busy, and shooting a lens costs the other team its eyes for a while without changing who owns it. Only four things need to travel: who owns a line, which lenses and heads are down, whether it is in alarm, and who is marked; the heads' round can run on the shared clock so everybody sees the same light. One machine must decide about being seen (the seen player's own is the fairest: nobody is caught by a light that was elsewhere on their screen).

## Making more
`camLine({ cams: [{ p, yaw, a, b, tilt, sp, wait, ph, cable }], box: { p, yaw, door }, lamps: [points, box first], tower: i => ({ p, v }) or null })`. `yaw` = the way the wall looks, `a` `b` = the two ends of the sweep, `ph` = its own rhythm, `cable` = seconds until it dies after the box.
`line.solids = C => [[x0, y0, z0, x1, y1, z1], ...]` gives boxes that are not in `STATIC`. A solid with `camSkip` lets the light through. `ours: true` = a pink one that never alarms.
All numbers: `SCAM` (game) and `CLGT` (light). Asleep beyond 75 m, plain body beyond 30 m. Switches: DEBUG > ENEMIES.

## Testing
`node tools/cams/game.mjs <out> look,beat,way,cost` in the game (iPhone 13, LOW). `serve` keeps the browser open and runs `<out>/cmd.js`. `way` works out the safe way through, every cell and every moment.
`node tools/cams/model.mjs shots.json out.png` = the body alone, 3 s.
Yard, measured: a timed way through takes 13 to 22 s at 4.5 m/s, from every start; the never-seen ground ends at 15 of 45 m. Three cameras = 5 to 8 draws, 2 of them shared; no new shader programs; under 1 ms a frame on the test computer.
Second yard (`way2`, `cost2`, `kinds`): somebody who just runs is caught in 60% of the tries (first yard 39%), a clean way exists from every start; three cameras = 10 draws, 20k triangles; all six at once 2 to 3 ms a frame on the (slow) test computer, nearly all of it cutting the lights. Lights out of the picture are not drawn. NOT measured on a phone.
- `images/feedback/bigpush/security_cams/build1.webp` = the painting beside ours: day, night, spotted by day + night, the light by night, the hanging head, the cut box.
- `build2.webp` = the painting beside the three others: day, night, spotted.
- `build3.webp` = the city. Top: the painting, the pink one marking by day + night. Middle: spotted at the crossing (wasps out of the hive; the light by day; by night). Bottom: traffic light and tattler by day, the eyeball by night.
CITY=1 before `game.mjs` boots the story city instead of the yards.
- `build4.webp` = the new light. Top: crosswalk by day before / after, the EMP grenade. Middle: by night before / after, the pink one by night + the bigger alarm lamps. Bottom: the painted eyeball / ours, the red dip.

## The light on the ground
It multiplies the ground's own paint (no floor is painted into it), strongest in the middle, breaking up in dry strokes; only the eight corners and a few dashes mark its edge. A soft band runs through it, quicker when it doubts. Dim when calm, brighter and tighter when it suspects. She throws a shadow in it and catches it herself (the game's one shared flash light).
`CLGT`: `patch` strength, `veil` = the little that is added on top (more = milky again), `band`, `air` = the beam. The picture comes from `tools/cams/atlas.py`, so does the worn teal.
Only the two lights nearest her are cut anew every frame, and only while something moves (a still one 4 times a second); the others take turns. Six cameras: 1.5 ms a frame on the test computer, before 2.6.
Not done: it does not climb a kerb's step (the ground counts as one height), and it is cut by a car's box but does not lie on its bodywork.
- `build5_emp.webp` = the EMP's lightning on the crosswalk, night and day, two robots held.

## Cost, after the last pass
A camera near: 5.2 to 6.3k triangles; from 24 m on 2.1 to 2.2k, without shadow. The stands lose their ink lines from 33 m (5.8k to 2.9k). The place with the pink camera: cameras and their things about 19k near (before 27k).
A place is built in some 60 small steps: longest 8 ms on the test computer (before 41 to 87). `camPack` packs one part at a time, `ccTick` stops after 2 ms.
The whole view there is still over the budget without the cameras: the block faces of the city (6 to 8 draws of 7 to 17k triangles), 1848 boxes in one draw (22k), the flying sky life (28.5k).
Online: a guest's EMP does not hold robots on the host's screen (not built).
