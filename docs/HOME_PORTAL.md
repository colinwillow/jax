# THE HOME PORTAL (brief: BRIEF_HOME_PORTAL.md)

She throws a puck, it unfolds into a doorway, she sees the other place through it, walks in and is there. It folds up behind her.
Play: `?sb=homeportal` (MECHANICS). The THROW THE PORTAL button or D-PAD DOWN throws. FOLDS BEHIND YOU / STAYS OPEN, SLOW, TIME are beside it.

## State
- BUILD 1, the device: done, in its own sandbox only. The normal game is unchanged: nothing runs until a door exists.
- BUILD 2, one real trip, the hub's gate <-> the ball arena: done, behind two switches, both OFF. Try it: `?sb=construct&go=1&hub=1&portal=1` (switches both on for that page).
- BUILD 3 (quick play): not started.

## Files
- `src/12zzx_homekit.js` the machine: `hmpMachine()`, 150 bones, 9088 triangles, one mesh + one light mesh. `R.open` 0..1 = shutters, `R.wake` = neon. Unfold = `dpPose(R, 0..1.2)`; folding = the same backwards. Nothing is scaled.
- `src/12zzx_homeportal.js` the doors, the throw, the walk through, the camera, the views, the sandbox.
- `src/12zzx_homehub.js` build 2: the two places, the switches, the HOME button. `tools/homehub.mjs <out> <modes> "&portal=1"` its tests (rules, trip, pics, mem, memold; add `&worth=1` to trip = which pieces of the other place change any pixel).
- `tools/homeportal.mjs <out> <modes>` the tests; `tools/hive/view.mjs` kind `home` = the machine alone.

## How it works
- **The view is real**: the scene is drawn once more from where the camera would stand behind the other doorway, cut to the door's rectangle on the screen. Two views at most (the nearest sharp, the second small).
- **The lens** is the game camera's own projection matrix, cropped. Do not rebuild it from fov + aspect: the game shifts its lens by ~50 px and she then jumps at the swap.
- **The clip plane** lies in the doorway (oblique near plane). Its far corner is picked in clip space; with camera-space signs, far walls vanish at a slant.
- **The seam**: both frames are the same 0.84 m passage. She is carried over in its middle; before that the pane sits at the far end, after it at the near end, so both pictures agree.
- **The camera** follows her through the opening: until it has passed the pane it still stands in the old place looking through the door. It is pulled low + close behind her for the passage, then handed back.
- **Two things in the game go by one camera only** and need the right eye for each pass: the FAR CULL (12f_prof, `hmpFar`) and the see-through cut-away (nfPatch, `hmpHer`). Anything new that hides things by distance from `camera` or from her needs the same care.

## Measured (headless, iPhone 13 size, LOW, the sandbox)
| | without the view | with it |
|---|---|---|
| door 15 m away | 71 draws, 74k triangles | 111, 128k |
| door 4 m away | 65, 74k | 108, 129k |
| in front of it | 64, 72k | 107, 129k |

The view costs ~43 draws + ~55k triangles HERE, where the yards are nearly empty. In a full place it costs what that place shows through the door: measure again in build 2.

## BUILD 2: the hub <-> the ball arena
- **No corridor, nothing loads in between.** Both places are in one page today already: the hub is only hidden when she leaves. The arena is built while its pad is armed, behind the closed shutters; they open when it is ready.
- **There**: arm SMASHBALL, the doorway unfolds in the gate, she walks in and out at the pitch's edge, both ends fold. **Home**: the HOME button throws the puck, she walks out of the hub's gate.
- **Switches** (debug panel, LOOK): `ARRIVAL: PORTAL / OLD` = the way there; `HOME PORTAL: ON / OFF` = the way back (also after the old warp). Off = the old code runs, untouched.
- **as(place, fn)**: each picture is drawn in its own place's light, fog, sky and set, then everything is put back. The city's light is saved at the start of `lookRender`, before the hub lays its own over it.
- **One-sided pairs**: a pair between two places always comes out of the FRONT, whichever side she goes in by (`hmpFlip`, decided only while she is .7 m clear of the pane).
- **Skates** keep their own velocity (`player.sk.v`): it is turned with her.
- **Not drawn through the door**: her body + loose things (they are in the other room), hub pieces out of sight, what the arena's paint replaces. Checked by pixels: nothing changes in the arena's picture, under 1 % in the hub's.
- A match with rules (win = goals / time) refuses the throw. Each visit starts at 0 : 0.

### Measured (headless, LOW, 390 x 700, whole frames)
| | today | with the portal |
|---|---|---|
| textures: hub, just booted | 158 MB | 158 MB |
| textures: pad armed | 162 | 181 (the arena is painted + the view exists) |
| textures: in the arena | 176 | 181 |
| textures: back home | page reload | 187 |

The view alone: the arena seen from the hub 40 draws / 122k triangles, the hub seen from the arena 47 / 204k. **The whole frame is over the brief's 160 / 220k, and both places are over it without the door**: the hub near its gate draws about 110 / 320k by itself, the arena up to 317 / 322k. Worst: about 10 frames while she steps into the hub, ~400 draws / ~720k. Switching the live place takes 3 to 10 ms of script.

### Proposals (nothing taken yet)
- HUD: the HOME button sits under the map for now; better a slot in the quick bar beside the boombox. Gamepad: hold D-PAD DOWN (.4 s); a tap keeps what it does today.
- Online: everybody sees the machine unfold + the shutters; each walks through alone and leaves the others' room. Not during a match or a race. Only the throw, its spot + its heading need sending.

### For a later build
1. **Her bullets + grenades through the door** (a great trick in multiplayer): the same map as hers (`hmpMap`) for position + direction when a shot's segment crosses the pane; between two places the shot must also change which world it hits.
2. Then vehicles: the frame is 2.2 m wide, so a wider machine or bikes only.

## Known weak spots
- Bullets, grenades, robots, the ball + vehicles do not go through; only she does.
- Running through it TOWARDS the camera: the camera goes round her in an arc and back again after (pictures: 11). Close walls are not looked at during that arc.
- Hub: the shutters open only with her within 15 m.
- Back in the hub the arena stays in memory (187 MB of textures): the phone is the judge.
- The far skyline follows the camera, so it can shift behind a door seen from the side as she crosses.
- A second door seen THROUGH a door shows dark plum, not a view in a view.
- Frame time, heat + memory on a real phone, sound, and a real gamepad: not tested.
