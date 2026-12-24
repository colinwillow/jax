# CITY PLACES: the finished places, standing in the live city (`?sb=street`)

Colin, Dec 23: *"place places, actual buildings, interactive scenes around the city, so you literally run around... a free-roam world done one piece at a time, to explore and find little areas."*

One world, no loading screen: she turns off the lap, the place is there. The city pieces stay their workers' files (`docs/CITY_PIECES.md`, `docs/INSIDE.md`); this page is how one is set INTO the city. Code: `src/12zzzz_cityplaces.js`. Switch: Perf VEHICLES/ROADS, **CITY PLACES: ON / OFF** (`jax.cityplaces`, reloads; OFF = the city exactly as it was). Only `?sb=street`: the story city never sees it. No traffic.

## What stands where (metres from the city's zero, z grows south)
| place | at | how to get in | noticed by |
|---|---|---|---|
| THE CAR WASH | 260, 40, under the lap's flyover | side lane east off the lap at z 83, out at z -3 back on the lap: a bypass of the hook | the WASH sign + arrow on the corner, the sad car hung from the flyover over the lane |
| THE STAIR ALLEY | -97, 147, right after the start line | on foot: up the steps, through the red door under the eye, over a steel bridge, out on the flyover (or down it, by the DOWN sign there) | the UP sign, the purple eye at the top |
| THE CANAL ALLEY | -221, -88, the west straight | on foot: along the quay, out at the back into the yards behind | the CANAL sign, the green fall |
| THE RABBIT (landmark) | 148, 40, the middle of the hairpin, 37 m tall | - | itself; its head follows her |
| THE ARCADE (LAST LIFE) | 189, 11, across from the wash's exit | on foot, through the doors: they open for her | the ARCADE sign at the wash's exit, its front |
| THE LAUNDROMAT (LOST SOCK) | 189, 30, next door | the same | its front, the round door |
| **SEVEN'S TOWER** (claimed Dec 24, being built: `docs/HERO_HOMES.md`) | -94.5, 24: the end of the long straight at x -95, between the bend's billboard and the flyover. Ground taken: x -106..-68, z 1..33 (the tall house at -77, 8 becomes a low one). Its zip cable runs north over the straight to about -105, -46 | a climb on foot, or a plank from the flyover | the only thin tall thing at the end of that straight, one lit window on top, cables to the roofs around |
| KILO'S CHOP SHOP (hero home, `src/12zzzz_bigshop.js` + `src/inside/bigshop.js`, stands since Dec 24; machines and Kilo are next) | x -9..25, z -161..-122, the block at the head of the northbound straight (x 8); lanes at x 8, z -110 and x 0, z -172 | drive straight on where the road bends right, out at the back onto the north straight | two giant arms on the roof that hold a car up |

