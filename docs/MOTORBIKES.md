# THE MOTORCYCLES

Design sheet: `images/reference/bigpush/vehicles/bikes.webp` (six of them). Built: **THE CHOPPER**. The old motorcycle (05m) is a different thing, untouched, on its own switch.

They belong to nobody, so they are fleet vehicles (`docs/VEHICLES.md`): in the drive lot (`?sb=drive`, in front of the row of cars), in the showroom (`?sb=showroom&piece=chopper`), in the paint shop.

| what | where |
|---|---|
| shape, folding, the kit both share (`mbk..`) | `src/12zzr_chopper.js` |
| life: lean, wheelie, slide, stand, hands, hover, paint shop + showroom rows | `src/12zzzzz_motorbikes.js` |
| paint | `tools/vehicles/paint_chopper.py`, then `tools/herocar_crate.py chopper`, then `tools/vehicles/ink.py chopper` |

## How they ride
On the cars' own physics and buttons (touch, keys, pad), so jumps, flips, ramps, boost, hover and shooting work as in a car. Different from a car:
- **Lean first, then turn.** The bar's wish goes through the lean (`X.L`), so a turn takes a moment to begin and left-right rolls over the top. `quick` = how fast, `lean2` = how far (rad). The lean is drawn about the line the tyres stand on; the physics body stays level.
- **Front wheel up** on full throttle below `whV` m/s (`wh`) and on a boost (`bstW`). The long wheelie is the cars' swipe up.
- **E-brake**: back wheel stops and slides out, the bar turns against it.
- Right down in a turn the pegs scrape and spark (`scr`).
- Parked: leans on its side stand, bar turned. Solid (`box3`).
- **Hover**: the cars' switch, and by itself over deep water: both wheels turn flat, a jet in each.
Numbers: `FLTD.<id>.moto` + `FLTD.<id>.drive`. Debug: `JAX.motorbikes`.

## Folding
Crate of 1.16 m (`box`, `boxZ`; the walls + lids fall flat and sink into the ground). Every part only turns or slides, nothing is scaled: the back wheel's arm swings from beside the engine to behind it, the fork swings out from the other side and its lower legs slide out, pipes telescope, bar + backrest stand up. `at(state)` places the moving parts while riding: `{turn, f, r, sp:[front, back], stand, flat}`.

## Another one
A row in `FLTD` with `at`, `spin`, `bar`, `moto`, `drive`, `box3`; a `FLEET.park` place + `FLEET.q.push`; `HVFOLD`, `FPSHOP`, `SHOWPIECES` rows. All at the foot of the two files.

## Tests
- Shape: `node tools/hs_view.mjs '[{"car":"chopper","yaw":40,"st":{"turn":0.35}}]' out.jpg 1` (10 s)
- Riding: `VEH=chopper node tools/hs_shots.mjs <prefix> <hero> steps.json` (V + cameras = the bike)
- `node tools/vehicles/ride.mjs <prefix> chopper DAY park,ride,break,back,cost`
Cost: 1 draw + shadow, 15.5k triangles near, 8.7k far, one 1024 picture. No shader of its own.
