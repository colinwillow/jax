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

## Built: the street things
- Kit: `src/street/dkit.js` (painted panels with chipped edges from one sheet, `images/street/downtown.ktx2`, made by `tools/street/dtsheet.py`). Families: `src/street/trash.js`, ... Showroom rows: ROBOT TRASH CANS, ...
- In the city: `src/12zzz_downtown.js`. The furniture (12zi, 12zb) asks `dtnTake` for every plain piece; the table `DTN.swap` says what may stand for it. At most `DTN.most` kinds in a square of 74 m, never two alike within 27 m, wide ones only on wide pavements. Solid through the furniture's lent boxes; a car goes through them and loses 5 to 22 % of its speed; broken ones stand again after 45 s when she is 48 m away. Switch: CITY/LOOK > DOWNTOWN THINGS. `JAX.downtown`.
- Look at them: `node tools/street/shots.mjs trash <out> each,far,hit,break,times,life`; triangles: `node tools/street/partcost.mjs trash`; beside the sheet: `python3 tools/street/compare.py`. In the city: `node tools/placelive.mjs`.
- Build 1, trash cans: `images/feedback/bigpush/downtown/trash_built.webp`. 26 stand in the city.
