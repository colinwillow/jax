# Driving: how the cars work today

The gamepad layout is in `docs/DRIVING_PAD.md`, the hero cars in `docs/HERO_CARS.md`, the customising idea in `docs/GARAGE.md`. Every switch is in the perf panel under VEHICLES. Test page: `?sb=drive&go=1`.

## The code

| What | Where |
|---|---|
| The 4x4 (`TRK`), its own physics | `05mt_truck.js` |
| The other cars (`VEH.list`, data in `VEHD`) | `12zv_vehicles.js`; rambler `12zy`, hero car `12zzm_herocar.js` |
| Grip, steering, touch stick, camera | `12z_drive.js` |
| Tricks, air jets, real flips | `12zx`, `12zzg`, `12zzk` |
| Hover, water, hills | `12zzb`, `12zzn`, `12zzo` |
| Solid cars and her position after getting out | `12zz_carbody.js` (`CARBOX`), `12zzl_solids.js` |
| In and out | `12zzp_getinout.js` (buttons, the way down), `12zzs_sidein.js` (through the side) |
| Gamepad, city | `12zzm_carpad.js`, `12zzt_citycars.js` |
| Off by default | `12zzq` race banner, `12zzr` 4x4 minigun arm |

There is one of each car. Car frame: +x is her left, +z forward. `truckPre` / `truckPost` are the per-frame hooks for every ride; later parts wrap them.

## Touch

Left stick: steer, gas, brake. Right stick (RIGHT STICK switch, default FLICK):

- **Ground:** flick up = a .9 s boost, another flick keeps it going. Pull down and hold = e-brake drift. Push up and hold = shoot. Tap = jump. The middle does nothing.
- **Peel out** (`12zzz_peelout`, Dec 23): from a standstill, left stick up + right stick pulled down, both held; let the right one go = she shoots off. (There the e-brake does nothing by itself, and a drift that slows down never turns into it.) Pad LT + RT, keys W + S. Perf VEHICLES: PEEL OUT, THE LAUNCH, THE SMOKE.
- **Air:** flick up = the same .9 s boost forward (`AJ.flk`; perf VEHICLES: FLICK UP IN THE AIR brings the front flip back), pull down and hold = forward for as long as it is held, hold the middle = jets up. A quick pull down = backflip, flick sideways = barrel roll.
- **A flip or a roll in the air** (`CTR.wt` in `12zx`, Dec 23): the jets push it up first (a small dip the other way, `ctrPush`: just enough climb for the whole move), it hangs (`CTR.hang` of its weight gone), ONE slow turn (`ctrHeavy`; `CTR.turn` 1.4 s for a flip, x .84 for a roll, the big truck x 1.12), the other corner jets catch it, it lands flat. A second flick in the same flight gets a smaller push; a third gets none and may come down on the roof. Perf VEHICLES: AIR FLIPS + ROLLS, FLIP: THE WHOLE MOVE TAKES, FLIP: HOW MUCH IT HANGS.
- **Landing on the roof** (`RFL.land` in `12zzk`, Dec 23): a flip she asked for that is not finished when the ground comes (a late second or third flick, rising ground) is no longer rescued: `ctrStep` + `rfMeets` hand the car to the loose body, it lands how it lands, slides and stays there. One press of JUMP (a tap on the right, Space, pad A) = a heave with the jets, one heavy roll, on its wheels and facing the way it was going. **Plain driving, jumps, ramps and knocks can never start it**: the only way in is an unfinished flick. Perf VEHICLES: LANDING ON THE ROOF.
- **As a jet** (through a ring gate, `docs/FUN_TRACK.md`): left stick = turn + climb / dive (FLYING, STICK UP: DIVES turns it round), flick up = boost, flick sideways = barrel roll, shooting the same.
- **Off a launch pad** (`docs/ROAD_PIECES.md`): the car folds to hover by itself; left stick sideways = across the arc (let go = back over the road), flicks = roll / flip. LAUNCH PADS: WHEELS STAY OUT turns the fold off.

EXIT and HOVER are buttons. To get in: the GET IN button, the right thumb held still for .35 s beside the ride, or a slide tackle into it. A tap on jump beside a car is only a jump.

## In and out

- `sdHole` reads the car's triangles and finds the opening beside the seat, so a changed car needs no new numbers. The result is kept per car and hero body.
- A hero car that is folded or still opening has no cage yet: `sdWay` gives an estimate.
- From above only if nothing is over the seat. EXIT while climbing in takes her back out.
- Exiting takes about .45 s, and she still counts as riding until it ends. A script that swaps cars must wait.

## Hover and water

- Every car has wheels and a hover form; the bike has none.
- Deep water ahead (`waterDeepAt`, never a puddle) switches a car to hover by itself. At the shore it goes back to wheels only if the water had switched it.
- Over deep water it can't go to wheels; the press is kept for the shore.
- The bike floats with its wheels tipped flat.

## Hazard City (NEW CARS IN THE CITY, default ON)

- The buggy, the rambler and the hero car's seat are parked near the start, built under the loading cover. The 4x4 is placed as before.
- When no car is within 90 m of her, one standing more than 150 m away is moved to a street 24-62 m from her.
- Without boost a car makes a small hole in blocks and loses 40% of its speed each time. With boost it loses 7%.
- Enemies less than 1 m in radius are run into; bigger ones stop the car.
- Off while online: the relay does not send cars, so others would not see them.
- The hero car's crate throw needs HERO CAR START on CRATE; the default is SEAT.
- LOW, headless, off / on: shader programs 333 / 335 at the start, texture memory 141.1 / 142.5 MB after a drive. The budget is 135 MB, passed with the switch off too.

## Not tested

- Nothing here was measured on a real iPhone.
- City: boosting through walls, the hero car against walls, deep water, large hills, parked cars against gates and beacons, the guards for the hub's ground and for falling under the city, two real players.
- Her hand reaches for the cage bar but does not clearly grip it.

## Open questions for Colin

An up jet for the motorcycle; quicker slowing down while shooting; a slower camera when getting in and out; the car crate as the vehicle button's default in the city.

## A small robot is thrown, not a wall (Dec 24, `src/15m_carram.js`)
The city cars' rule (`ctcRam`) for every car she drives in every flat world. At 16 m/s with a 3 hp robot 13 m ahead: before, the car stood at 0; now it never drops under 16 and the robot is gone (hero car, buggy, 4x4; `?sb=roads`). Robots of 1 m radius and more are still walls.
