# THE STRANGE HERO CARS

Every hero gets their own vehicle, and each does ONE thing no other does. The line-up is in `docs/HERO_KITS.md`; the drawings are `images/reference/bigpush/herocars/lineup.webp` and `lineup2.webp`. They stand on the hero car of `docs/HERO_CARS.md`: same crate, same unfolding, same damage, same paint shop, same controls.
See one: play that hero in `?sb=drive&car=hero`, or `?sb=showroom&piece=<hero>-car` (each has one more button there, its own move).

## Done
| hero | vehicle | what only it does | code | size |
|---|---|---|---|---|
| STRETCH | THE LONG ONE, a 9 m limousine on 8 wheels, hot tub with no water | the back half hangs on a joint: straight like a train, in a bend it swings out and sweeps who stands there | `12zzm_hs_stretch.js` | 20.3k triangles near, 11.7k far |
| FUSE (id `robot`) | THE VAN, tall and tired, one round orange eye like his own | the handbrake drops its back wall: a ramp that drags over the road in sparks, and his junk (tyre, crate, chair) tumbles out and hits who follows | `12zzm_hs_van.js` | 20.2k near, 9.6k far |
| ROACH (id `roach`) | THE FLAT ONE, six wheels taller than the flat body between them, plates like a cockroach's back | it has no upside down: in a barrel roll the hull turns half a circle more than the car, lands on its bone belly and drives on; the next roll turns it back | `12zzm_hs_flat.js` | 17.4k near, 10.0k far |
| SEVEN (id `peaches`) | THE NEEDLE, six metres long and as thin as a coffin, a rocket at one end | the fastest and the widest in a bend; the handbrake held on a straight throws out two parachutes, in a bend it is only a handbrake; the nose unfolds like a carpenter's ruler | `12zzm_hs_needle.js` | 14.7k near, 7.4k far |
| PEACHES (id `pink`) | THE SCOOTER, 2.6 m, three fat wheels, a heart bomb in its sidecar | the handbrake lets go of the heart: it rolls on with a lit fuse and blows up; on two wheels the scooter is quicker and leans into the bend; a new heart folds out | `12zzm_hs_scooter.js` | 15.0k near, 7.1k far |

## How one is made
- `src/12zzm_hs.js` = the kit: hulls, bolts, rams, hoses, coils, turned shapes, wheels (`hsSide`, `hsLoft`, `hsBlock`, `hsLathe`, `hsWheelKit` ..), poses (`hsP`, `hsShow`), limbs, the showroom row (`hsShowRow`).
- A row in `HCSETS` as for the other cars, and more: `base` (its own frame), `limbs: true` + `limb: 'name'` on a part (that part and all that hangs on it move as one, `hsM('name')` is its matrix), `wheelW`, `wz`, `shop { name, size, z, uni, st }`, `made(V, root)`, `tick(V, dt, k)`, `rig(V)`, and `view()` for the tools and the showroom.
- What stands above the line `//@GAME` runs without the game: `node tools/hs_view.mjs '[{"car":"stretch","yaw":40,"bend":0.6}]' out.jpg` takes ten seconds.
- In the game by a script: `node tools/hs_shots.mjs <out prefix> <hero> steps.json`.
- Paint: `python3 tools/herocar_sheet2.py <name>`, `python3 tools/herocar_crate.py <name>`, `python3 tools/paintshop/make.py car:<name>`.
- IN THE PAINT SHOP a part is painted only if its NAME is one the shop knows (`HCPP` in `12zzr_carpaint.js`: bonnet, door, tail side, tail plate ..) and it uses that row's cells. A strange car says so in its row: `shop.as: [[/^back /, 'door'], ..]`. Do not rename the part itself to `door`: the frame splits a part called `door` into tiles. Without it only the wheels, seat and lamps change (it was so for FUSE, ROACH and SEVEN until this build). Look: `images/feedback/bigpush/vehicles/painted_three.jpg`.
- `python3 tools/hs_contact.py` puts a contact sheet together.

## STRETCH: the tail
The tail is a weight on wheels with its own heading in the world (`HSLM` in `12zzm_hs_stretch.js`): `grip` + `mu` = how the road holds it (`muB` on boost or handbrake), `k` + `c` = how the joint pulls it straight, `max` = where the bellows stop it. It feels walls and finds the road under its own axles. The road feels his front wheels wider apart than they are drawn (`geo.track`), or he would roll over.

## FUSE: the ramp and the junk
- `HSVN` in `12zzm_hs_van.js`: `hold` = how long the ramp stays down after the handbrake, `again` = seconds between two loads, `dmg`, `life`. The ramp is the limb `ramp`; it stops where the road is, so it lies right on a slope. Six loose meshes for the junk, hidden when unused.
- What the road feels is wider than what is drawn (`geo.track` 1.14, drawn `HSVN.tr` .93), and `drive.rollTurn` .034: at .05 it fell on its side in every full bend.
- Paint: `python3 tools/vehicles/paint_van.py`, then `tools/herocar_crate.py van`, then `tools/paintshop/make.py car:van`. Drawing: `images/reference/bigpush/vehicles/needle_van_flat.webp`.
- Open: another car can NOT drive up the ramp or jump off it yet (it is only drawn); nobody can ride in the back; not checked on a real phone, online or in the city.

