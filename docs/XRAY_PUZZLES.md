# THE GOGGLES SHOW THE PUZZLE (`src/15s_xray.js`)
Goggles on in a puzzle's place: everything that belongs to it glows in one gold through walls, the rest sinks into dark blue (`GOGU.uPz` deepens 10c's tint). One mesh, one draw, plus the crowd's bodies; written 10 times a second only while the goggles are up.

**What she sees in the alley:** the crowd in gold with sight lines to the billboard; the small screens and the one over the plate; on the plate the dashed outlines of the bodies that are still missing (one goes out for each that arrives); a trail of dashes along the floor from every held crowd to the plate, so it is plain from the plate WHERE they are; the line plate > generator > left wall > door, broken and violet where no power comes, bright moving darts as far as the weight takes it, spitting where it stops; the scale with its numbers readable.

**A new puzzle = one row:** `xpzAdd({ id, here(), done(), progress(), boxes(), wires(), gaze(), missing(), trail(), ghosts() })`. Only `id` and `here` are needed. The alley's row at the end of the file is the example.
- `boxes`: `{ c: centre, yaw, w, h, d, on: 0..1, clear }`. `on: 0` = dashed and dim. `clear` = edges only. Faces wider than about 9 m stay clear by themselves.
- `wires`: `{ p: [points], live: 0..1, w }`: how far along it the power comes. Give the real path inside walls and floor: 10c's `gogLink` routes along the city's street grid and is no use indoors.
- `ghosts`: InstancedMeshes made with `gwkMat`; they need normals. Another shader works if it writes `gl_FragColor` last and has `vNormal` and `vViewPosition`.
- At most 640 quads a place (`XPZ.max`): a wire's piece or a look = 1, a box = 5, a missing body = 20, a trail = 3.

**Stuck:** `progress()` not changed for `XPZ.stuck` = 40 s, not solved, goggles down: the goggles button breathes once every 7 s. No text. Using the goggles starts the wait again.
Switches: Perf LOOK, X-RAY HINTS and X-RAY NUDGE. Debug: `JAX.xpz`.

# THE EVIL SCREENS (`src/15t_evilscreens.js`)
A screen that holds slackjaws is alive: lightning crawls along its frame (more with a bigger crowd; a screen nobody watches spits now and then) and the faces before it flicker together (`vGlow` in 12z_gawkers, alley only). Shot out: every arc breaks off the frame for .85 s, a motor runs down, the light in their faces stutters twice and is gone, they shake their heads, then the old behaviour takes over (they turn and shuffle to the next lit screen). The ads are untouched. One mesh, one draw, all in its shader. Perf LOOK: EVIL SCREENS. Debug: `JAX.evs`.

## The first solve without words: what tells her each step
| step | what tells her |
|---|---|
| 1. There is a door, and it needs power from this plate | she starts on the plate: it sinks a little, the scale counts 120, the camera follows the light along the cable to the dark door |
| 2. I am too light | the scale's bar stays nearly empty, the cable's light dies on the way; GET YOUR WEIGHT UP on the screen over the plate |
| 3. Heavy people stand over there, held by that screen | 30 of them before the one huge picture, lightning on its frame, their faces flickering with it |
| 4. Shoot the screen | the ad DON'T SHOOT THE SCREENS, THEY LOVE YOU; it is the only thing that looks hostile |
| 5. That is what moves them | it dies with sparks, the light leaves their faces, they shake awake, the next screen lights up louder and all walk to it |
| 6. Do it again | that screen now has the lightning, the dead one hangs dark; three more, each nearer the plate |
| 7. The last one hangs over the plate | they walk onto it by themselves, a lamp and a block of the scale for each, the cable's light gets further with every body |
| 8. Done | 2880, green, the camera flies with the light to the open door |
| Stuck anywhere for 40 s | the goggles button breathes; through them the missing bodies stand on the plate as outlines |

Weakest: step 4 when that ad is not on just then, and step 2 for a player who runs off the plate at once.
Played through by script (every held screen broken in turn): four screens, 28 of 30 at the last one, locked after 160 s of game time.
