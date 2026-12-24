# THE MOTORCYCLES

Design sheet: `images/reference/bigpush/vehicles/bikes.webp` (six of them). Built: **THE CHOPPER**, **FAT WHEELS**, **THE RING**, **THE BATTERING GUN**, **THE RAT**. Next: the stub. The old motorcycle (05m) is a different thing, untouched, on its own switch.

They belong to nobody, so they are fleet vehicles (`docs/VEHICLES.md`): in the drive lot (`?sb=drive`, in front of the row of cars), in the showroom (`?sb=showroom&piece=chopper`, `&piece=fatwheels`, `&piece=ring`, `&piece=battergun`, `&piece=rat`), in the paint shop.

| what | where |
|---|---|
| shape, folding, the kit both share (`mbk..`) | `src/12zzr_chopper.js`; `src/12zzr_fatwheels.js`; `src/12zzr_ring.js`; `src/12zzr_battergun.js`; `src/12zzr_rat.js` |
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
Crate of 1.26 m (`box`, `boxZ`; how it folds away: THE CRATE below). Every part only turns or slides, nothing is scaled: the back wheel's arm swings from beside the engine to behind it, the fork swings out from the other side and its lower legs slide out, pipes telescope, bar + backrest stand up. `at(state)` places the moving parts while riding: `{turn, f, r, sp:[front, back], stand, flat}`.

## FAT WHEELS
Two hollow tyres (.62 + .5 m wide), nothing in them, held by the rim. In the crate the barrel engine stands inside both; they slide off its ends, roll out by themselves, step in; the body comes down its blade between them, four beams slide out and take the rims.
- Heavier than the chopper: falls into a turn slower, leans less (`lean2` .5), and goes over on the tyre's edge (`hw`), not its middle. She lies on it (`drive.prone`, one hook in 12zv `vehPose`).
- **Nose guns** (`NOSG`): her fire button. The nose turns to what the crosshair is on, with the cars' own up / down help (`carAim`), both hands stay on the bar. Further round than `yaw` * 1.25, or with the guns shot off, it is her pistol in one hand. One gun after the other, `cd` seconds apart.
- Hover: the flat wheels also move `FATG.out` off the beams so that they don't cut into them.
- Paint: `paint_fatwheels.py`; `dazzle()` = slanted fields of pink, bone, near-black.
- Cost: 14.9k triangles near, 7.9k far.

## THE RING
She sits inside a wheel of 2.1 m that turns round her; a small wheel out in front on a long fork. Front wheel at z 1.25, the ring's middle at z -.95 (`RNGG`).
- **The ring** = six arcs (`ringA..F`), each its own part: they break off one by one, and unfold over the top. It rolls by its own radius (`moto.sk` = the cars' wheel radius / this wheel's).
- **The cradle** (seat, engine, tank, bar, pegs, stand: `RNGCR`) hangs on rollers in the ring: `X.cr` = how far it has swung (rad, + = forwards, up), a pendulum in `FLTD.ring.tick`: `swing` = [how much, spring, damping, the most]. Hard brakes throw it up, the gas leaves it behind (less). `vehPose` is wrapped so that she is posed in the cradle's own frame.
- **THE COIN** (`coinRun`, numbers in `COIN`): boost, then the e-brake within .7 s of game time (thumb: flick up, pull down; keys: Shift, then Space). It stops, the fork comes up, it spins on the spot, knocks what stands within 2.9 m, the left stick pushes it about; walls throw it back. Brake let go (or 6 s): round until it looks where she steers, else where the camera looks, then away. The camera's heading stands still meanwhile. `JAX.motorbikes.COIN.hits`.
- **Hover**: the ring lies down under the yoke like a saucer and spins, the front wheel lies flat. An arc must not cross the yoke's plates, so the spin stops first, one arc takes its own path between them (`rngAt`, `flat`; `moto.hs`). Its two jets have their own places (`moto.jl`).
- Paint: `paint_ring.py`. Its plates are the piece RING PLATES in the paint shop.
- Cost: 15.5k triangles near, 8.2k far.

