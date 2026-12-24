# The camera: what was fixed on Dec 24 and where it is

## Sideways view (`src/16a_sideview.js`)
Perf CAMERA: SIDEWAYS VIEW: NEW (default) / OLD, and HOW MUCH (0 to 150 %). Only when the picture is wider than high; upright is untouched.

| iPhone sideways, 844 x 390 | sees above the horizon | horizon, from the top | her feet |
|---|---|---|---|
| upright, for comparison | 21 deg | 36 % | 69 % |
| on foot OLD | 9 deg | 19 % | 87 % |
| on foot NEW | 22 deg | 38 % | 85 % (the buttons start at 88 %) |
| hero car driving, OLD / NEW | 14 / 26 deg | 30 / 44 % | the car 54 / 65 % |
| car standing, OLD / NEW | 5 / 22 deg | 11 / 37 % | the car 57 / 74 % |

- On foot, blades, board: the follow camera asks `swFov` (lens 48 -> 57), `swBack` (further back), `swTgt` (no lens shift up any more: that shift was what pushed the horizon to the top).
- Rides: `swRide`, one last step after any ride's own camera (cars, bike, hover, loops, ribbons, jet mode, races). The guns ask the same picture (`carAim`, `bkCamShoot` are wrapped).
- Held cameras (`DBG.camHook`: garages, films) keep the lens they were framed for. The scope is as strong as before. The car wash and the parking deck keep their own ride cameras.

## THE BLADES TWITCH (Dec 24)

"Every second or so it twitches down and then adjusts" (boosting on the blades, and jetting on them). Five causes, all of them on / off switches in the camera's inputs, no smoothing was added:

| what jumped | why | now |
|---|---|---|
| the lens, 70 <-> 77 deg every 1.4 s | boost held on an empty tank fires in bursts, each burst re-kicked the lens | one push for as long as the button is held (`skCamTick`, 05z_blades) |
| the lens 20 deg + the boom 5 m, in one frame | the numbers lived in `P.sk`; the jetpack / a flip / a slam take `P.sk` away | they live in `SKV`, ticked every frame by her real speed |
| the view 3.6 deg down and back | `smartCam` took "the boom is still growing with her speed" for "a wall pulled it in", and `wallbPitch` then put back the pitch of a boom without the skates' 5 m | nothing hit + it was at its end = it stays at its end; the pitch is measured on the whole boom |
| the view 2 deg down, car after car | `camFloor` kept 1 m over ANY top, so the 12 m boom was popped up by every parked car it passed | .45 m over things that stand up, 1 m over ground (eased between the two) |
| the view 10 deg down between two jet bursts | above 6 m each little sink was a "big drop" | after a burst she must have fallen `CAMDROP.jet` (4 m) from its top. This one is for the jetpack on foot too |

Switch: perf CAMERA, `BLADES CAM: STEADY / OLD` (OLD brings back all but the third).
Add something to the boom after `smartCam`? Nothing more to do: `wallbPitch` takes the difference between the final camera and `WALLB.sh`.

## THE WASHED-OUT CAR (Dec 24; light, not camera)

"I did the alley, then the city in my car; it looked very washed out." Nothing leaks from the alley: every uniform of the car's materials and every light is the same as after a fresh street start at the same hour.
The alley sets the clock to NIGHT (a fresh street starts in DREAM). At night the streets go darker and the vehicles' own light (`VESLU`, 01_world) went UP and lifted dark paint: the car was as bright as the whole
picture (car / picture 1.01 - 1.48, DREAM .71). Now, past DREAM, a vehicle's own light goes down, lifts dark paint less and follows its shape (`VNL`): .54 - .75. Heroes, enemies, the title and the showrooms are as before.
The same day, from Mother mode: her tyres were grey by DAY too. The light had only been changed past DREAM. Now at every hour in play the lift on dark paint is .3 (was .6), the light has the car's shape, and by day it is a quarter weaker.
Switch: perf LOOK, `CARS' OWN LIGHT: SITS IN THE PICTURE / OLD` + `CARS' OWN LIGHT: HOW MUCH`.

## THE REVEAL CAMERA (Dec 24, `src/16b_reveal.js`)

A puzzle step opens something: the camera shows it and comes back. ONE camera for all of them; do not write another.

    S = rvMake([{ p: [x, y, z], l: [x, y, z], hold: s, drift: m, cut: 1, wait: () => bool, max: s }, ...], { up, end })
    rvTick(S, dt);  rvPose(S, camera)      once a frame, with the game's own camera in `camera` (DBG.camHook is a good place); S.done = over

- One way = one curve + one ease; the look turns on an ease of its own, a little ahead. `p` / `l` may be functions (something that moves).
- Longer than 17 m (`RVC.far`), or none of six arcs free of walls (`rvFree`): a clean cut there; home by a cut to just behind her own view, which settles in.
- A tap, a key or pad A: straight home (.7 - 1 s). `wait`: hold until it has really happened (the door is open), `max` seconds at most.
- Used by: the alley (first look at the scale, the door: `alpReveal`, stands in `ALPV`, others for the upright phone), the cube puzzles (`pzSolve`), the cube sandboxes' start (`sbReveal`).
- Alley, solved, old -> new: sharpest corner in the path 85 -> 6 deg, fastest 6.7 -> .22 m a frame, fastest turn 13.9 -> 1.4 deg a frame.
- Switch: perf CAMERA, `REVEAL CAMERA: CURVES + CUTS / OLD`.
