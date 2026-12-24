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
