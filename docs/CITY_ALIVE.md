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

## 2. The map (a proposal, waiting for Colin)
![who lives where](../images/feedback/city_alive/city_map.webp)

To scale. Made by `node tools/citymap/map.mjs out.png` (tables at its top; `city.json` = the live roads and houses, read out of the game). The three planned loops are the ones of `docs/CITY_GROWS.md`, unchanged.

| hero (id) | place | at x, z | |
|---|---|---|---|
| CYANIDE (cyanb) | THE LOCK-UP | -188, 141 | open |
| KURO | MIDNIGHT GARAGE | 174, 149 | open |
| MAMMOTH | THE COLD STORE | 192, -145 | open |
| RODEO | THE CORRAL | 62, 79 | open |
| GRIM (hero_new) | THE HOOK YARD | 0, 86 | open |
| HONEY (cyber4) | HONEY DRIP | 124, -93 | open |
| KILO | THE CHOP SHOP | 8, -141 | its worker builds it (`HERO_HOMES.md`) |
| SEVEN (peaches) | SEVEN'S TOWER | -94.5, 24 | its worker builds it (`HERO_HOMES.md`) |
| STRETCH | THE LONG BAR | 46, 151 | boarded up |
| R0-H4 (r0h4) | THE BOWL | 108, 155 | boarded up |
| FUSE (robot) | RETURNS | 76, -173 | boarded up |
| HAVOC | LAST GAS | -182, -147 | boarded up |
| PEACHES (pink) | HEART REPAIRS | -112, -87 | boarded up |
| ROACH | THE DRAIN | 134, -9 | boarded up |
| BUG | THE HIVE LOFT | -131, 29, a 12 m roof | from the sky |
| BUNNY | THE LEFT EAR | 148, 40, the giant rabbit | from the sky |
| RELIC | THE TEA RAFT | Trinity's lake | needs Trinity |
| MOUSSA | THE SAIL LOFT | by the Lowline's water | needs the Lowline |

- The spots on the ground were picked from the gaps between the houses and the road (5 to 22 m free all round, by the list of solids). Trees, lamps and benches are not in that list, and nobody has stood at each one yet to see how it looks from the road.
- **Trouble:** wasp tower 272, -95 (outside the flyover's corner); guarded corners 222, -50 and 53, -72; robots -36, 37 and 104, -187.
- **Growing:** fill today's city first, then Trinity, the Lowline, the Highline.

## 3. HEROES AT THEIR SPOTS (`src/15j_cityheroes.js`)

Five small open places, each with its hero in it, doing what they do. She turns up within 9 m: the hero looks at her.

| Place | Hero | What they do | City metres | Looks to |
|---|---|---|---|---|
| THE CORRAL | RODEO | rides a neon bull on a spring | 57, 75.4 | -z |
| THE HOOK YARD | GRIM | sits on a crate by his anchor, a hook swings | -5, 86 | -x |
| HONEY DRIP | HONEY | stands at her pot under a dripping hive | 126.5, -90.5 | +z |
| THE COLD STORE | MAMMOTH | arms folded before his ice house | 187, -141.5 | -x |
| HEART REPAIRS | PEACHES (`pink`) | boarded up. Open: she mends a scooter | -106.05, -88.6 | +x |

- **Move one**: `at` + `q` of its row in `CTYH.table`. The ground, the far picture, waking and solids are the city places' (docs/CITY_PLACES.md).
- **Switches** (Perf, VEHICLES/ROADS): CITY HEROES on/off; CITY SHOPS: BOARDED UP / OPEN (rows with `shut: 1`). Both reload.
- **A hero costs** 1 draw, 6000 triangles within 19 m, 1800 to 105 m, still past 48 m; 0.35 MB picture; far, one flat colour a triangle (their paint is thousands of tiny patches: from far it ran together to brown). Not the playable hero: one mesh with a baked round loop, so nothing of the 13 to 33 s load.
- **Whoever she plays as** is not at their own spot.
- **Bake again / a new hero**: a pose in `tools/cityheroes/pose.js`, then `tools/cityheroes/bake.mjs` (its head says how), a def and a row.
- STRETCH was meant to be here too (THE LONG BAR): its spot on the map is behind houses, nobody would see it from the road.

## 4 to 5: to do
Trouble; one sky spot.
