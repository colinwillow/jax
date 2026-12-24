# THE SKATE DISTRICT (Colin, Dec 24)

A small urban block with a country edge that is a skate park first and a race second. `?sb=skatetown` (the grey build of CANAL STREET, below).

Plans: `images/feedback/skatetown/plans_all.jpg`. Dark = street, 7 m wide; numbers = park pieces (green ring easy, orange middle, red daring); A to D = ways through the park in a race.

| | what makes it fun | street | one street lap, worked out |
|---|---|---|---|
| CANAL STREET | a drained canal cuts through the whole block: drop in anywhere, carve it, pop out where you like | 628 m, 0 to 8.5 m (raised at the farm end, Dec 24) | 32 s |
| TWELVE STEPS | the block lies on a hill: roll in at the farm on top, everything carries you down to the plaza | 574 m, 0 to 9 m | 27 s |
| UNDER THE FLYOVER | two streets cross in the middle and everything happens under the flyover | 582 m, 0 to 5 m | 29 s |

**Pick: CANAL STREET.** The canal is one long thing you see from every piece, so a way on is always in sight, and it works for blades, skateboard and hoverboard alike.

The lap times come from her measured skates on a clean line. In the game the street of CANAL STREET is a 28 s lap (test pilot), under the 40 to 50 s asked for. Agreed: short laps are fine, the race is two of them.

`node tools/skatetown/run.mjs` checks (one crossing with room under it, slopes, nothing standing in the street), `node tools/skatetown/draw.mjs images/feedback/skatetown` draws; the plans are in `plans.mjs`.

## The grey build
Free skating when you come in: no clock, no rivals. Within 26 m of the start line a RACE button comes up; LEAVE and FREE SKATE bring you back. Blades, skateboard and hoverboard all ride it.

| piece | what it does (measured with a test pilot) |
|---|---|
| THE CANAL | runs downhill through the whole block, 3 m deep, curved sides up to 55 degrees, its ends run out flat |
| THE POOL | 2.9 m deep; long ways you fly out of it, across it is tight |
| QUARTER PIPES (two, by the street) | 3.2 m; at 15 m/s 1.2 s in the air: a flip or a held grab |
| THE WALL (east) | two 4.4 m pipes back to back, 26 m long: ride along it or over it |
| UNDER THE BRIDGE | a half pipe, 2.8 m deep |
| ROOF TO ROOF | a ramp off the street, a 4 m gap (at 17 m/s no jump needed, slower = jump) |
| THE LONG RAIL | 50 m from the second roof over the canal to the pool |
| THE FARM LINE | up onto the red shed, its rail down into the canal: the long downhill line |
| THE LONG STEPS, STAIRS WITH THREE RAILS, DOCK GAP, PLANTERS, DIRT JUMPS, OVER THE CANAL (orange kicker) | |

**The race**, two laps, three rivals, a ghost of your best lap. Four checkpoints a lap (yellow gate = the next one); any way between two of them counts.

| way | lap (street 27.5 s) |
|---|---|
| up the canal end | 25.9 |
| ramp and roofs | 23.9 (before the roof was lengthened) |
| over the canal by the orange kicker | 27.0 |
| the rail down off the bridge | 22.9 |
| all four, clean | 17 to 22 |

Street only = last (57.5 s against 52.4, 52.9 and 55.5). All four = first by 6 s.

Cost, phone upright, in the race, measured again Dec 24 at 29 spots with straight-edged ramps: at most 72 draws, 187k triangles. (The first count was 86 draws, 211k; why it was higher was not looked into.) Textures 118 MB after some riding, phone settings, in the test browser. Ground: 1868 probes, no hole; rails: 697, no hole. That is a probe of what throws and shots ask, not thrown grenades. Not tested: a person's thumbs, a real phone.

**How it is made** (`src/12zzz_skatetown.js`, the street's numbers in `12zzz_skatetownline.js` out of `tools/skatetown/togame.mjs`): a piece is one line in `SKTNF` (a dug trench `sknDig`, a ramp `sknUp`), a `sknBox` or a `sknRail`. Everything dug or put on the ground goes into one half-metre grid that `rdTerrAt` answers with the road kit's ground, so skates, feet, throws and shots meet the same surface. Quarter pipes are the skate park's (`skpQP`, which can now stand on ground that is not at 0). Rivals, ghost, rails and camera are the derby's.

Next: Colin skates it; then the look: plan in docs/SKATETOWN_LOOK.md.

Pictures: `images/feedback/skatetown/grey_above.jpg`, `grey_her_view.jpg`.
