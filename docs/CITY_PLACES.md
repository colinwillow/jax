# CITY PLACES: the finished places, standing in the live city (`?sb=street`)

Colin, Dec 23: *"place places, actual buildings, interactive scenes around the city, so you literally run around... a free-roam world done one piece at a time, to explore and find little areas."*

One world, no loading screen: she turns off the lap, the place is there. The city pieces stay their workers' files (`docs/CITY_PIECES.md`, `docs/INSIDE.md`); this page is how one is set INTO the city. Code: `src/12zzzz_cityplaces.js`. Switch: Perf VEHICLES/ROADS, **CITY PLACES: ON / OFF** (`jax.cityplaces`, reloads; OFF = the city exactly as it was). Only `?sb=street`: the story city never sees it. No traffic.

## What stands where (metres from the city's zero, z grows south)
| place | at | how to get in | noticed by |
|---|---|---|---|
| THE CAR WASH | 260, 40, under the lap's flyover | side lane east off the lap at z 83, out at z -3 back on the lap: a bypass of the hook | the WASH sign + arrow on the corner, the sad car hung from the flyover over the lane |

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
- The place's air, fog and sun are the city's own, at all four times.

## Tools
- `node tools/placelive.mjs &` boots the city once (about 95 s here), then takes views and code over http; see its head.
- `python3 tools/placemap.py`, `python3 tools/placesheet.py`: the plan drawing, a contact sheet.
