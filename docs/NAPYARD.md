# THE NAP YARD (blockout)

Where slackjaws go to sleep: a yard walled in by stacked sleeping pods, by the tram stop NAP YARD, north of the flyover.
Code: `src/12zq_napyard.js` (the place), `src/12zq_napplay.js` (puzzle, ride, sleepers). Perf DEBUG: NAP YARD ON / OFF (`jax.napyard`, reloads).
Debug, `JAX.napyard`: `go(x, z, yaw, height)`, `noise(0-2)`, `board()`, `at(x, z)`, `top(x, z, y)`, `play` (= `NYR`), `NYD`.

## Where
Plan metres from RD.O: x -82..-44, z -40..-5. It lies on the city's own sloping ground; `STF.zones` makes the plain blocks step aside.
Ways in: the green gate at the foot of the tram stop's stairs (north-west), the street gate under SIT PRO's board (south), or straight down from the platform.
Way on: the king chair's ride to THE STACK, or out of either gate.
Spots: king (-61, -23), clock (-66, -39.1), bellows (-51.2, -11.4), shoved pod (-71, -7.6), horn (-58, -20), jet pack (-44.2, -23) on the tower.

## Play
Three loud things, any order. Each has a sign saying not to do it.
1. SHOOT the alarm clock on the north pods. Her gun looks up at it by itself (`aimRegister`, tier 2) until it has rung; without that a level shot goes under it.
2. SLAM the pink bellows (south-east): it blows the horn at the king.
3. SHOVE the pod that sticks out (south-west): walk into it, hit it or slide into it.

Each one: everybody stirs and mutters, one Z over the tower goes dark, one lamp at the king's feet turns green. Never undone.
After the third the king chair is awake. SIT (the ring, or jump on): he panics and bolts. Asleep, he only throws her off.
Climb: the north pods are a stair up to the tower; a jet pack waits on top.

## The ride
`NYR.way` is the line in plan. Its height is taken from what really stands there when the ride starts (`nyPath`: over every roof, never steeper than about 45 degrees), so moved blocks do no harm. 169 m, up to 15.5 m/s.
It must CROSS the freeway deck and end past it, about (66, -22.5): a line that ends sooner lands on the live deck.
Stick left / right shifts her up to 3 m; jump gets off anywhere, the chair runs on without her. It goes home by itself and stays awake.
She sits on top of the backrest (`NYSEAT`): in the seat itself the chair's back hides her from the camera.

## Sleepers
The crowd's bodies and baked poses in one draw of their own (`NYS2`, at most 12), without the crowd's brain: they breathe out of step and start at a noise. Uses `pjwMesh` / `gwkAdd` / `gwkMat` of the slackjaw files and changes none of them.

## How it is built
- The food pit's builders (12zc_pitlook: `mkTube`, `mkBox`...) with their globals swapped (`MK.F`, `lamps`, `sky`, `own`, `G`) in `back()` and put back in `rest()`. Never yield without `rest()`.
- The material is the pit's exact shader (same program) with its own sheet and an origin shifted by 400 m, so the pit's mirrored lights don't show here.
- One far version (`nyFar`, 5.7k of 10.9k triangles) from 62 m, or 38 m from outside; asleep past 210 m.
- Layer 9 (the puddles' mirror) is left out on purpose: it draws everything twice. So the wet floor has no reflections.

## Cost (LOW, DREAM, headless, single readings)
Upright: platform 109 draws / 193k, gate 104 / 179k, inside 87 / 156k, road 94 / 164k, food-pit deck 91 / 205k. The yard itself is 4-8 draws, 8-21k.
Sideways: platform 147 / 216k; from the food-pit deck 119 / 240k (over the 220k line).

## Testing
Test cameras need HER position in the yard too: what shows is decided by the player's camera. Real input: dispatch pointer / key events (mouse = fire, KeyV in the air = slam, KeyG held = SIT, Space = jump on / off).
Proven that way: clock, slam, shove, SIT, jump on, steering, getting off mid-ride, landing, jet pack, all four times.
Aim: on the ground her gun only lifts to a target within about 3 degrees of her heading, so line the test up exactly.
Not proven: the pod climb on foot, the phone, the ride's length in seconds.

## Open
- Backs of the pod walls are plain rust sheets from the road and the deck.
- Snores and mutters are the crowd's moans pitched down: wants a real snore, an alarm bell, a horn.
- Sleepers can't be knocked over; few things break.
- The chair crosses the freeway without minding the cars.
