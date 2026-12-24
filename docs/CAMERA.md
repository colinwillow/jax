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
Switch: perf LOOK, `CARS AT NIGHT: SIT IN THE NIGHT / OLD` + `CARS AT NIGHT: OWN LIGHT`.
