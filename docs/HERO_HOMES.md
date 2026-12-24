# HERO HOMES: where a hero lives, in the live city (`?sb=street`)

A home = a place of `docs/CITY_PLACES.md` you notice from the road, with its hero in it, one thing to do and a reward.

## SEVEN'S TOWER (steps 1, 2, 3, 5 live; step 4, the look, waits for Colin)
SEVEN = the id `peaches` (pink pigtails, eye patch, torn 07 shirt). PEACHES is another hero (id `pink`).
- **Where:** plan metres -94.5, 24, at the end of the long straight at x -95; the flyover (deck about 12 m up) passes right behind it, the tram round its north-east corner.
- **Files:** `src/12zzzz_sevenhome.js` (all of it; its head tells the layout in the tower's own metres). Plan `images/feedback/homes/seven_plan.png`, painting `images/reference/bigpush/homes/seven_concept.webp`.
- **The way up:** wall run up the foot (7.6 m, or hop up the crates) > double jump to a balcony (10.9) > round the back (11.8; a plank from the flyover joins here) > double jump over the mattresses (they throw her back up) > a window cage (14.3) > the garden (16.3) > a basket winds her up to the den (29.2).
- **The den** (`src/12zzzz_sevenden.js`): a place of its own ON TOP of the tower, there only while somebody is up there. Row fields in `12zzzz_cityplaces.js`: `over: 'seven'` (it stands on that row), `when(x, y, z, isThere)` (build / drop), `inn` (whose light is on her). Its own metres: y 0 = the den's floor (29.2). The machine `svdMachine` + `svdHoop`, her nest of screens round the empty chair (`SVD.her`), racks, bunk, the hack's console (`SVD.desk`).
- **Seen from inside**, the city is drawn only through the hole (`CPLS.room` gives the veil in cityplaces the openings of a room), and the tower's outside is not drawn.
- **The hack** (`src/12zzzz_sevenhack.js`): HACK at the console drops the three long screens, slices of one painting (`images/homes/seven_face.webp`, the house's carved hand, `tools/paint_sheet.sh` MURAL). Tap STOP when a slice stands between the two marks (`SVK.tol` .33 m; `SVK.sp` how fast). A miss buzzes and slides on; walking away leaves. Then the eye looks out of the hole and the city is hers: her face in a tall house's windows (`SVKW` = which wall), every ad on the drive's boards and the street's fronts (`svkAds`, one texture swap), the hives' wall cameras pink = ours (`svkCams`). Kept in `jax.sevenhack`; doing it again gives the city back. Shared test menu, MISC: SEVEN'S HACK. Tests: `JAX.sevenhack.set(1)`, `.go()`.
- **Seven herself** (`src/12zzzz_sevenin.js`): sits in her chair with a keyboard in her lap, types, hardly looks up; looks round when somebody comes within 3.4 m; bubble lines in `SVIN.lines` (`idle`; `mine` once the city is hers; `won` / `back` / `miss` after a hack). After the look out the eye swings round to her (`SVK.st` 'her', `svkEye`), she turns her chair and says it. The first win gives a crate, once (`jax.sevencrate`, `dropWon('FROM SEVEN', { min: 1 })`), kept if she has already jumped: it opens 2.5 s into her next visit (`svinKept`; it opens every other kept crate too). Whoever plays AS Seven finds the chair empty and still gets the crate. Her body is baked like the heroes at their spots: 1 draw, 12100 triangles, loaded with the den and dropped with it. Again: the pose `peaches` in `tools/cityheroes/pose.js`, then `NEAR=16000 node tools/cityheroes/bake.mjs <dirs> peaches` (needs meshoptimizer and sharp at their latest). Tests: `JAX.sevenin`.
- **After the first time** (`jax.sevenhome`) the basket also waits on the foot's roof (7.9).
- **Down:** the zip cable on the lip (RIDE), about 8 s along the straight.
- **Tests:** `node tools/placelive.mjs &`, then send it `tools/homes/sevenclimb.js` as `js` (`window.__legs` picks legs, `window.__chain = 1` = all in one go without being put down) and `tools/homes/sevendown.js` (basket from below, the zip).

### Handover (Dec 24)
**Done:** the climb, the den, the hack, Seven with her bubble, the crate for the first win.

**Step 4, the look: the plan.** Waits until Colin has been up there; Colin's words come first. A first try of the outside is finished on the branch `claude/seven-tower-look` (NOT on main; pictures there: `images/feedback/homes/seven5/`):
1. The four upper storeys stand crooked on each other. Climb tested on it to the top.
2. A giant one-eyed cat painted up the wall over the long straight (`images/homes/seven_cat.ktx2`, 1 draw).
3. Awnings, cages, bays, four warm windows, two notices (LIFT: BROKEN / ROOM TO RENT, NO ROOM); planks and struts on the hideout's far picture.
4. Looked at by night, day, evening and dream: 118 to 126 draws, 185k to 218k from the road. Before it goes to main: merge main into it, start fresh once (it was only hot loaded), `check.sh --street` (was stopped before its end).

Not begun: light in the garden and on the den's floor; the cut ends of the parapet by the hole; street art inside the den; more dumb ads.

**Over the budget (220k, LOW):** the den's door 231k upright, the view east from S1 233k, the hole and the look out sideways 223k to 234k. Idea: turn down the small street props while she is up there.

**Not checked by anybody:** a real phone (above all the timing of STOP), the sounds by ear, the pink cameras close up in a hive, dream time during the hack, whether the look out shows enough of the changed boards. Playing AS Seven was tested by switching the id in a running game, not by picking her in the menu.

**Known:** Seven's lines are bubble only, no recorded voice (her key is `pe`, docs/VOICE_LINES.md).



## KILO'S CHOP SHOP (`?sb=street`, the end of the northbound straight, x 8, z -122 to -160)
Pictures: `images/reference/bigpush/hero_homes/`: `kilo_plan` (to scale), `kilo_road`, `kilo_inside` (what it must look like).

- **Why there:** the road north runs 100 m straight at it, framed by the flyover, then bends right. Straight on = into his gate.
- **From the road:** two giant arms on the roof hold a wrecked car up; furnace light runs down the wet road.
- **From the gate:** a car on the round pad, black against the furnace, an arm on each side. Nothing competes with it.
- **Inside (32 x 38 x 13 m):** left the parked rides, the stair, his office up on the mezzanine; right the wall of parts, the belt, the crusher; a clear lane through the middle and out at the back.

**Built (step 2, Dec 24):** the whole building, walked and driven through. Sandbox `?sb=bigshop`. Pictures: `images/feedback/bigpush/hero_homes/kilo_step2_up.webp` + `_side`.
- Files: `src/inside/bigshop.js` (the building; `HERO` on top is the one id to swap), `src/12zzzz_bigshop.js` (its row in `CPL.table`, its far version), sheet `images/reference/bigpush/inside/kilo_sheet.webp` (pack: `python3 tools/inside_pack.py kilo`, then `node tools/inside_ktx.mjs kilo`).
- New for every place: `far3(A)` in a row = a far version built in 3D instead of a card; `seen` / `peek` in a room's def = drawn from further off / looked into through an open door only from this near; a lane's `dip: metres` = its mouth lies under the road first, so the two never flicker.
- The drive billboard of sample 380 stood in the middle of the block: it moved 28 m to the driver's right (over the houses there).
- Walls no longer flicker with daylight: the room's bounds in the kit got .1 m of slack.
- No real pit: an indoor building has no dug floor yet. A glowing grate lies under the lift instead.
- **What you do there (step 3, Dec 24).** The room's own toys are in `src/inside/bigshop.js` (`toyInit`, `toyTick`); what touches the real game is in `src/12zzzz_bigshop.js` (`BSH`, debug `JAX.bigshop`).
  - THE PAD: drive on, stop: the arms work on the ride, its pieces fly home, it is new. On foot beside her own car: PAINT, the next ready-made look; her own look stays in the round (kept in `jax.paint.kilo.*`).
  - THE BAYS: three real rides (`BSH.bays`), one lies in pieces: BUILD puts it together, TAKE IT sets it on the pad as her ride and her old one goes into the bay.
  - THE BELT: START, then KICK the trash (bag, bear, pizza boxes) into the fire and let metal go to the crusher. A wrong one costs two. Five lamps = the hoist works from then on (`jax.kilohoist`).
  - THE HOIST: the plate behind the gate carries her through the roof hole; a chest stands at the front edge (rich the first time, `jax.kilochest`, a little every 45 s after that).
- **Kilo (step 5, Dec 24).** `BSOWN` in `src/12zzzz_bigshop.js`. Who lives there is the room's one id, `HERO` in `src/inside/bigshop.js` (any hero in CHARS works; if she IS that hero, nobody stands there). He is loaded when she comes within 48 m and freed past 80 m.
  - Three spots (`BSSPOT`): beside the pad, the belt, the bench under the office. He goes to the belt while she plays there and to the pad while a ride is worked on; else he does his rounds. He turns to her, steps aside for cars, dances when the hoist wakes.
  - Lines (`BSLINE`, a shuffled deck each): on entering, coming back, at the belt, right / wrong kicks, mended, nothing to mend, paint, a ride taken or built, the sleeping hoist, shots in the hall, idle. `R.said` in the room is the hook. Debug: `JAX.bigshop.say('won', 1)`. No recorded voice yet.
- **Driving through:** in at the gate, past the pad on the right side of the hall (x 8 to 11, kept free; the bench stands by the stair), out at the back. The back door reacts from 32 m when she drives, 13 m on foot. The big walker fits through the gate.
- **From the roof** the small things, the bay rides and Kilo are hidden (`R.high`): 277k to 209k triangles upright, looking out over the street.
- **Bay rides are heavy** (14 to 20 k triangles each, never culled by themselves): `bshBays` shows only those the camera sees, and past 18 m the city's light version (`CRD.far`, about 1.5 k; a car without one stays full).
- **Street art:** `BSART` in `src/12zzzz_bigshop.js`, the carved pictures through DECAL (place 'bigshop', one draw, no new texture).
- **Triangles (upright, night, a truck on the pad):** looking into the hall 90 to 156 k; from behind the pad looking out 203 to 218 k, of which about 30 k is the shop, the rest is the street seen through the gate. Skipping street pieces beside the gate was tried and saved nothing. From the roof looking out 209 to 227 k.
- **Slices:** `slice: true` on a room (kit.js `K.slice`) sorts its two big meshes by depth and draws only what lies before the camera. Made for deep halls; only this room uses it.
- **Kilo's place:** 2.7 m beside the lane, so he is fully in the upright picture as she walks in; while she is outside he is put back there.
- **No crowns:** the pink door carries a carved tooth (tools/inside_pack.py, then tools/inside_ktx.mjs kilo).
- **Left for later, after Colin has been inside:** the day front from about 90 m is paler than its neighbours; no recorded voice; never tried on a real phone; evening and dream inside not looked at.
- **Haze on the outsides (kit.js, all inside-kit houses):** starts at 24 m and is thinner (.0055), so the front has its colours by day.
- **Triangles from behind the building looking north:** the street alone is 213k there, with it about 240k.
