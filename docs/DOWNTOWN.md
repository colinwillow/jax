# THE NORTH STAR (Colin, Dec 23): images/reference/bigpush/downtown/NORTH_STAR.webp
"This reference image is definitely pretty cool. The more we can push things towards this the better." It is the look the whole CITY moves toward, downtown first.
What makes it work, in order of effect. Judge every picture against this list, side by side:
1. DARK FIRST. Sky, walls and road are near-black blue-violet; about a tenth of the picture is bright. The light is WARM and small: amber windows, shop doors, one lamp.
2. ONE GLOW AT THE END of the street, the brightest thing in view, its reflection running toward her on the wet road. Nothing else competes (no bright blue tower).
3. TALL HOUSES CLOSE TOGETHER, both sides to the top of the frame; the sky is a slot. Nearest houses big and cut by the picture's edge.
4. EVERY HOUSE A DIFFERENT KIND: brick with fire escapes, pink deco cinema with fins and a curved canopy, a raw concrete block with a round hole, stacked containers, a mushroom-topped tower, a slim corner house with bay windows.
5. TWO HUGE MURALS on side walls facing her, muted by grime, in the carved style.
6. SOMETHING CROSSES THE STREET: a small train on a bridge, cables, flags, hanging shoes.
7. BLACK WET ROAD that mirrors the windows as sharp vertical streaks; a zebra crossing in the foreground, manhole, bollards.
8. INK AND GRIME: thick dark outline, chipped paint, streaks under windows, pipes, plants on the balconies.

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
- Build 2, machines: `images/feedback/bigpush/downtown/machines_built.webp`. About 33 stand on the pavements; 97 wall units hang where the plain ones hung (`dtsWall`). `W.black(S, secs)` = street lamps near her go out and return; `W.lift(S, vy)` = a hop for her.
- Build 3, poles + small things: `images/feedback/bigpush/downtown/poles_built.webp`, `small_built.webp`. `dtsKerb` sets the kerb of the whole lap by rule: telephone poles in runs of two to five with cables between, then one thing every 10 to 19 m on each side (half poles, half small things), clear of lamps, trees, tram legs, crossings and anything overhead. A POLE has no box (`dtsHer` keeps her out of it, so the camera never minds it); a car under 3.5 m/s shakes it, up to 10 m/s bends it (`S.bend`, core.js), faster breaks it.
- Build 4, billboards: `images/feedback/bigpush/downtown/boards_built.webp`. They carry the painted city ads + four of Colin's square ones (`images/street/boardads`, `tools/street/adsheet.py`; a new ad = one line there + its place in `AD`, `src/street/boards.js`). `dtsKerb` 1b sets them: a hoarding only where nothing stands behind it, the disc, the blade and the folding board on posts that reach over the pavement (read along the road), the walker on a free straight of 8 m that is kept clear for it, the wall of sets where an air conditioner would hang (`dtsWall`). All keep clear of awnings (`ST.awn`).
- State after build 4 (Dec 24): 32 kinds, 476 things on the lap, all from one painted sheet. Known: two views near (-4, -8) and (164, -78) are over 220k triangles, 207k and 228k of it without our things; several poles and small things are over 1,500 triangles near; after a jump across the city a thing can be missing for a moment (the pool wakes a frame or more after the camera arrives; not proven). Not checked: a real phone, sounds by ear, dream light, a real drive.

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

## BUILD 2 (Dec 24): three new styles + the shape pass, on the same street

They stand on the south side of the first block (not on the street at x 91 as planned), because the tram already runs there: `T('flats' ...)`, `T('mush' ...)`, `T('concrete' ...)` in `DTN.list`.

