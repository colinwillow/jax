# THE CITY COMES ALIVE (`?sb=street`): rides, heroes, trouble, one sky spot

Colin: *"I wanna just go explore and start building the city and placing things, and I wanna see different vehicles around the city..."*

## 1. Rides round the city (done) · `src/15i_cityrides.js`
Eleven finished cars and bikes, parked at the kerb round the lap, each under a fat pink arrow. Walk up, GET IN, drive off. Switch: Perf VEHICLES/ROADS, **CITY RIDES** (`jax.cityrides`, reloads). Debug: `JAX.cityRides`.

| ride | at (metres from the city's zero, z grows south) |
|---|---|
| CHOPPER | 1, 111 |
| KURO's car | 160, 129 |
| RING bike | 134, 42 |
| RODEO | 72, 66 |
| BATTERGUN | 102, -82 |
| MAMMOTH | 166, -102 |
| FAT WHEELS | 176, -143 |
| RAT | -1, 4 |
| EGG | -135, 7 |
| GUN BUGGY | -130, -10 |
| HOVERCRAFT | -250, -83 |

- **Move or add one:** a row in `CRD.table`: vehicle, the lap's sample, side, metres from the middle of the road, turn. A new vehicle needs a far copy: `node tools/rides/bake.mjs <dir with meshoptimizer>` with `tools/placelive.mjs` up (all ids at once: it writes the whole file).
- **Far:** one painted copy, 1,500 triangles, 1 draw, no picture (`models/vehicles/far_rides.bin`, 353 KB for all). **Near** (38 m): the real one is made, a step a frame, and takes the copy's place. At most two real ones that she isn't using; the rest are thrown away.
- Passing faster than 11 m/s keeps the far copy, unless she heads for it.
- Blown up, it comes back at its spot. Left somewhere, it waits there until she is 130 m away, then stands at home again. The ride that is her own pick is not parked as well.
- `hcPack` (`12zzm_herocar.js`) got faster for this: same result to the last number on five vehicles, 38 to 63 ms down to 6 to 18.

**Measured** (this server, phone upright, LOW, Dec 24): street gate passes. ON against OFF in four views: -0.5 to +3.2 draws; triangles differ by less than traffic does. Longest building step 61 ms (setting the vehicle up; here, on software graphics), the others 18 or less. Three rounds of making and freeing: every count comes back.
**Weak:** that 61 ms step can be a hitch on a phone. On tight bends an arrow is seen edge-on for a moment.
**Not checked:** a real phone, online, sound, driving into a far copy at speed.

## 2 to 5: to do
The map; a hero at their spot; trouble; one sky spot.
