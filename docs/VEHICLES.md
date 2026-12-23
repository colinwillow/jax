# VEHICLES THAT BELONG TO NOBODY (the fleet)

The hero cars are in `docs/HERO_CARS.md`. These stand in the drive lot (`?sb=drive`), in the row beside the buggy, and in the showroom. All of them are our own pieces on the hero cars' frame, so they unfold from their crate, break piece by piece, blow up and come back like every other car.

| | where | shape | paint | design sheet |
|---|---|---|---|---|
| **GUN BUGGY** | `?sb=drive`, at the end of the row of cars; `?sb=showroom&piece=gun-buggy` | `src/12zzr_gunbuggy.js` | `tools/vehicles/paint_gunbuggy.py` | `images/reference/bigpush/vehicles/gun_buggy.webp` |

## How one is made
1. A design sheet (one picture) in `images/reference/bigpush/vehicles/`.
2. Its shape: a row of `FLTD` with `parts()` + `geo`, exactly like a hero's row in `HCSETS`. Look at it alone: `node tools/vehicles/view.mjs` (a few seconds, no game).
3. Its paint: `tools/vehicles/paint_common.py` holds what they share (rust, stripes, seams, rivets, the wheel); one short script per vehicle writes `textures/vehicles/herocar_<id>.webp`.
4. Its life: `src/12zzzzz_fleet.js`. `FLTD.<id>.spin` names the parts that move all the time, `.setup(F)` + `.tick(F, dt, open)` move them (`fleetPut`). They are written into the car's own buffer after the damage has placed them: no extra draw, and a bent gun still turns.
5. A place: `FLEET.park` (metres along the row). A showroom row: the end of `src/12zzr_vehshow.js`.

Try it: `node tools/vehicles/ride.mjs <outprefix> <id> DAY park,ride,gun,break,back,cost` (upright phone; about 2 minutes, so run parts of it side by side).

## THE GUN BUGGY
One drives, a small scrap robot stands at the twin gun on a round deck that turns.
- By itself it shoots what threatens her within 46 m, if nothing solid is in between (`GUNR`).
- Her fire button makes it shoot at the crosshair instead; she keeps both hands on the wheel. Gun or robot shot off: the button is her own pistol again.
- Over the driver's cage the gun can't point down; to the sides it can.
- It sleeps until somebody has driven the buggy once.
- NOT YET: a second player at the gun. The robot's place is where they would stand (`GBG`), and `F.G.y / p` is all their stick has to set.
