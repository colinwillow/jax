# THE PAINT SHOP

Colin, Dec 23: "These textures could be used to customize your car .. dual colours and choose decals, or literally customize each individual piece, or maybe it's symmetrical." "Have the guns customizable too." "The armour customizable as well."

Play it: `?sb=paintshop` (dev list, folder VEHICLES), or in her workshop: `?sb=garage&kind=car` (`docs/GARAGE_ROOM.md`; there the cars also have a PARTS tab and the robots a station).

## The data (one format for cars, guns, clothes, armour: `src/12zzr_paints.js`)

    LOOK    = { zones: { main: ZONE, second: ZONE, <piece>: ZONE, '<piece>.L': ZONE }, st: [STICKER] }
    ZONE    = { c: '#rrggbb', p: 'flames' (a print or an x_ shape; absent = plain), s: size, t: 1 = the print in the zone's own two colours, c2: its second colour }   { o: 1 } = its own art
    STICKER = { id: 'skulls.3' (sheet . 0..15), at: 'door' or 'door.L', k: size, r: quarter turns }

- `PAINTS` = 24 prints (`textures/paints/<id>.webp`, 512 px, tile). `STICKERS` = 7 sheets of 16 (the last, `carved`, comes from `tools/garage/carve.py`) (`textures/stickers/<sheet>.webp`). `PAINTCOL` = 16 colours. `thumbs.webp` in both folders = the menu's little pictures.
- **PLAYER STYLE** = one record per player, for anything of theirs with no look of its own (robots, hives, turrets, vehicles): `{ a: main colour, b: second colour, p: print or x_ shape, t: 1 = print in their colours, st: [1..3 sticker ids] }`, saved in `jax.paint.me`.
  `styPack` / `styRead` = a string for the net (90 characters at most, checked on reading). `styLook(style, places, teamColour)` = a LOOK for one item: its own sticker places, best first; a team colour takes the main colour and draws the print in it.
  Use: `itemLook || styLook(owner's style, places, team)`. FORMAT ONLY so far: no menu sets it, the net does not send it, no item reads it.
- `pntClean(look)` drops everything that is not a known id or a colour: use it on anything from disk or the net.
- A look is only ids and colours, about 200 bytes: ready to be a drop, a shop item, or sent to other players.
- The pictures are made by `tools/paintshop/make.py paints stickers cars thumbs` out of `images/reference/clothes/`.

## The cars (`src/12zzr_carpaint.js`)

The car's own picture shares cells between many panels, so nothing could be painted alone. `hcpLay` gives every panel its own area in ONE new picture (skyline packing, about 210 px a metre in 1024), and rewrites only the uv numbers. Same mesh, same material, same draws.
`hcpBake` fills it: colour or print, then stickers, then the car's INK layer (`herocar_<car>_ink.webp`: lines, rust, chips, sheen, bolts, lamps, handles; transparent where paint shows). Prints, shapes and stickers are placed in the car's metres, seen from the side / top / front / back, so flames run on from fender to door.

- Pieces: `HCPP` (panels, with the zone they follow), `HCPU` (one-cell pieces: wheels, cage, seat, scarf, fur, tusks, fins, chrome, the crate it folds into).
- Sticker places: `HCPA`, moved per car by `HCPS` (null = hidden on this car, e.g. behind CYAN's bags).
- Shapes that know the car: RACE STRIPES, TWO TONE, SLASHES, HALFTONE FADE, WET DRIP. Ready-made: `HCPLOOK` (8).
- Saved per car in `jax.paint.car.<cyan | kuro | mammoth | plain>`. The wheels, the scarf, the hero's flight wings and the breakaway pieces read the same picture. Bolt-on armour plates keep their own art.
- One canvas + one texture for whichever hero car is out; 1024 on LOW, 2048 otherwise (perf VEHICLES: CAR PAINT JOBS, CAR PAINT PICTURE). A painted car's own picture is never put on the graphics card.

## The buggy, the rambler, the 4x4, BIG LUG (`src/15g_ridepaint.js`)

They have no picture that could be painted alone, so the paint is laid ON them. Every triangle knows its zone (`main` BODY, `second` TRIM, `cage`, `wheel`) and its place on the whole car (attributes `aRpP aRpN aRpZ`, made once, only when the ride is painted). One 1024 picture per painted ride holds nine cells: body and trim from the side, top and front, and the stickers left, right and top. The ride's own wear, dirt and burns stay as light and dark over the paint.

- `RPD` = per ride: which of its colours belong to which zone, the shop's camera size, the sticker places (metres). CAGE and WHEELS take a colour only.
- The rambler shares one picture among all panels, packed for the graphics card. `textures/vehicles/rambler_small.webp` (256 px copy) says which panel is body (some teal in it) or trim (salmon). Paint covers his graffiti. Its two states, top on and top off, are both painted.
- BIG LUG draws itself from a style: BODY, TRIM and the shoulder stickers become that style (`rpLug`). Only hers; no look = the player style as before.
- Garage: the 4x4 stands there at 76 %, BIG LUG at 64 %, to fit under the roof beams.
- Saved as `jax.paint.car.<buggy | rambler | truck | lug>`. Unpainted = no extra shader, texture or attribute.
- Weak: a tap on BIG LUG does not pick a piece; pieces of the buggy that break off were not looked at in paint.

## The guns (`src/12zzr_gunpaint.js`)

All our guns share one atlas and one shader, so a gun keeps its mesh, its uvs and its one draw. Her copies read one more small picture, the gun's SKIN: her gun seen from the side, one cell each for BODY, TRIM, METAL, GRIP and the stickers left + right (z along the gun, y + 0.7 |x| up, so the top and the belly get the print too).
The atlas still gives wear, scratches and joints: its light and dark goes over the paint. Coils, lights, bores, glass and brass are never painted.

- Zones: `main`, `second`, `metal`, `grip`; which triangle is which comes from its atlas cell + tint (`gnpInfo`, attribute `aZn`). Sticker places: the two largest flat spots on the side, found by the code, never on the grip.
- 13 guns: the super cannon and the whole arsenal, one-hand and long. Saved in `jax.paint.gun.<id>`. Ready-made: `GNPLOOK` (8).
- Only hers: right hand + hip, left hand, long gun, cannon. Bots, other players and guns on the ground keep the factory art.
- Skins are kept for 3 guns on LOW (1024 x 512), 5 otherwise (1024 x 1024); the one used longest ago is painted over. What she carries is painted ahead.
- The patch only goes on once something is painted: nobody who paints nothing pays for it. Perf PLAYER & MOVES: GUN SKINS.

## Her armour (`psSuit` in `src/12zzw_paintshop.js`)

The drawing is the armour's own (`usSkin`, docs/ULTRA_SUIT.md "Paint jobs"); the shop only adds the menu. She stands on the table in the clothes she has on, the suit shut over them; the room and the camera go round her, so her own moves and the light stay right.

- Pieces: PLATES (`main`), LAYER 2 (`second`), SHELLS + STRAPS (`dark`), METAL, LIGHTS (`line`). METAL and LIGHTS take a colour only. MIRROR OFF = her right side apart.
- The sticker places are read from `places` in `models/outfits/armour_cyanbase_paint.json`: one that goes there goes from the menu (`PSAH` only holds the order and where the camera stands); with STICKERS open the camera comes closer to the place. Tap a plate: its zone, or its place when STICKERS is open.
- Left / right are `.L` / `.R` in the shop, ` L` / ` R` in the armour's data: `psArmOut` / `psArmIn` turn one into the other. Saved in `jax.armour.cyanbase`, read by the game at the start.
- SHOULDER now lies on the front of the arm band, clear of its clip. BACK lies on the two back straps beside her neck (a left and a right one); it was hidden behind the back unit. Seen with a sticker on every place in the viewer, not in the shop.
- Her head is bare (the game has no hats now). No pickup messages, and no car shadow under a gun or her.
- Ready-made: `PSALOOK` (8). The shop opens with CYAN's BASE body, the only one that has the suit; `jax.char` is not touched.

## The menu (`src/12zzw_paintshop.js`)

`PS.S` = the SUBJECT: `{ id, name, size, pieces, places, shapes, looks, get, put, show, tick, meshes, of, view, sideNow }`. The menu, undo, RANDOM, picking and the pulse know only that, so a gun or a suit brings its own subject.
CARS / GUNS / ARMOUR switch the kind.
Tabs: LOOKS, COLOUR 1, COLOUR 2, STICKERS, PIECES. Tap a piece on the car = it opens in PIECES and pulses in its own shape (its own triangles, drawn once more in white). MIRROR OFF = left and right apart. A colour tapped on a print redraws that print in the colour.
Gamepad: D-pad / left stick = move, A = press, LB / RB = tabs, LT / RT = car before / next, right stick = turn, Y = random, X = undo.
The CRT half of the picture filter is off in here so colours are true; the saved setting is not touched.

## Check it without the game
`node tools/paintshop/view.mjs shots.json out.jpg 3` with `[{ "car": "cyan", "yaw": 35, "look": {...} }]` (10 s).

## Measured
CYAN's car in the drive sandbox, headless: 155 draws painted, 155 in its own art, same triangles; 174 textures painted, 175 own. The bake takes 12 to 19 ms on the canvas, once per change. On LOW the painted 1024 picture replaces the 1024 factory one, so nothing is added (counted, not weighed in MB).
Breakaway on LOW: whole, hanging, mostly off and swapped to KURO's car, all painted, no errors.
Not checked: a real phone, frame rate, the shop by evening / night / dream (it has its own light).
The buggy, the rambler, the 4x4 and BIG LUG: see the next part.
Guns on LOW, sniper in hand: 80 draws and 97,050 triangles with skins on and off. The bake took 11 to 60 ms. Up to 3 more pictures of about 2.7 MB each on LOW (worked out from their size, not weighed).
Armour in the shop on LOW: one more texture painted than as made (the factory sheet stays loaded beside it); the armour is still one mesh, one material.
