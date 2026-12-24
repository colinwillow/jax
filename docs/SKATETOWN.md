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

## Getting on a rail (Dec 24, `src/07c_grind.js`, `src/06_audio_input.js`)
Touch: swipe down on the right side near a rail. **Pad: press the right stick (R3) near a rail; before this there was no way to ask for a rail on a pad.** Keyboard: C. With no rail in reach the same input does what it always did.

Tested by feeding touch events and a pad's state through the game's own input code: 13 rails, both sides, 2 m beside them, 10, 15 and 19 m/s, asked near the start and at the middle. Not a person's thumbs, not a real pad.

| | tries | clean grind | caught, but the rail ends at once | missed | not in reach |
|---|---|---|---|---|---|
| touch, before | 142 | 61 | 27 | 44 | 10 |
| touch, now | 142 | 122 | 18 | 1 | 1 |
| pad, now (10 and 19 m/s) | 95 | 84 | 9 | 1 | 1 |

Tries where the rail hangs over 2.6 m up are left out: those need a jump or a ramp first. What changed: she looks up to .35 s ahead for a rail, hops at the point where she will be (never at a short rail's last bit), is steered there, and keeps her speed. The derby's rails use the same code: every one in reach caught, touch and pad.

## HANDOVER (Dec 24)
- **State:** the grey build is done and waits for Colin to skate it. No look building before his yes. The look plan and its order of work: docs/SKATETOWN_LOOK.md. Dusk is the time it is tuned for, but it must hold in day, evening, night and dream; dream is the default.
- **Open for Colin:** the name (CANAL STREET is a real place), and which pieces he wants more of.
- **Seen, left for the look:** the canal's lip has a sawtooth shade (half-metre ground cells), which the steel edge will cover; the chevron road; broad colour steps on the ramps, which look like the game's stepped light.
- **Not tested:** a person's thumbs, a real phone or pad, thrown grenades, tricks on the skateboard.
- **Tests:** `node tools/live/page.mjs . 9861 "roads&skatetown=1"`, wait for READY, then `bash tools/skatetown/live/rails.sh "{mode:'touch',v:[10,15,19],fr:[.1,.5],off:2}"` (about 90 s; pad: `mode:'pad',btn:11`). `live/solid.js` probes ground and rails for holes; POST it to `/__ev`.
- **Limits:** phone upright, LOW: 160 draws, 220k triangles, 135 MB of textures. Now 72, 187k, 118.
- **THE PEAK** (round 2, build 3121): docs/NEW_TRACKS.md. **BLADE DERBY:** docs of its own; its look follows docs/PAINTED_STYLE.md and docs/SHAPE_PASS.md. The fun track points are not to be built until Colin says so.