- **Concrete block** (`dtConcrete`, x 102): a brute on a leg; its head hangs over the parking lane and the tram goes through a torn, warm-lit hole. `tram: 1` reads the track's height from `TRM.Y` at build time (`B.y0`, `B.y1`), so the hole follows the track. The green eye hangs on an apron below the head, low enough for the upright phone.
- **Container flats** (`dtFlats`, x 50): eight boxes, each turned and tilted a little; the skull is on the pink one.
- **Mushroom tower** (`dtMush`, x 81): thin stem with rooms, cap of pink and cream panels, a ring of lit windows. `cap` = height of the stem.
- **Shape pass** (docs/SHAPE_PASS.md): `top: 1..4` on a plain front picks its roof (shed roof, askew top storey, broken parapet, bitten gable); all get heavy corner stones. `warp: [degrees, narrowing per metre]` leans a building from 3 m up; its solids are cut in 3 m slices and follow. Kerbs are single stones, some sunk; loose slabs lie on the pavement. The bridge now ends in a crooked hut on the roof opposite.
- Paintings: 4 of 8 used (slurp, cat, skull, eye). All in the same 2048 sheet, no new texture. Free: x 1366..2048, y 1024..2048 and x 1536..2048, y 0..1024.
- After repacking the sheet, restart the page: a hot reload keeps the old sheet and a new mural shows as a dark panel.
- Cost at phone size upright: 71 to 137 draws, 104k to 219k (the most: from the gate looking west).

## THE SIDE STREET, step 1 (Dec 24): grey masses, `?sb=street&side=1`
`src/12zzzz_sidestreet.js` (`DSS`, `DSM`): one function per house, plan metres, x 6..50, z 111 (mouth) to 65 (gate). (Since step 2: on by default, `?side=0` turns it off.) It takes the place of the corner shop, the walk-up and the open lot. The two mural walls stand askew so they look at her from the mouth. `dsWin` draws a lit window and notes it for the mirror; `dsMirror` works out every window's image on the wet floor from her eye each frame, one draw. Test pictures: `images/feedback/bigpush/downtown/side_step1.jpg` (picture, wide, phone, each house as one flat grey).

## THE SIDE STREET, step 2 (Dec 24): the picture, ON by default (`?side=0` = off)
- In: two whole mural walls lit from below (noodle eater, fist with flower; same texture sheet, +0 MB), the pink cinema with its curved lit canopy, block with the hole, container stack, mushroom tower, train bridge, the deep lit gate. Picture beside the sheet: `images/feedback/bigpush/downtown/side_step2.jpg` (sheet, wide, upright, her own camera).
- Ground: `CPLH.pad` is wrapped, so the street is level (.55) from z 96 to the gate and the rise is a lit stair inside the gate. `dsIn` / `DSS.sink`: the city's own paving sinks .35 under our floor there. (Wrap `CPLH`, not `ST.cp`: that is set later, so a fresh start missed it.)
- Sky: `dsRings` fades the mesh 'night sky rings' out only while she is in x 8..48, z 60..130; it comes back when she leaves.
- Camera: looks up to 8 degrees in this street; gone about .3 s after a turn or a shot; back after 2.5 quiet seconds (4 after a shot). Button SIDE STREET LOOK UP in the debug panel, CAMERA.
- Tests: `tools/downtown/sidewalk.js` (up the street, ten walls, awning), break test, four times of day, `?side=0` from a fresh start.
- Costs, after the draws fix (Dec 24): the houses are THREE meshes (`DSS.join`), the wet streaks (`DSS.M`) are drawn only from the street and its mouth, and `dsCull` skips city pieces hidden behind the houses (`?cull=0` = off; `tools/downtown/cullcheck.js`: 39 views, no pixel differs). Her own camera at the mouth: 91 draws, 157k triangles (3111: 136-143, 184-204k). The side street itself costs 3 to 5 draws from any view.
- 3111 threw in `dsRings` on the first frames (RD.O is null until the city stands). With that error every view cost about 30-45 draws more; without it they do not. Why it lasts after the first frames was not found: a throw skips the rest of that frame's `update()`. Fixed cameras (`camHook`) draw all sky squids (28k triangles), real play only those in view.
- Open: no fire escape to climb here (the cat walk-up went); flags, cables and shoes are thin; the hole and mushroom cap are dark; the window streaks are still a bit even; a tram through the hole and a real phone were not seen.