## THE BATTERING GUN
Two wide wheels behind each other between two long arms, a skid between two shields in front, one gun of seven barrels out of the engine, a wedge of a bonnet over it (`BTGG`).
- **The gun** (`BATT`): her fire button. It runs up first (`up` s), then slow hard shots (`cd`, `dmg`), each kicks it back (`X.gk`). It turns with the skid and `yaw` / `lo` / `hi` beyond that; what the crosshair is on further round gets her pistol in one hand.
- **It pushes through**: mass 3 (as the truck), so `carHit` throws other vehicles off; `battRam` hits what stands before the skid from 4 m/s on, by its speed, and costs it 5 %; block walls are the cars' own `ctcSmash`. Heavier needs harder springs (`drive.k`, `cR`).
- Leans hardly (`lean2` .3), turns late (`quick`), no front wheel to lift.
- The skid sparks on the ground above 9 m/s. Without it the shields go too, without the gun its barrels, without the bonnet the bar, without both arms the wheels.
- Hover: the arms move out (`splay`), the wheels lie flat between them.
- Paint: `paint_battergun.py` (bone, orange, dark slate, brass; yellow and black shells).
- Cost: 15.1k triangles near, 8.7k far.

## THE RAT
A scrap bike on long legs with all she owns behind her and a plough on the fork (`RATG`). Same moving parts as the chopper: `chpAt(state, G)` poses any bike with a fork, a back arm and two springs from its own `G` (`H F B A dir s0 s1 st`).
- **The plough** (`RATS`): `battRam` with other numbers. Hits what it catches from 4 m/s on, and throws it up over her if it has a `vel` and is not big (`r` > 1.05) or a mech. It turns with the fork.
- **The load** (`RATS.load`): a loss of speed of more than `crash` m/s in one frame costs one piece, a hard one two, at most every 1.6 s (`ratLose`). `back` seconds after the last loss they fly home one after the other (`brkHome`), if the rack is still on.
- Parts that never move alone are one piece when it breaks: the lower fork goes with the fork, the upper box with the lower one. `fleetOn` says "gone" for a name that is not a piece of its own: look at `F.C.L`.
- Hover: the plough tips up, the front wheel comes down under it and lies flat (`ratAt`).
- Paint: `paint_rat.py`. Cost: 14.5k triangles near, 8.4k far.

