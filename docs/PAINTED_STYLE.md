# THE PAINTED STYLE: what every surface in the game wears

Colin, Dec 23, on the arcade: *"fantastic starts, but do you see the atlases that are filling these? They're very, very generic... the example images look more painted and stylized. The atlases on everything need to have more character, in our game style."*

## THE DECAL KIT: one call for every picture on a wall, floor, pole or corner
```js
DECAL.put('tooth', [x, y, z], facing, size, turn, tint, { place: 'mart' })
DECAL.cluster(['hornskull', 'zee', 'bolt'], [x, y, z], facing, size, { place: 'mart' })   // one big, the others tucked round its feet, more worn
DECAL.place('mart', { lights: [{ p: [x, y, z], c: [r, g, b], r: metres }] })                    // your lamps light them (the 8 nearest)
DECAL.clear('mart')                                                                              // when the place goes
```
- **id**: a picture, or a KIND: `'wall'`, `'floor'`, `'icon'`. **Use kinds or clusters of kinds wherever the exact picture does not matter**: a new sheet changes the pictures, not the kinds. A kind picks one that is not up nearby; a name that is gone falls back to its kind.
- **position**: the middle, ON the surface (the kit lifts it 6 mm). **facing**: a turn round y (0 looks to +z), a normal `[x, y, z]`, or `'floor'` (its top then points to -z). **size**: metres, the longer side. **turn**: radians, anticlockwise. **tint**: `0xrrggbb` or null.
- **options**: `wrap: r` bends it round an upright pole of radius r (position = on the pole's skin) | `edge: e` folds it over a corner, e metres right of its middle, minus = left | `torn: 0..1` (paint flakes, paper loses a corner) | `wet: 0..1` floors shine under your lamps | `long: 1.6..2.2` stretches it away from her, like real road paint | `glow: 0..1` | `flip` | `paper: true` it falls like a leaf, else it flakes | `on: thing` it comes off when that breaks (a `STREET.put` handle, anything with `.broken`, or `() => gone`) | `seed`.
- **Cost**: one draw for a whole place, 16 triangles a decal, one program, one compressed sheet (2048 with mips, about 5.6 MB on a phone), nothing at boot. Call `DECAL.load()` under your loader so that nothing compiles in play. For something that moves: `DECAL.place('tram', { parent: itsGroup })`, positions in its own space.
- **On floors go big**: behind her the camera is low, a 1.3 m picture lies there as a sliver. 2 m or more, with `long`, its top pointing where she walks (`turn`).
- Later calls lie on top. `DECAL.D.twice` lists the pictures you put twice within 9 m: empty it.
- The pictures (Colin's carved ones, 47; one can be of two kinds): `wall` skull bulb flowerskull hornskull eyewalk lasheye threeyes eyeplanet gloop grin block dizzy heartbomb bolt shroom wisp patchcat crow frog twosnake eyehand fishbone cactus spider zag zee shell point sun wave kite burst | `small` bulb eyewalk threeyes gloop block heartbomb bolt shroom patchcat frog burger noodles toaster can tooth shoe umbrella moon cactus spider bones | `floor` eyewalk fishbone shell chevrons arrow up uturn point sun kite feet bones burst target | `icon` burger noodles toaster can tooth eyehand shoe umbrella moon. Old names still work: they give the nearest new picture (`old` in `sheets.json`).
- **Phone memory**: the sheet stays one 2048 compressed texture on LOW too (about 5.6 MB with mips: what a plain 1024 costs), so there is no second half-size file.
- **Light**: the game's one self-light (`ESLU.uELum` + `SDLIFT`, the same formula as glowPatch), dark paint too. The street things use it as well.
- **Boards drawn in code** (a canvas): `CARVED.ready(() => { CARVED.draw(q, 'tooth', x, y, w, h, turn); texture.needsUpdate = true; })`, `src/03e_carved.js`, 24 pictures of 128 px.
- **The old art**: Perf CITY/LOOK > STREET ART: CARVED / OLD, after a reload. `tools/decals/replace.py` repaints single cells of finished sheets from their `*_old.webp`; run it again after `tools/martatlas.py`.
- **What hangs where in the city + the alley**: `src/12zzz_walls.js`, `JAX.walls.redo()` puts it up again.
- New sheet: `tools/decals/sheets.json`, then `cd tools && npm i`, `python3 tools/decals/pack.py` (cuts, spreads the edge colour so nothing gets a halo, packs, compresses). Look: `node tools/decals/shots.mjs <outdir>` (3 s), in the game: `node tools/decals/ingame.mjs <outdir>`. Switch: Perf CITY/LOOK: DECALS.

**The style picture: `images/reference/style_guide/kuro_store_painted_style.webp`.** It is the illustration style he likes most and goes along with everything. What to take from it (not the girl, not the shop):
- ink lines with a thick and a thin side, broken here and there; shadow as flat shapes with crisp edges
- brush strokes and paper grain you can see; a soft gradient inside a shape; bright chips along painted edges
- cool cyan light along rims, deep darks, muted colours so that one accent pops

What he means by generic: `images/reference/style_guide/generic_arcade_*_colin_note.webp`: flat colour with the same rust splotches over everything, art drawn by code, photo-like rust beside flat computer shapes.

## FIRST: THE PICTURES ON THINGS (this is what Colin means)
His words when he saw plain surfaces painted first: *"the smiley face or the star or the heart, that's more what I was referring to. Think of those as stickers or graffiti or paint, surface details, surface scatter: graffiti on the sides of buildings, sidewalk marks, stickers stuck to railings, interior shop icons. Things like those need to have more of an illustrated, graffiti, painterly style."*

**COLIN'S PICK (Dec 23): THE CARVED STYLE.** `sheets/carved_icons.webp`, `carved_critters.webp`, `carved_tags.webp` (4 x 4 each, real transparency). On the first of them: *"those are dope, I particularly like this sheet, it's a good direction."*
- **The hand:** like carved wooden masks and old game-world murals: angular, chiselled, cut corners, lopsided; patterns inside the shapes; 3 colours a picture; thick uneven dark brush ink; flat planes with one cut shadow; scratched, bleached paint, the wall showing through; one or two short pointed drips. Playful, odd, a bit of attitude.
- **The subjects:** skulls, eyes, grins, critters, junk with a mood, abstract tags that only look like writing, strange symbols, ground marks. Mix it up; he swaps out what he does not like when he sees it in the game.
- **OUT:** white sticker borders; crowns; anything stock; the filler words image generators write (OOPS, NOPE...). Lettering only for a real joke or name of ours, rarely. No portraits of our heroes, robots or slackjaws as street art ("we don't want it to just show the literal characters").
- **Paint more in the same hand:** `EMBLEMS=1 bash tools/paint_sheet.sh out.png "Row 1: ..."` (transparent, uses carved_icons as the reference). New subjects each time, so no two streets wear the same set.

OLD, do not use on anything new (and replace where they are in the game): the first four sheets, in `images/reference/style_guide/sheets/` (masters, never loaded by the game):
- `stickers.webp`: melting smiley, heart with teeth, tired star, skull with gum / eyeball with wings, hot dog, cat with patch, crowned rat / bomb, brain jar, pizza, robot peace hand / frog, drooling TV, bolt, mushroom
- `graffiti.webp`: smiley, crown, heart, star / OOPS, CYAN, NOPE, mouth / snake, rat with can, eye TV, crossed-out robot / ghost, arrow, throw-up, splat
- `shopicons.webp`: noodles, dentist, laundry, burger / key, barber, tyres, fish cafe / pharmacy, ice cream, games, sleep / donut, battery, fortune hand, trophy
- `groundmarks.webp`: arrow, phone zombie, no walking, hopscotch / footprint, devil P, no hot dogs, hand / tooth hole, square bicycle, chalk robot, hearts / coffee ring, skid snake, eye, gum

**A plain smiley, star, heart, crown, arrow or icon drawn by code or font is out.** Use the carved sheets, or paint your own in that hand. Never the same picture twice in one view; place with intent (a cluster on a pole, one big tag on a wall, a trail of ground marks that leads somewhere), turned a little, partly torn, over an edge. Transparent pixels hold random colours: bleed the edge colour outwards before packing, or halos show.

## Rules
1. **No sheet drawn only by a script or a canvas** on anything new. Code may pack, tint, mask and mirror; a painting comes first.
2. **Shared surfaces first:** `images/reference/style_guide/sheets/surfaces_painted.webp` (4 x 4): pink, teal, green, mustard metal / gunmetal, cream plastic, rusty steel, shutter / brick, concrete, planks, velvet / rubber, corrugated, tiles, hazard. Use these cells before painting another metal, so the whole game matches.
3. **Each place or family gets ONE sheet of its own art** with real subjects and jokes: signs, side art, screens, posters, faces, dials, stickers. Example: `sheets/arcade_painted.webp`.
4. **Paint one:** `bash tools/paint_sheet.sh out.png "Row 1: ...; Row 2: ..." <the place's concept picture>`. At most 2 sheets a piece. LOOK at it before using it; paint again when a cell is wrong. Trim about 2 % off every cell (the edges carry a dark line).
5. **Map it so that it shows:** big readable art on big faces, one cell per face, not a tiny crop repeated. Vary by turning, mirroring and tinting. Wear goes where hands, feet and rain go: no even sprinkle of splotches, and no second layer of shader rust over a painted cell.
6. **Do not darken it away.** Paint you cannot see at phone size is wasted: enough own light on the surface at night.
7. **Memory:** ship at 1024 (512 for a small family), webp, one sheet per material, reused; the LOW texture budget stands.
8. **Proof:** a frame beside the concept picture at phone size, day and night. Ask: could this surface be in his style picture?

## NO RULER-STRAIGHT BORDERS (Colin, Dec 24, on a road that simply ended in the grass)
*"That patch of street just ends at such a straight line. We want to avoid straight lines. We have very boxy stuff, but we always kind of break up the straight line, whether with a shader or rubble or just making the line not completely straight, or things like that if possible."*
- Wherever one ground meets another (road, floor, pad, pavement against grass, earth, another floor): no line runs straight for more than about 2 m. Buildings stay boxy; it is the endless BORDER that goes.
- Three sizes of bite, never a regular zigzag: one or two big (2 to 4 m), some medium (about 1 m), many small. Calm stretches between them.
- In this order, cheapest first: 1. the SHADER (a painted border from noise already loaded: earth, cracks, plates) 2. the OUTLINE (the softer ground creeps over the harder one, in its own mesh) 3. a few LOOSE PIECES in two or three heaps with gaps, merged into a mesh that is already there.
- Looks only: colliders and floors stay exactly as they were. Loose pieces stay under about 12 cm.
- Clean race kerbs stay clean; one stone in a while is missing.
- For roads it is done: any map on the road kit gets it from `src/12zzzzzz_edges.js` (docs/ROAD_PIECES.md, "Broken edges"). Picture: `images/feedback/bigpush/edges/b1_road_ends.jpg`.

## EVERYTHING HAS ITS OWN LIGHT (Colin, on Stretch's limousine at night)
*"Neither him nor the limousine have self illumination... characters and cars and guns and power-ups and everything has a little bit of self illumination everywhere, so it looks illustrated and a little flat, kind of toon shaded."*
- Every new material goes through `glowPatch(m, { self: 1 })` (enemies, robots, props) or `{ self: 'veh' }` (vehicles, kits); heroes and what they hold get it by themselves (`hitPatch`, 04). No private versions, no raised `emissive` numbers.
- Since the DARK PAINT LIFT (01 `SDLIFT`, perf LOOK) dark paint gets MORE of it, so it still reads at night; black ink stays black.
- Every sheet you send shows the thing at NIGHT, away from lamps. If you cannot see its shape and its paint, it is not done. Picture: `images/feedback/bigpush/selflit/dark_paint_lift.webp`.