## THE SIDE STREET, step 3 (Dec 24): nearer to the picture
- Picture beside the sheet: `images/feedback/bigpush/downtown/side_step3.jpg`.
- Gate: a passage with three ribs, a glow that dies toward the walls, two black figures on the stair, wider haze. Floor: cobbles, the race road before the mouth too; the paintings' pink, green and cream lie broken in the wet (`mu` in `dsMirror`); steam from two grates. The old-render patches of the brick material (20) are off where a face looks up (12zb_front).
- Murals: painted ON the wall: `dsChips` eats the edges and shows brick, cracks, windows, pipes, air units and a balcony over them. The upper floors lean out .9 m past the corners on brackets, from 4.3 m up, so upright shows more of both; the road keeps its width.
- Behind: light on containers and tower; stars thinner and dimmer while she is in this street (`dsRings`). Mouth: lamp at the left edge, two flag lines, shoes, bins, bags, crates.
- Costs, LOW at night: her own camera 89-91 draws, 163-175k triangles; upright fixed 90-94, 191-206k; wide 108-115, 232-250k. No new textures.
- Weak: a broken street lamp goes out but the wall behind it hardly darkens (the shop lamps light it too); steam and figures stand still.
- THE CLIMB: a fire stair (`dtEscape`) from the pavement at x 8.4, z 107 to the roof over the noodle painting (19 m), a landing, the cinema's roof, a plank, the brick house, the roof of the train on its bridge, the bridge deck, the street. `tools/downtown/sideclimb.js` walks it with her real moves. Pictures: `side_climb.jpg`.
- STEP 4, floor + depth (pictures `side_step4.jpg`, `side_step4_more.jpg`): the reflections are wide blooms with dark edges (3 points across, wider toward her), cut by a 128 px stone pattern made in code (`dsWetTex`, 0.09 MB). `dsFar`: three rows of roofs behind the gate, each lighter, + the two figures, who move; one draw, only with the camera south of z 73 and under 16.5 m. The haze thins as she comes near (`nr`), the steam climbs. Arrows + a lit arrow board lead to the stair and over the roofs; the prize on the roof is the jet pack (`dsPrize`).
- A material that is `transparent` AND `DoubleSide` is drawn in TWO passes (one extra draw + shader variants) unless `forceSinglePass: true`.
- Test habit: wait for a NEW live.log before reading a result; an old log or picture looks just like a pass.

## HANDOVER, the side street (Dec 24)
**Files**: `src/12zzzz_sidestreet.js` (houses `DSM`, floor + haze `dsMirror`, stone pattern `dsWetTex`, roofs + figures `dsFar`, hiding `dsCull`, camera tilt, `dsPrize`, `dsFound`); `src/12zzzz_downtown.js` (building, breaking, what is shown: `dtnTick`). Switches: `?side=0` off, `?cull=0` draws what is hidden, panel button SIDE STREET LOOK UP. Pictures: `side_step3/4/4_more/5.jpg`, `side_climb.jpg`.
**What she can do**: a lit sign on the pavement points left to the fire stair (two lamps, a lit arrow board) > roof over the noodle painting (jet pack) > landing > cinema roof > plank > brick house > the train on its bridge. On the train: LOST PROPERTY, a pile of suitcases + odd shoes. Three hits: four rolls of loot, a power-up, a line of text; once per load. Back up from the street: the yellow awning at z 86.8 (double jump) > low roof > bridge > train > brick house > cinema > landing > roof.
**Tests** (`{"js": ...}`, plan metres, all with her real moves): `tools/downtown/sidewalk.js` (street + walls), `sideclimb.js` (up the stair, over, down), `sideup.js` (back up; opens the luggage), `cullcheck.js` (39 views, hiding on / off must not differ by a pixel).
**Costs** (night, LOW): her camera about 92 draws, 169k triangles; upright fixed 93-95, 197-210k. Limit 160 / 220k: little room left for triangles upright.
**Traps**: material 7 is STRIPED awning cloth, not plain cloth. Houses joined in one mesh share `K.tag` keys (prefixed with the house). `transparent` + `DoubleSide` draws twice without `forceSinglePass`. The far roofs are flat: they must stay hidden for a camera above 16.5 m or north of z 73.
**Weak / open**: never seen on a real phone; no enemies tried on the roofs; the roof is dark round the jet pack; by day the blooms on the floor are faint; a broken street lamp hardly darkens its wall; the pile does not come back until a reload; no lobby (Colin has been asked what she should do here).
