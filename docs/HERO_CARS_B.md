# THE STRANGE HERO CARS

Every hero gets their own vehicle, and each does ONE thing no other does. The line-up is in `docs/HERO_KITS.md`; the drawings are `images/reference/bigpush/herocars/lineup.webp` and `lineup2.webp`. They stand on the hero car of `docs/HERO_CARS.md`: same crate, same unfolding, same damage, same paint shop, same controls.
See one: play that hero in `?sb=drive&car=hero`, or `?sb=showroom&piece=<hero>-car` (each has one more button there, its own move).

## Done
| hero | vehicle | what only it does | code | size |
|---|---|---|---|---|
| STRETCH | THE LONG ONE, a 9 m limousine on 8 wheels, hot tub with no water | the back half hangs on a joint: straight like a train, in a bend it swings out and sweeps who stands there | `12zzm_hs_stretch.js` | 20.3k triangles near, 11.7k far |

## How one is made
- `src/12zzm_hs.js` = the kit: hulls, bolts, rams, hoses, coils, turned shapes, wheels (`hsSide`, `hsLoft`, `hsBlock`, `hsLathe`, `hsWheelKit` ..), poses (`hsP`, `hsShow`), limbs, the showroom row (`hsShowRow`).
- A row in `HCSETS` as for the other cars, and more: `base` (its own frame), `limbs: true` + `limb: 'name'` on a part (that part and all that hangs on it move as one, `hsM('name')` is its matrix), `wheelW`, `wz`, `shop { name, size, z, uni, st }`, `made(V, root)`, `tick(V, dt, k)`, `rig(V)`, and `view()` for the tools and the showroom.
- What stands above the line `//@GAME` runs without the game: `node tools/hs_view.mjs '[{"car":"stretch","yaw":40,"bend":0.6}]' out.jpg` takes ten seconds.
- In the game by a script: `node tools/hs_shots.mjs <out prefix> <hero> steps.json`.
- Paint: `python3 tools/herocar_sheet2.py <name>`, `python3 tools/herocar_crate.py <name>`, `python3 tools/paintshop/make.py car:<name>`.
- `python3 tools/hs_contact.py` puts a contact sheet together.

## STRETCH: the tail
The tail is a weight on wheels with its own heading in the world (`HSLM` in `12zzm_hs_stretch.js`): `grip` + `mu` = how the road holds it (`muB` on boost or handbrake), `k` + `c` = how the joint pulls it straight, `max` = where the bellows stop it. It feels walls and finds the road under its own axles. The road feels his front wheels wider apart than they are drawn (`geo.track`), or he would roll over.

## Open on STRETCH
- 9 m long: it meets kerbs and walls easily, and at full lock a fast bend can lift its wheels for a moment.
- The tail lamps are small at phone size.
- The plan's six passengers are not in; only the driver sits in it.
- Not checked: a real iPhone, online play, the city with traffic, the tail's end against a wall (built, never tested by itself), DREAM light in the drive lot.

## Handover (Dec 23): paused after STRETCH, nothing half-built
- **Next: KILO, THE ROLLER** (6.4 x 2.8 x 3.4 m, a steel drum in front, two tyres behind; flattens robots, wrecks and block walls, flat robots stay on the drum for a turn or two). Not started. Its drawing is in `lineup2.webp`.
- **Not ours:** BUG, THE EGG is made by the vehicles worker as its flyer. GRIM, THE CHOPPER waits for Colin's own motorcycle pictures.
- **After that**, by the size table: BUNNY, HONEY, FUSE, HAVOC, SEVEN, then PEACHES, R0-H4, MOUSSA, RELIC, ROACH.
- Pictures: 2 of the 4 allowed are used.
- Testing: `tools/hs_shots.mjs` hides the page's panels; start it with `UI=1` for the paint shop, whose camera is aimed by them. `JAX.hs.mob(x, z)` puts an enemy at a place in the car's own frame. In the showroom, step a piece with `JAX.show.S.P.tick(.05)`: the software renderer is too slow to wait for a move.
- `python3 tools/herocar_crate.py` always with a car's name: without one it writes everybody's textures again.
