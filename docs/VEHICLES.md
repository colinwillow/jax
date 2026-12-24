# VEHICLES THAT BELONG TO NOBODY (the fleet)

The hero cars are in `docs/HERO_CARS.md`. These stand in the drive lot (`?sb=drive`), in the row beside the buggy, and in the showroom. All of them are our own pieces on the hero cars' frame, so they unfold from their crate, break piece by piece, blow up and come back like every other car.

| | where | shape | paint | design sheet |
|---|---|---|---|---|
| **GUN BUGGY** | `?sb=drive`, at the end of the row of cars; `?sb=showroom&piece=gun-buggy` | `src/12zzr_gunbuggy.js` | `tools/vehicles/paint_gunbuggy.py` | `images/reference/bigpush/vehicles/gun_buggy.webp` |
| **HOVERCRAFT** | `?sb=drive`, left of the row, nearest the lake; `?sb=showroom&piece=hovercraft` | `src/12zzr_hovercraft.js` | `tools/vehicles/paint_hovercraft.py` | left half of `images/reference/bigpush/vehicles/hover_and_egg.webp` |
| **THE EGG** (flyer) | `?sb=drive`, left of the row, past the hovercraft; `?sb=showroom&piece=egg` | `src/12zzr_egg.js`; flies in `src/12zzzzz_eggfly.js` | `tools/vehicles/paint_egg.py` | right half of `images/reference/bigpush/vehicles/hover_and_egg.webp` |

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

## THE EGG
A one-seat flyer. The buttons are the cars' own, as they are when a car is in the air (its in-air jets):

| | thumb | pad | keys |
|---|---|---|---|
| go, turn, stop (let go = it hangs where it is) | left stick | left stick, triggers | W A S D |
| climb | right thumb rests | A held | Space held |
| one step up (4 m) | tap | A tapped | Space tapped |
| down, on to the skids | pulled down | X | K |
| boost: fast with the stick forward, else up | flick up | B / R3 | Shift |
| barrel roll + a dash aside | flick aside | a short X with the stick aside | J / L |

- Numbers: `EGF` (`up`, `dn`, `step`, `ceil` = metres over the floor, `top`, `acc`, `turn`, `slide`, `bank`). `EGGG` = its shape.
- It keeps its height, rises over what comes up slowly, and treats what stands higher than its belly as a wall (it bounces off).
- She gets out: it lands by itself. One fan shot off: it leans, turns and sinks to a low hover. Both: it falls.
- The skids sit on springs. The fans tilt up to hang and forward to go.
- NOT YET: the fun track's flight rings do nothing for it, and it has no gun of its own.
- Tests: steps `fly`, `swoop`, `limp` in `tools/vehicles/ride.mjs`.

## Handover of the vehicles worker (Dec 24)
Done, in this order: Rodeo's truck, the two-seat gun buggy, the hovercraft, the egg flyer, then three hero cars on the strange cars' kit: FUSE'S VAN, ROACH'S FLAT ONE, SEVEN'S NEEDLE (`docs/HERO_CARS_B.md`). Contact sheets: `images/feedback/bigpush/vehicles/`.
Open:
- Nothing here was tried on a real phone, online, or in the city.
- The van's ramp is only drawn: no car can drive up it, nobody rides in the back. The Needle's chutes catch nobody and open on the handbrake only.
- The Flat One's middle wheels are drawn (the road feels four). A real crash onto its roof still ends in the game's own righting.
- The four fleet vehicles are not in the paint shop.
- Heroes still without a car: KILO, BUNNY, HONEY, HAVOC (the strange cars' worker), then PEACHES, R0-H4, MOUSSA, RELIC.
- The drive lot stands at 160-167 draws and 207-224k triangles in the LOW upright view: at the budget before one more thing is put there.
