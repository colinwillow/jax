# The gamepad while driving

Colin's layout. The same in the buggy, the rambler, the 4x4, their hover forms and, where it fits, the motorcycle. Code: `src/12zzm_carpad.js`. Switch: VEHICLES > GAMEPAD IN CARS (NEW / OLD).
How the cars work, touch and the city: `docs/DRIVING.md`.


| Button | On the ground | In the air |
|---|---|---|
| Left stick | steer; forward = gas; back = brake, then reverse | tilts the car |
| RT | gas, analogue | |
| LT | brake, analogue; held once stopped = reverse | |
| LT + RT, both held | at speed the brake wins; once she is nearly stopped = the PEEL OUT: the rear wheels spin, the tail swings (steer = a donut), smoke. Let go of LT = she shoots off, faster the longer it was held (full after 1.3 s) | |
| X (held) | e-brake drift | press X in the air + left stick = flip / roll that way, one per press |
| A | one press = one hop, however long it is held. On its roof: one press = it rolls back onto its wheels | a new press, held = jets up |
| B or R3 (held) | boost (both = one boost) | boost forward |
| D-pad up / down | hover / back to wheels | the same |
| D-pad left / right | previous / next grenade type, loaded at once (empty ones skipped) | the same |
| Right stick | camera, both ways; back behind the car 1.2 s after letting go | the same |
| RB (held) | shoots at the crosshair | the same |
| LB | tap = quick grenade; hold = aim (the camera sets how far), let go = throw | the same |
| Y | in and out, one press | out |

- X held off a ramp makes no flip, and does not brake on landing until it is pressed again.
- A button already held while getting in, or still held when she gets out, does nothing until it is pressed again.
- D-pad up / down works in every car. The bike has no hover form: its D-pad keeps the drive-by.
- Deep water switches a car to hover by itself, and back to wheels at the shore. D-pad up = stay in hover past the shore; D-pad down over deep water = wheels once it is on land (`src/12zzn_carwater.js`).
- In a car D-pad up no longer toggles the goggles.
- Y takes the nearest ride; a gun or a door in reach goes first.
- Hover forms: R3 pushes forward, A held climbs, a tap of A is a hop, X is the drift.
- Motorcycle: no air jets and no A-hold; in the air X held + left stick does its flips and rolls.
- Jet: only Y (in and out) is changed.

How it works: 06 `readPad` reads the pad once. While she rides, 12zzm keeps the buttons and gives the on-foot code a pad with nothing pressed, so on-foot buttons cannot fire from the seat and nothing on foot changes.

While a track power-up is held (docs/TRACK_POWERUPS.md), a fresh press of B uses it; R3 is still the boost.
