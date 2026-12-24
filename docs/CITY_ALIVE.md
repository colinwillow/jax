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
- **Trouble** (built, section 4): wasp tower 272, -95; guarded corners 222, -50 and 53, -72; robots -36, 37 and -208, 90 (104, -187 was inside a house).
- **Growing:** fill today's city first, then Trinity, the Lowline, the Highline.

Already there, above the start straight: **THE LAST SHOP** at (5, 147), 56 m up (docs/SKY_SECRETS.md). Ways up: the hero cannon on the street at (-12, 104), section 5; the jetpack on the noodle house's roof.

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

## 4. TROUBLE (`src/15k_citytrouble.js`)

| Spot | City metres | Who | Reward |
|---|---|---|---|
| patrol | -36, 37 | 3 little walkers | 8 volts + a roll |
| lookout | -208, 90 | a gunner, a scout | the same |
| THE WASP TOWER | 272, -95 | the tower on a 5 m pylon, 12 little wasps; a crate and a ledge lead up | the same |
| corner 1 | 222, -50 | shield carrier, gunner, walker | the crate between the shields |
| corner 2 | 53, -72 | 2 walkers, a mine dog | the crate |

- **The machines** are the hive kit's own (docs/HIVE_BALL.md, ROBOTS.md, SWARM.md) on the enemy side, so cyan. The old golems and wasps stay frozen in the city (`ENEMY.on` is false there).
- **Rules** (`CTRB`): made within 62 m of her, gone past 84. They guard their spot (swarm order DEFEND, never more than about 10 m from it) and fight only somebody within `see`, on foot or slower than 13 m/s. Past at racing speed: left alone. One hit on her in 1.1 s from the whole spot, none while she sits in a car. Driving into them breaks them. Fists, shots, blasts and her own robots work.
- **Beaten**: quiet for 240 s, counted only while she is away. A crate taken without a fight comes back after the same time.
- **Add or move one**: a row in `CTRB.table`. Look for ground that is seen from the lap: much of the open ground is hidden behind houses.
- **Cost** on LOW: at most the 2 nearest robots in full (6 to 10k triangles, 2 draws each), the others 1 draw, 2.7 to 2.9k; shields or pylon 1 draw, 1.5k from far. No shadows from the robots. Six rounds of coming and going: every count stays.
- **Switch**: Perf VEHICLES/ROADS, CITY ENEMIES (`jax.cityenemies`), reloads. Debug: `JAX.cityTrouble.stat()`.
- Not built: online (each player has their own), a name or a voice for them.

## 5. THE WAY UP (`src/15m_citycannon.js`)
The hero cannon we already had (`cannon`, src/13d_toys.js) stands beside the start straight at (-12, 104), on a round of planks under a sign UP. USE: she climbs in, the fuse burns, about 4 s of flight, and she lands on the deck of THE LAST SHOP (docs/SKY_SECRETS.md), facing its open door. No second sky place: the shop is finished and has the reward (her first good is free; the chest holds the bigger jet tank).
- Tested by script: 4 flights of 4 land at (5.5, 56, 144); top of the arc 63 m; 9 m clear of the rafts; the flyover's edge is 4 m west of the arc.
- TO MOVE IT: `SKYC.at`. Three things must hold: north of the deck; inside 90 m of it (the deck exists only while she is near and high up); the arc clear of the two rafts at (0, 32, 114) and (15, 44, 124).
- The street gate has no view that shows it: its cost was measured by hand, see the table.

| night, LOW, upright | without | with |
|---|---|---|
| 60 m down the road | 137 draws / 244k | 139 / 249k (over 220k either way) |
| 25 m | 112 / 224k | 115 / 231k |
| 12 m | 108 / 200k | 110 / 204k |

- Not checked: a real iPhone, a real press of USE, sound, online, what a second player sees of the flight.
- Pictures: `images/feedback/city_alive/cannon_*.jpg`.

