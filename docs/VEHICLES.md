# VEHICLES THAT BELONG TO NOBODY (the fleet)

The hero cars are in `docs/HERO_CARS.md`. These stand in the drive lot (`?sb=drive`), in the row beside the buggy, and in the showroom. All of them are our own pieces on the hero cars' frame, so they unfold from their crate, break piece by piece, blow up and come back like every other car.

| | where | shape | paint | design sheet |
|---|---|---|---|---|
| **GUN BUGGY** | `?sb=drive`, at the end of the row of cars; `?sb=showroom&piece=gun-buggy` | `src/12zzr_gunbuggy.js` | `tools/vehicles/paint_gunbuggy.py` | `images/reference/bigpush/vehicles/gun_buggy.webp` |
| **HOVERCRAFT** | `?sb=drive`, left of the row, nearest the lake; `?sb=showroom&piece=hovercraft` | `src/12zzr_hovercraft.js` | `tools/vehicles/paint_hovercraft.py` | left half of `images/reference/bigpush/vehicles/hover_and_egg.webp` |

## How one is made
1. A design sheet (one picture) in `images/reference/bigpush/vehicles/`.
2. Its shape: a row of `FLTD` with `parts()` + `geo`, exactly like a hero's row in `HCSETS`. Look at it alone: `node tools/vehicles/view.mjs` (a few seconds, no game).
3. Its paint: `tools/vehicles/paint_common.py` holds what they share (rust, stripes, seams, rivets, the wheel); one short script per vehicle writes `textures/vehicles/herocar_<id>.webp`.
4. Its life: `src/12zzzzz_fleet.js`. `FLTD.<id>.spin` names the parts that move all the time, `.setup(F)` + `.tick(F, dt, open)` move them (`fleetPut`). They are written into the car's own buffer after the damage has placed them: no extra draw, and a bent gun still turns.
5. A place: `FLEET.park` ([out of the row, along the row] in metres). No wheels: `nowheels`; a handlebar in place of the wheel: `nosw` + `.grip`; its own way of moving: `.phys(V, dt, I)`. A showroom row: the end of `src/12zzr_vehshow.js`.

Try it: `node tools/vehicles/ride.mjs <outprefix> <id> DAY park,ride,gun,break,back,cost` (upright phone; about 2 minutes, so run parts of it side by side).

## THE GUN BUGGY
One drives, a small scrap robot stands at the twin gun on a round deck that turns.
- By itself it shoots what threatens her within 46 m, if nothing solid is in between (`GUNR`).
- Her fire button makes it shoot at the crosshair instead; she keeps both hands on the wheel. Gun or robot shot off: the button is her own pistol again.
- Over the driver's cage the gun can't point down; to the sides it can.
- It sleeps until somebody has driven the buggy once.
- NOT YET: a second player at the gun. The robot's place is where they would stand (`GBG`), and `F.G.y / p` is all their stick has to set.

## THE HOVERCRAFT
It floats on whatever is under it, ground or lake, and slides. All its numbers are in `HOVP`.
- Same controls as the cars. The fan pushes along the nose; almost nothing holds it sideways, so it drifts wide in a turn. Handbrake: it swings round on the spot.
- `slide` / `wet` = how fast a sideways slide dies on land / on water (smaller = longer slide), `carve` = how much of it turns into speed, `top`, `acc`, `turn`.
- The skirt is its suspension: eight lots that squash and hang on the ground under each of them. It fills when she gets in and sinks when she leaves.
- Fan, rudders and handlebar move with the driving. On deep water it makes the hover cars' wake (`cwWater`); on land it blows dust out at the skirt.
- Walls: it bounces off, it is rubber.
- Test on the lake: `LAKE=150,-55,1.57 node tools/vehicles/ride.mjs <outprefix> hovercraft DAY lake` (x, z, heading).