## Add a place: one row in `CPL.table`
```js
{ id: 'carwash', at: [260, 40], q: 2,            // the def's id, its zero in the city, quarter turns (2 = its -z door looks south)
  ease: 13,                                      // metres over which the hills are levelled round it (keep the street out of it)
  wake: 84, sleep: 125,                          // made / thrown away (metres from its middle, about)
  far: ['sign', 'gantry', ...],                  // the item names that make its far version
  skip: ['deck'], thin: { foam: 2 }, dim: .62,   // items left out; every 2nd shape of one; its day light against the street's
  clear: [[x0, z0, x1, z1]],                     // plain houses that step aside (the city's dice roll on, nothing else moves)
  rows: [[x0, z0, x1, z1, floors, windows, dx, dz]],   // plain houses of the city put back beside it, shops towards dx, dz
  lanes: [{ m: [115, 3, 1], w: 3.2, pts: [...] }],     // m = the street's sample in the middle of the mouth, samples each way, side; the last point = the place's door
  art: [...], artLights: [...], add(A) {...},    // carved street art on walls that face out; extra models in the place's own metres
  mark: { at, bounds, build(A) {...} } }         // the sign at the turn-off
```
- **Ground**: `ST.cp` in `12z_street.js` (null = off): the level pad, the pavement cut at a lane's mouth, the yards tucked under a lane, the flyover's piers (gone inside a place, two legs over a lane). The flyover keeps its own height.
- **Lanes** are real roads of the kit (`name: 'spur'`): wheels, feet and the map know them. Trees, benches and lamps keep out of the mouths.
- **Near**: made in steps of 5 ms a frame (`CPL.ms`); even one big model is cut up (`cplShape`), so the longest step is 9 ms on this server where the kit's own build takes most of a second in one go. Solids, shadow, art and hits come with it and go with it. Never two copies.
- **Far + mark**: 1 draw each, there from the start, so the four programs are compiled under the loading cover.
- **Seen edge-on** (from far along its street) an alley shows its far version even when the near one is there; far versions of alleys end at 125 m, their signs at 150.
- **People** of a place: their own numbers are freed with it (the kit's `opDrop` only takes them out of the scene).
- The place's air, fog and sun are the city's own, at all four times.

### More fields (alleys, indoor buildings, landmarks)
`lv: [x, z]` whose ground level it takes, `up` metres over it; `floor: 1` the place's own floor answers inside its rect (steps, canal bed); `sink` how far the ground is dug under it; `top` over this height she is not in it; `set: {}` laid over the def (`through: true` = the stair alley's own doorway at the top; here it also opens for her from the front); `ramps: [[x0, z0, x1, z1, h0, h1]]` floors outside the rect (the bridge); `backs: 1` its houses get backs, for whoever walks behind them; `gap: [sample, side]` the flyover's parapet left out there: open to her feet while the bridge is there, always a wall to a car.
Indoor (`inside: 1, size, card`): `INS.open` / `INS.kit.drop`, one at a time; from far a box with a picture of its front (`textures/inside/cards.webp`, four times of day, baked by `python3 tools/placecards.py` with the live tool up).
Landmarks: `CPL.lands = [[id, x, z, turn, size]]`, ids from `docs/ASSETS.md` section 6.

**Indoor buildings open without a stall** (`at.slow` in `src/inside/kit.js`, details in `docs/INSIDE.md`). `jax.cityinside` = `OFF` leaves the two out. In a room the street's camera rule (`rdCamClear`, which lifts the camera over houses) is off.

**The city from inside a house** (`cplVeil`, `CPLS`): while the camera is in a room, the street is drawn only where an open door or the hole in the roof shows it, and at most 220 m far; put back right after each picture, nothing is freed. A room says where its hole is with `R.holeR` (`K.shell` sets it; a room with a hole and no `holeR` is left alone). Doors shut: 205k to 66k triangles. Looking out through the arcade's door: 181 to 208k, was 230 to 255k. Checked by drawing the same moment with and without it: no pixel differs but a speck at the far end of the street and hairline cracks round the doors.
**A place with its own bed** (`sink`): the street's ground is cut out under it (`ST.cp.hole`), it used to poke through the canal's water at the back.
**Alley mouths**: `cplMouth(A, { x1, h, seed, awn })`: foot stones, a stacked corner, a broken top, pipe, leaning planks, from pieces already loaded.
**The eye signs** (`src/street/eyes.js`, showroom row EYE SIGNS): `signs: [[kind, x, y, z, turn, opts]]` in a place's def, made by `opEyes`. `grin` over the red door in the stair alley, `three` over the canal alley's mouth, `sleepy` over the door at the top, seen from the flyover. All break in parts and grow back. Options: `city: 1` only in the city, `sees` how far it looks, `poke` what a hit does.
**The canal**: front steps up from the bed (every pocket has a way out), and at the back way out THE CATCH: hit the crank, a chest with teeth comes up and spits out loot (rich the first time, a little after that; it bites again after about 25 s).