## 6. THE CITY DURING A RACE (`src/15n_cityrace.js`)
**`cityRace(true)`** before the grid, **`cityRace(false)`** after the podium (also `JAX.cityRace`; `?race=1` on the street's page starts with it on; Perf, VEHICLES/ROADS has a button).
- Gone: the robots, the wasp tower, the crates, the hero cannon. Light: every open place is its far picture (1 draw), the heroes stand still in their 1800-triangle version.
- The corners' steel shields stay as scenery: they are solid and off the racing line. The parked rides stay their far copies anyway while she is faster than 11 m/s.
- Tested by script at three spots, twice each: all gone in 2.5 s, all back in 5 s, nothing left behind. NOT called by any race yet: CITY LAP has no race today.

**Seen from how far (LOW)**: a row of `CPL.table` may say `see: metres`; the open places here 140, the corners and the pylon 120, parked rides 130 (they were 420 and 200).

**HONEY's evening view, sideways** (the 167 draws / 299k in the first report was one peak reading, not seen again): 89 to 97 draws / 122 to 145k with everything of this file, 88 to 94 / 111 to 134k without. From the same spot TOWARDS THE ROAD the city is over budget by itself: 175 to 178 / 298 to 311k without anything of this file, 177 / 296 to 300k with it. Biggest there: city blocks 30 draws / 65k, the road ribbon 17 / 46k, downtown's far picture 31k.

## HANDOVER
All five steps are in. One file per step, one table per file, so a place moves or goes by one row:
| what | file | table | switch / debug |
|---|---|---|---|
| rides | `src/15i_cityrides.js` | see 1 | see 1 |
| heroes | `src/15j_cityheroes.js` | `CTYH` | see 3 |
| trouble | `src/15k_citytrouble.js` | `CTRB.table` | Perf: CITY ENEMIES · `JAX.cityTrouble.stat()` |
| during a race | `src/15n_cityrace.js` | the rows of the others | `cityRace(true / false)` |
| the cannon | `src/15m_citycannon.js` | `SKYC` | `JAX.cityCannon.use()` |

Open:
1. WAITING FOR COLIN: the map (section 2), a bigger layout, and what gets locked or boarded up.
2. Over the LOW budget (160 draws, 220k triangles) in some views, with or without these places: guarded corner 1 from the road, and most sideways views.
3. Never tried on a real iPhone, or with two players: robots are each player's own.

## FINDING THINGS, and the alley's city is this city (src/15r_cityfind.js, 12zn_out.js)
- **Why Colin's city was empty:** places, downtown, rides, heroes, trouble, the cannon and the sky shop were each switched on by the address `sb=street`. Through the alley's mart the address is `sb=nightalley`, so he got the bare road. They now follow ONE constant, `CITYX` (12z_roads). A new thing of the city: gate it on `CITYX`, never on the address. Perf MISC: THE ALLEY'S CITY FULL / BARE.
- **How it loads there** (12zn_out): `wkoMake` builds the STREETS first, then `yield 'core'` = the front door may open (`WKO.ready`). Behind that comes the late part, `wkoLate`: far places, her cars, last the rides (they come over the net; no download ever holds the door). `WKO.all` = everything stands; whatever is finished only when she is already outside stays unseen until it is whole, then comes in an eighth a frame.
  - **When** (`wkoPace`): from 2.5 s after the alley stands, 1.5 ms a frame (2.5 standing, every third frame running), only in a frame no longer than usual, never while the puzzle's camera flies. Puzzle door open: 4.5 to 7 ms. In the shop with the streets unfinished: 9 to 12.
  - **Under the loading cover:** what can't be cut in pieces, with its shader programs (her cars, the truck, landmarks, the cannon's, canal's and stair alley's far copies).
  - **A new builder in the chain must `yield` every few ms** and leave the shared state (`MK`, `stBk`, `ST.det`, `RDK.ds`) clean at every yield: the game runs in between. `JAX.wko.WKO.stats`: steps, `worst` ms, `at` which step.
  - Headless: 1,934 steps, 2.6 s of work in all; somebody who runs straight through waits 0 s at the door.
- **Marks on both maps** (`CFD`): made from the tables (`CPL`, `CRD`, `CTRB`), so a new row shows up by itself. House = place, heart = hero, wheel = ride, arrow = the way up, cyan = robots. The nearest one she has not been to sits on the mini map's edge; been to = dim (`jax.cityseen`, `JAX.cityFind.forget()`).
- **The mast** (`CFDM`): neon planks 35 m from the mart's door, their arrows are hand set for a reader who comes OUT of that door. One mark a place: it hangs on the cannon's row.
- **Parked cars far off** go without coils, cabins and small faces (`tsFarCars`, from the base game): about 7 draws + 16k triangles less at the door.
