# THE HOME PORTAL (brief: BRIEF_HOME_PORTAL.md)

She throws a puck, it unfolds into a doorway, she sees the other place through it, walks in and is there. It folds up behind her.
Play: `?sb=homeportal` (MECHANICS). The THROW THE PORTAL button or D-PAD DOWN throws. FOLDS BEHIND YOU / STAYS OPEN, SLOW, TIME are beside it.

## State
- BUILD 1, the device: done, in its own sandbox only. The normal game is unchanged: nothing runs until a door exists.
- BUILD 2 (hub <-> ball arena) + BUILD 3 (quick play): not started. The debug switches come with them, OFF by default.

## Files
- `src/12zzx_homekit.js` the machine: `hmpMachine()`, 150 bones, 9088 triangles, one mesh + one light mesh. `R.open` 0..1 = shutters, `R.wake` = neon. Unfold = `dpPose(R, 0..1.2)`; folding = the same backwards. Nothing is scaled.
- `src/12zzx_homeportal.js` the doors, the throw, the walk through, the camera, the views, the sandbox.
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

## Known weak spots
- Bullets, grenades, robots + vehicles do not go through; only she does.
- Running through it TOWARDS the camera swings the camera round behind her: looked at in the code, not in pictures.
- The far skyline follows the camera, so it can shift behind a door seen from the side as she crosses.
- A second door seen THROUGH a door shows dark plum, not a view in a view.
- Frame time, heat + memory on a real phone, sound, and a real gamepad: not tested.