## ROACH: no upside down
- `HSFL` in `12zzm_hs_flat.js`. The hull is one limb (`hull`) that is the same shape above + below; the seat, hoop and screen stay upright in a ring in its middle. `HS.x.side` counts half turns (odd = belly up), read from the car trick's own progress (`V._tr.cur`, roll only). Folding the car puts it back.
- The middle axle is the limb `mid`: it follows the ground by itself and is only drawn, the car's physics still has four wheels. The feelers and the rag (`ant`) lag behind what the car does.
- Not done: a real crash onto the roof still uses the game's own righting; the body does not duck under low things.
- Paint: `python3 tools/vehicles/paint_flat.py`, then `tools/herocar_crate.py flat`, then `tools/paintshop/make.py car:flat`. Sheet: `images/feedback/bigpush/vehicles/flat.jpg`.

## SEVEN: the rocket and the two parachutes
- `HSND` in `12zzm_hs_needle.js`: `vIn` = slower than this they stay in their bags, `wait` = how long the handbrake must be held, `drag` x speed squared up to `dragMax`, `again` = seconds until they are packed. They are cut loose when the handbrake is let go, in a bend (`V.yr`), in the air never opened, or almost standing.
- The handbrake in a car today: right thumb pulled down + held, X on the pad, Space on keys (test it with a real Space key, `DRV.hbTouch` is reset every frame).
- UNEVEN WHEELS: `hsNdWheel(g, front)` makes the framework's own four wheels small + thin or fat after they are put; a car's `view()` may return `fix: f` and the showroom + `tools/hs_view.mjs` use it. They stay real wheels, so they fly off when it breaks.
- `drive`: top 43, arcR 9.5, arcA 31 (the others: 31..36, 4.9, 42).
- The ordinary brake held hard opens them too, after `waitB` seconds. Not done: the chutes catch nobody.
- Paint: `python3 tools/vehicles/paint_needle.py`, then `tools/herocar_crate.py needle`, then `tools/paintshop/make.py car:needle`. Sheet: `images/feedback/bigpush/vehicles/needle.jpg`.

## PEACHES: three wheels and the heart
- `HSSC` in `12zzm_hs_scooter.js`: `wait` = how long the handbrake is held, `vMin`, `push` = how much faster than her it leaves, `fuse`, `R2` + `dmg` of the blast, `again` = until a new heart folds out, `lean` + `top` without it.
- The road still feels four wheels; `hsScWheel` puts the drawn ones on the middle line and under the sidecar and hides the fourth. The lean is only drawn (`vehOrient`), about the line the tyres stand on.
- New for every car: `seat: { kit }` = its own seat, `geo.ped` = where the feet stand, `geo.head: .1` = the seat never rises for a small hero, a hook in `hgWheel` for hands on a bar.
- The heart is its own piece in the paint shop. Not done: the heart hurts no other car's driver by name (it uses the game's `explode`), hovering it shows the ordinary four thrusters, no second rider.
- Paint: `python3 -B tools/vehicles/paint_scooter.py`, then `tools/herocar_crate.py scooter`, then `tools/paintshop/make.py car:scooter`. Sheet: `images/feedback/bigpush/vehicles/scooter.jpg`.

## Open on STRETCH
- 9 m long: it meets kerbs and walls easily, and at full lock a fast bend can lift its wheels for a moment.
- The tail lamps are small at phone size.
- The plan's six passengers are not in; only the driver sits in it.
- Not checked: a real iPhone, online play, the city with traffic, the tail's end against a wall (built, never tested by itself), DREAM light in the drive lot.

## Handover (Dec 23): paused after STRETCH, nothing half-built
- **Next: KILO, THE ROLLER** (6.4 x 2.8 x 3.4 m, a steel drum in front, two tyres behind; flattens robots, wrecks and block walls, flat robots stay on the drum for a turn or two). Not started. Its drawing is in `lineup2.webp`.
- **Not ours:** BUG, THE EGG is made by the vehicles worker as its flyer. GRIM, THE CHOPPER waits for Colin's own motorcycle pictures.
- **After that**, by the size table: BUNNY, HONEY, HAVOC, then R0-H4, MOUSSA, RELIC (PEACHES is done: the scooter). No code yet for these three, but each has its drawing: `images/reference/bigpush/vehicles/digger.webp`, `sailer.webp`, `raft.webp`. FUSE, ROACH and SEVEN are done by the vehicles worker (one sheet: `images/reference/bigpush/vehicles/needle_van_flat.webp`).
- Pictures: 2 of the 4 allowed are used.
- Testing: `tools/hs_shots.mjs` hides the page's panels; start it with `UI=1` for the paint shop, whose camera is aimed by them. `JAX.hs.mob(x, z)` puts an enemy at a place in the car's own frame. In the showroom, step a piece with `JAX.show.S.P.tick(.05)`: the software renderer is too slow to wait for a move.
- `python3 tools/herocar_crate.py` always with a car's name: without one it writes everybody's textures again.