## Measured (`tools/route.mjs street --counts`, ON against OFF, Dec 24)
Worst look 146 draws / 281k triangles against 134 / 261k (the city alone is over the 220k limit there); moving 131 / 212k against 125 / 205k. Textures at the start +1.3 MB, near an alley about +4, near the wash about +13. Longest building step 11 ms. Three rounds of waking and sleeping both alleys: every count comes back.

With the arcade and the laundromat (Dec 24, one run each on the same code): worst look 177 draws / OFF 172 (**over the 160 limit; the city alone already is**), average draws 113 / 113, moving 116 / 114 draws and 191k / 189k triangles, textures at the start +1.3 MB. In the rooms 77 to 111 draws, 157 to 230k triangles, textures 182 MB. Loading time differs more between runs than between ON and OFF.

**Textures, all places together (Dec 24, LOW, the same walk with CITY PLACES on and off, everything of mine loaded): +3.9 MB.** It was about +19. How: the shops' sheets, the surfaces, the noise, the far cards and the rabbit's sheet are compressed copies (`tools/inside_ktx.mjs`: run it after `inside_pack.py` or `placecards.py`); every open-air place shares one shadow map (384) and one sign sheet (320), `CPL.kits`; the shops' light grids are half as wide. Nothing of it is freed when she walks away, so nothing is made twice. The memory tool had counted 16-bit depth double.

## Handover (Dec 24)
Done: the wash, the arcade, the laundromat, the stair alley, the canal alley, the rabbit; three eye signs; the alley mouths; the canal's steps and its chest; the drains at the wash's doors.
**Costs, phone upright, LOW, night (peak of a frame):** flyover beside the sleeper 189 to 203k triangles (was 245 to 273k: seen from there the stair alley is now its far version, `behind` in its row); arcade looking out 181 to 208k; the wash's exit to the west 201 to 223k; before the wash's doors 167 to 233k; canal from its back exit once 269k, a few metres back 183 to 199k; the top of the stair alley looking down 246k. The start view is 253 to 258k and about 5k of it is ours: the houses, the road ribbon and the shop fronts are the heaviest there.
**A far version always stands whole** (`A.whole`): its parts are not left out one by one by the last camera, which left a hole in the street when the view jumped.
**Measuring trap:** `cplTick` sets `A.root.visible` every frame, so hiding a place by hand for a test does nothing. Set `CPL.off = 1` first.
After a change to the shared kit open the sandboxes too (`?sb=canal`, `stairalley`, `arcade`, `laundry`, `carwash`): the signs broke two of them for a while and the city did not show it.
Next, if somebody goes on: the canal's back view and the stair alley's top under 220k; SHOES (street-cable) stands only in the showroom, so it does not pop in the city.

## Not checked
A real phone; sound; how the places look from a car since the signs; memory ON against OFF with the signs; how many triangles the two mouth frames add; the car wash's sandbox after the last changes; a car driven at the bridge's gap (the wall's bit was read, not hit).

## Next (map: `images/feedback/cityplaces/map.png`, drawn by `tools/placeplan.py`)
- Built and waiting, with a rough spot (not surveyed): the Nap Yard (-47, -64), the noodle lane (50, 9), the workshop (130, -14), the cinema (-150, -116).
- **Ways to the race tracks, for Colin to choose** (nothing built): R1 the race track, straight on at the flyover's bend (214, -84), the drive in `docs/LONG_DRIVE.md`; needs two road worlds at once, test that on his phone first. R2 the cube race, a cabinet in the arcade. R3 the water track (`?sb=pieces`), the pipe at the canal's end. R4 the fun track, a hole beside the rabbit. R2 to R4 can start behind a short fade, one world let go before the other loads.

## Tools
- `node tools/placelive.mjs &` boots the city once (about 95 s here), then takes views and code over http; see its head.
- `python3 tools/placemap.py`, `python3 tools/placesheet.py`: the plan drawing, a contact sheet.