## Ridden (Dec 24, headless, by autopilot; `images/feedback/bigpush/vehicles/bikes_ridden.jpg`)
- **The fun track** (`tools/live/fun_lap.js`, WHO = a bike's id after `fleetAdd(id, { p, yaw })`): 207 to 231 s a lap, the buggy 215 s. Before the steering fix: chopper 293 s, battering gun 289 s with 4 rescues.
- **Steering**: `moto.quick` is how fast the stick gets through to the bars. Too low = it leans first, turns late and runs wide. Keep it at 6 or more. The lean itself is only drawn from the turn.
- **Robots** were walls outside the story city (they still are for the buggy there): the bikes use the city cars' `ctcRam` everywhere, and `carInside` lets them through (`MBKL.soft`).
- **THE RAT's throw**: `RATS.ram` = 1, so an ordinary robot (3 hp) lives to fly; `RATS.fall` breaks it when it lands (`RATS.air`). The boss and the floaters are not thrown.
- **Block walls**: a bike clears a hole wider than its feelers (`ctcSmash` wrap).
- **`FLTD.<id>.ram = [part, times]`**: a hit from ahead hurts that many times less while the part is on.
- `tools/live/page.mjs`: a bike unfolds in `truckPost`, not in `update`: a script that steps `update` alone sits her on a closed crate.

## Open points (this line of work has stopped, Dec 24)
- Never tried: a real phone, touch, a pad, online (two players, a bike seen from the other side), the story city, the showroom and paint shop screens for THE BATTERING GUN and THE RAT.
- CHOOSE YOUR RIDE: rows for `battergun` and `rat` were sent to that session as a proposal; not tried there.
- The buggy (and likely the other cars) still stops dead at a small robot in the sandboxes (`?sb=street`, `?sb=roads`); only the bikes were changed.
- After a hard crash THE RING can put her down almost inside it (0.2 m, seen once).
- In some laps the autopilot missed the loop's lane with chopper, battering gun and rat; each made it in another lap. One chopper lap had a water rescue at the last jump.
- One dead stop of the battering gun in the street was seen before the robot fix and not since.
- THE RAT: far version 8.4k triangles (goal 8k); lower and shorter in the fork than the sheet.

## THE STUB: paused, a draft
Not in the game: it comes after Colin has ridden the others. `docs/drafts/stub/stub.patch` holds its shape, fold, paint, life and docs.
- Take it up: `git apply --3way docs/drafts/stub/stub.patch`; add `'12zzr_stub'` after `'12zzr_rat'` in `index.html`'s PARTS; copy THE RING's `herocar_ring.webp` + `_ink.webp` to `herocar_stub.webp` + `_ink.webp` (the painters open them), then `python3 -B tools/vehicles/paint_stub.py; python3 tools/herocar_crate.py stub; python3 -B tools/vehicles/ink.py stub`. Then delete the draft.
- Seen so far (drive lot, Cyan): it folds clean into its crate, she sits with her hands on the bar and her feet on the pegs, the wheelie comes up and holds with the gas, letting off puts it down. 13.7k triangles near, 7.5k far.
- Still to check: Kuro, Rodeo, Peaches; riding, breaking, coming back, cost, the lake; a feedback picture.

## Another one
A row in `FLTD` with `at`, `spin`, `bar`, `moto`, `drive`, `box3`; a `FLEET.park` place + `FLEET.q.push`; `HVFOLD`, `FPSHOP`, `SHOWPIECES` rows. Wheels of other sizes or places: `moto.sk`, `.wz` (the line it lifts about), `.jl`, `.scp` (where metal scrapes). All at the foot of the two files.

## Tests
- Shape: `node tools/hs_view.mjs '[{"car":"chopper","yaw":40,"st":{"turn":0.35}}]' out.jpg 1` (10 s)
- Riding: `VEH=chopper node tools/hs_shots.mjs <prefix> <hero> steps.json` (V + cameras = the bike)
- `node tools/vehicles/ride.mjs <prefix> chopper DAY park,ride,break,back,cost`
Cost: 1 draw + shadow, 15.5k triangles near, 8.7k far, one 1024 picture. No shader of its own.

## THE CRATE (both bikes)
- `mbkCrate` in `src/12zzr_chopper.js`: two sheets (side wall + end wall + half the lid each) open, fall outward, fold in half five times and slide into the tray under the engine (`def.tray` = [z, height], `def.stow` = when each side goes in). Nothing sinks, shrinks or disappears.
- It stands on the real ground, -1.035 (`MBH(0)`): nothing lowers a fleet vehicle while it is folded. A new bike must fit inside `box` at sec -2.2.
- Each bike has its own sticker on it: `bike()` in `tools/herocar_crate.py`.

## HANDS AND FEET
- `def.grip` = [up, forward, middle]: the way the grip tube runs inward, and its middle along z. The tube is .019 thick, `hgWheel` closes the hand on .02: thicker, and the hands lie on top of it. The bar must be in reach of Cyan's arms, the shorter ones.
- `J.hands.mk = 1; J.hands.dbg` = palm distance in cm (0 = on it), `short` = how far the arm is too short.
- A tyre's segments must be a multiple of its `rep`, or the pattern runs out of its cell (seen in the paint shop first).
- The orange patch on FAT WHEELS' tyre tops in the lot is the low sun, not paint.
