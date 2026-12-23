# THE PAINT SHOP

Colin, Dec 23: "These textures could be used to customize your car .. dual colours and choose decals, or literally customize each individual piece, or maybe it's symmetrical." "Have the guns customizable too." "The armour customizable as well."

Play it: `?sb=paintshop` (dev list, folder VEHICLES).

## The data (one format for cars, guns, clothes, armour: `src/12zzr_paints.js`)

    LOOK    = { zones: { main: ZONE, second: ZONE, <piece>: ZONE, '<piece>.L': ZONE }, st: [STICKER] }
    ZONE    = { c: '#rrggbb', p: 'flames' (a print or an x_ shape; absent = plain), s: size, t: 1 = the print in the zone's own two colours, c2: its second colour }   { o: 1 } = its own art
    STICKER = { id: 'skulls.3' (sheet . 0..15), at: 'door' or 'door.L', k: size, r: quarter turns }

- `PAINTS` = 24 prints (`textures/paints/<id>.webp`, 512 px, tile). `STICKERS` = 6 sheets of 16 (`textures/stickers/<sheet>.webp`). `PAINTCOL` = 16 colours. `thumbs.webp` in both folders = the menu's little pictures.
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

## The menu (`src/12zzw_paintshop.js`)

`PS.S` = the SUBJECT: `{ id, name, size, pieces, places, shapes, looks, get, put, show, tick, meshes, of, view, sideNow }`. The menu, undo, RANDOM, picking and the pulse know only that, so a gun or a suit brings its own subject.
Tabs: LOOKS, COLOUR 1, COLOUR 2, STICKERS, PIECES. Tap a piece on the car = it opens in PIECES and pulses in its own shape (its own triangles, drawn once more in white). MIRROR OFF = left and right apart. A colour tapped on a print redraws that print in the colour.
Gamepad: D-pad / left stick = move, A = press, LB / RB = tabs, LT / RT = car before / next, right stick = turn, Y = random, X = undo.
The CRT half of the picture filter is off in here so colours are true; the saved setting is not touched.

## Check it without the game
`node tools/paintshop/view.mjs shots.json out.jpg 3` with `[{ "car": "cyan", "yaw": 35, "look": {...} }]` (10 s).

## Measured
CYAN's car in the drive sandbox, headless: 155 draws painted, 155 in its own art, same triangles; 174 textures painted, 175 own. The bake takes 12 to 19 ms on the canvas, once per change. On LOW the painted 1024 picture replaces the 1024 factory one, so nothing is added (counted, not weighed in MB).
Breakaway on LOW: whole, hanging, mostly off and swapped to KURO's car, all painted, no errors.
Not checked: a real phone, frame rate, the shop by evening / night / dream (it has its own light).
The Rambler is not in: its GLB has one picture shared by all its panels and its own graffiti, so it needs its own layout first.
