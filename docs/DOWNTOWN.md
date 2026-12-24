# DOWNTOWN: many building styles, giant murals, quirky street things (Colin, Dec 24)

Colin: "start designing downtown to be really cool cyberpunk and quirky... giant murals on the sides of buildings and so many different building styles... flavor, so it really feels like a metropolis." And on the security camera sheet: "those are so cool... a few building styles, billboard styles, robotic trash cans, bike racks, little generators, AC units, fire hydrants, telephone poles, street signs, ladders... we generate the images and then you can build them custom to make the city look way more interesting."

Sheets: `images/reference/bigpush/downtown/`: `buildings` (8 styles), `street` (mood: not a layout), `trash`, `machines`, `poles`, `small`, `boards`. The object sheets are to be matched closely; crowns in a mural are not used (Colin).

## Rules
- Object sheets show each thing pink; in the game a street needs variety: bone, teal, mustard, violet lead, pink stays the accent. Enemy machines (cameras) are cyan.
- Our parts, painted panels, ink; self-illumination; day, evening, night, dream. Moves or reacts: hit, shot, driven into, walked past. Breaks into its real parts.
- Small things: 300 to 1,500 triangles, instanced by kind, one shared painted sheet, no new shader programs, a far version, asleep when far.
- Buildings: far = one simple shape with the mural and lit windows; near = its add-ons. Murals in the carved style on shared sheets, whole side walls, readable from two streets away.
- Never a street with two neighbours of the same style. One focal point per street view. Half of a night frame stays dark.

## Order
1. Street things (pieces: showroom + city, replacing plain ones where they stand).
2. Buildings: brick walk-up, cinema tower, flatiron first, on ONE downtown block of the real city.
3. The rest of the styles, then more blocks.

## BUILT: the street things
- Kit: `src/street/dkit.js` (painted panels with chipped edges from one sheet, `images/street/downtown.ktx2`, made by `tools/street/dtsheet.py`). Families: `src/street/trash.js`, ... Showroom rows: ROBOT TRASH CANS, ...
- In the city: `src/12zzz_streetthings.js`. The furniture (12zi, 12zb) asks `dtsTake` for every plain piece; the table `DTS.swap` says what may stand for it. At most `DTS.most` kinds in a square of 74 m, never two alike within 27 m, wide ones only on wide pavements. Solid through the furniture's lent boxes; a car goes through them and loses 5 to 22 % of its speed; broken ones stand again after 45 s when she is 48 m away. Switch: CITY/LOOK > DOWNTOWN THINGS. `JAX.things`.
- Look at them: `node tools/street/shots.mjs trash <out> each,far,hit,break,times,life`; triangles: `node tools/street/partcost.mjs trash`; beside the sheet: `python3 tools/street/compare.py`. In the city: `node tools/placelive.mjs`.
- Build 1, trash cans: `images/feedback/bigpush/downtown/trash_built.webp`. 26 stand in the city.

## BUILT: the block before the spire (Dec 24)
`src/12zzzz_downtown.js` (`DTN`, `JAX.downtown`), `?sb=street`, plan metres x 5..131, z 81..152 (x - RD.O.x). Perf VEHICLES/ROADS: DOWNTOWN (`jax.downtown` OFF = the city as it was; reloads).
- A STYLE is a function `(K, far, L, S, B)`; `DTN.list` places them. Build 1: `dtWalkup` (brick, fire escape, water tank, the CAT mural on its west wall), `dtCinema` (YAWN; open lobby; its 7 m opening in the middle of the front is where the walk-in cinema can dock), `dtFlat` (flatiron, the SLURP mural runs round its prow). Low row, seven fillers on the south side, footbridge, lot with a tin fence, cables, flags.
- MURALS: `images/downtown/murals.ktx2` (one 2048 sheet, 5.6 MB on the card), packed by `tools/downtown/pack.py`; free cells are listed there. Paint one: `MURAL=1024x1536 bash tools/paint_sheet.sh ...`.
- MATERIAL: the first stretch's own shader with one more branch (id 15, paint on brick). No new program.
- LOOK AT IT: `node tools/placelive.mjs`, then `{"load":["12zzzz_downtown","../tools/downtown/redo"], "views":[...]}` builds the block again in 1 s. A changed shader branch needs a new boot. `tools/downtown/climb.js` climbs it with her real moves.
- 1b (after a look beside `street`): fronts moved to z 108.2 / 130.5, stalls in both parking lanes (`DTSTALL`), `dtDeep` gives every plain front a bay window, balconies and a broken roof line, walls x `DTN.dark`, windows only dark (kind 6) or amber (kind 5), amber lamps + road light on this stretch (`uDtn` in 12z_street: from..to along the road), `dtGate` = THE SLEEPY EYE, the lit end of the street. Murals smaller and lower: the whole cat fits the upright phone from the other pavement.
- BREAKS: awnings, signs, balcony rails, lamps, air conditioners, stalls (`K.tag(kind, key)` .. `K.tag()` round a piece; `dtnBreak`): shots, blasts, punches, cars. The piece falls as itself (12zi's falling things). Walls do not break; the light a broken lamp gave stays baked in.
- COST (phone, upright, LOW): street views 70 to 109 draws, 128k to 180k triangles; looking back west 124 to 140 draws, 186k to 210k. The block itself: 14 to 18 draws, 23k to 37k. Built in 0.4 to 0.5 s under the loading cover, longest step about 24 ms. Driving in at 20 m/s: slowest frame 31 ms over the middle one (software picture, not a phone).
- CLIMB, tested with `tools/downtown/climb.js`: awning > fire escape > five flights > walk-up roof; noodle awning > low roof > steps > footbridge > its door; into the lobby.
