# OUTFITS: real clothes on a hero's base body
Colin, Dec 23: every character is a BASE MESH you dress; clothes are swapped piece by piece; the ARMOUR closes over them. Try it: **`?sb=dressup`** (dev list, folder CHARACTERS). First hero: CYAN / BASE (`cyanbase`).
Pictures: `images/feedback/dressup/`.

**HARD RULE: her own chest and hip covers stay on her always, in every combination and state, also with nothing chosen.** `cover` in the pack marks those triangles; `ofHide` never leaves them out; `tools/outfits/body.mjs` finds them (every triangle there that is not skin colour). Nothing chosen = her body exactly as uploaded. Clothes are ordinary streetwear and sportswear.

## The files
| | |
|---|---|
| `tools/outfits/make.mjs` | the tool: `node tools/outfits/make.mjs cyanbase` (15-25 s). Writes `models/outfits/<hero>.json` + `.bin` (470 KB, all pieces) and `textures/outfits/<hero>_<piece>.webp` (60 KB each) |
| `tools/outfits/garments.mjs` | **THE TABLE: one row a piece** + the colours |
| `tools/outfits/cloth.mjs`, `body.mjs`, `mesh.mjs` | how a piece is made (below) |
| `tools/outfits/paint.mjs` | the pattern of each piece: seams, stitches, pockets, laces, in ink lines |
| `tools/outfits/decals.mjs` | our own 36 prints (no real brand): `textures/outfits/decals.webp` (0-15) + `prints.webp` (16-31, and 32-35 = four long ones) |
| `tools/outfits/paints.mjs` | our own 12 paint jobs, drawn as SVG: `textures/outfits/paint/<id>.webp`, 4 s |
| `src/12zzs_ofpaint.js` | paint jobs, prints, the ready-made looks, RANDOM: all tables |
| `tools/outfits/view.mjs` | a picture in 10 s without the game: `node tools/outfits/view.mjs shots.json out.png [columns]` (a shot = `{look, yaw, pose, vel, sec, suit}`; `sec` = seconds into the armour). With `CLIPS=/path/in/repo.json` a shot can be a moment of a real move: `{clip, at: 0..1, vel}`; the file is the game's own clips: `clip.constructor.toJSON` of `JAX.RECS.cyanbase.full` |
| `src/12zzs_outfit.js` | wearing it: one mesh, one picture, the skin under it hidden, the armour, the skirt |
| `src/12zzs_dressup.js` | the room |

The tools need `cd tools && npm i` (gltf-transform, draco, sharp).

## How a piece is made
1. **Cut** out of her welded body along lines (heights, planes, a slanted neck), so a hem is a clean edge.
2. **Remeshed** evenly, pushed out along smoothed normals. `ease` = how far it stands off.
3. **Draped:** cloth hangs straight down from the widest place above it (`drape`), so a tee falls from the chest, instead of sticking to her. **Trousers (`hang`)** hang round one straight line from the crotch to the ankle, not round her leg's own bends: the outline of the leg + ease, then a taut line over the bulges down to the hem (`r` = how wide), and `gather` draws it in to a cuff. Their triangles are laid out on the hanging shape, not on her thin ankle.
4. **Folds** are real shape + painted ink, placed where cloth pulls: armpit, waist, crotch, back of the knee, ankle. Few, left and right never the same; a wide fold gets a heavy line, a small one a thin line.
5. Hems get a **lip** (thickness). Weights are copied from the skin under it.
6. Laid **flat like a sewing pattern** and painted: one grey picture a piece. R = light, G = trim, B = thread. Colours come at run time. An armhole's trim is measured on the flat pattern from its real edge (`rimD`).
7. It writes which skin it covers (`cov`), which pieces under it it covers (`cov2`), and for every point a second place just off her skin (`tight`), for the armour.

**Shoes:** her bare foot always stands on its toes, heel 11 cm up, in the model and in every clip looked at. So the shoe does not follow her foot: a flat stiff sole on the ground from heel to toe, a high top that hides the raised heel, and only the front bends with her toes (`footW`).

Skirts, soles, sneaker uppers, pockets and the cap are grids of our own (`grids`).

## A new piece = one row in `garments.mjs`
`slot` (top, bottom, one, head, feet), `layer` (what goes over what: leotard 1, tank 2, trousers 3, tee 4, cap 9), `cuts`, `ease`, `drape`, `folds`, `trims`, `decals` (places), `colours` (`[name, cloth, trim, thread]`). Then a painter with the same name in `paint.mjs`, and run the tool. A leotard goes under any trousers; a dress takes the bottom's place (`OFFULL`).

## PAINT JOBS + PRINTS
**A piece = SHAPE + PAINT JOB + PRINTS.** The paint job is a picture on the flat sewing pattern, under the folds, seams and ink. The prints are cells of an atlas on named places. Everything ends in the ONE picture of the outfit: no extra texture, no extra draw.

**ADD A PAINT JOB (Colin's recipe)**
1. Make a square picture that tiles, 512 x 512 px, webp. Thick ink, flat colours, no photo.
2. Put it in `textures/paints/` as `<id>.webp` (small letters, a-z and _).
3. Add ONE entry to `PAINTS` in `src/12zzr_paints.js`: `<id>: 'ITS NAME'`. That is all: clothes, cars and guns can all wear it. On clothes it shows twice: in its own colours, and redrawn in the colours of the piece.
4. Optional: how wide it lies on the cloth, in cm, in `OFCM` (`src/12zzs_ofpaint.js`); without it 50.

Only for clothes, and tinted by the piece's three colours: draw it in pure RED (= the cloth colour), GREEN (= trim), BLUE (= thread), WHITE and BLACK (= ink), save it as `textures/outfits/paint/<id>.webp`, and add a row to `OFPAINTS`: `['<id>', 'ITS NAME', { cm: 40 }]`. `body: 1` instead of `cm` = laid ONCE over the whole garment (a split, a drip from the collar); `full: 1` = keep the picture's own colours.

**ADD STICKERS:** a 4 x 4 sheet in `textures/stickers/<sheet>.webp` + one entry in `STICKERS` (`12zzr_paints.js`). All 16 are prints for clothes at once.

**A look is ids only:**
`{ top: { id: 'over', c: 5, p: 's.skulls', c2: 6, p2: 'checker', pr: { chest: 'skulls.5', back: [21, 1.3, 12] } }, bottom: { .. }, .. }`
- `c` colours (a number in the piece's list; in `OFLOOKS` a name). `p` paint job: `acid` = ours, `s.skulls` = shared in its own colours, `t.skulls` = shared in the piece's cloth + trim colours. None = plain.
- `c2`, `p2` = the second material of the piece (`zone` in `garments.mjs`: sleeves, one leg, below the knee ..). Left out = the same as the first; `p2: null` = plain.
- `pr` = prints by place: an id, or `[id, size, turn in degrees]`. Ids: 0-35 ours, `skulls.3` = shared sheet + cell. Long places (down a leg, along a sleeve) take a long print once, or a square one three times.
- An old saved look (`d` = one sticker) still works: `ofPr` turns it into the first two places.
- A paint job or print that will not load is left off; the cloth is there anyway.

**The second material** is the alpha of the mask sheet (170 = second, 255 = first); a painter in `paint.mjs` sets `o.z`.
**Slots:** top, outer (over the top), bottom, one, extra, head, feet. The outfit picture is 2 x 2 cells and gets a third row only while outer or extra is worn: 2048 x 2048 or 2048 x 3072; on LOW 1024 x 1024 (5.6 MB with mipmaps) or 1024 x 1536 (8.4 MB).
**Looks:** `OFLOOKS` = the ready-made ones. `ofRandom` = one set of colours, one loud piece, the rest quiet, one oddity, one to three prints.
See them: `node tools/outfits/view.mjs tools/outfits/views/looks.json out.png 8` (`look: 3` = ready-made look 3, `look: { rnd: 7 }` = a throw of the dice, `look: { $: 1, .. }` = colours by name).

## A new hero
Her base body on the Mixamo bones with her own covers in the texture, then `make.mjs <hero>` and a row in `OF.heroes`. The cuts are given in her own joints and centimetres, not in numbers of this body. Not tried on a second body yet.

## Wearing it (`ofPut(rec, look)`)
A look (its fields: PAINT JOBS + PRINTS above) is saved in `jax.outfit.<hero>`, worn in the game when that hero is played. **Nothing saved yet = the default outfit** (`OFDEF`: cropped tee, cut-off shorts, high-tops); a saved look may leave any place empty. Perf panel, HERO: OUTFITS on / off.
- All pieces become **one skinned mesh + one picture** (2048 px; 1024 on LOW). Built first, then swapped in one go.
- Her skin under it is left out by a new index on a geometry of her own. The KTX2 copy of her model has its triangles in another order, so they are matched by their middles.
- **Shoes** lift her by how far their soles really reach under her own feet (`ofLift`, also given to the idle foot plant in 07b), and hand over to the suit's boots.
- **The skirt** (`ofSway`): every point hangs on a line from the waist. A thigh under it lifts the line until the cloth lies on the leg. Speed, a fall and a turn push it on a spring. Shorts are built in under it. 48 balls inside those shorts move with her skin and push the cloth off a bent hip, and the skirt's outer side is drawn as if 5 cm nearer (`aSway` in the shader), so nothing looks through between two of its points.
- **Armour:** as a plate lands (`OFZ`, the suit's own lock times by bone), the cloth under it is pulled to its `tight` place, so nothing loose sticks out. The suit has no undersuit (since 2805): the clothes are what shows between the plates. A hat stays on: the suit has nothing on her head.
- **Never undressed in play.** Bots, other players and the breakaway target get the DEFAULT outfit: it is baked once per hero when she loads (`ofDefBake`: one geometry, one half-size picture, one material) and every copy shares it, on the copy's own skeleton (`ofCopy`, through `netPuppet` and `botClone`). The target wears the `tight` version, because its armour is on.
- Her clothes are put on inside her load, so nobody sees her before them. The download is tried 4 times; if it fails for good, she is replaced by the hero in `OFALT` (`OF.fell` says so). Only a player who saved an EMPTY look has just her base covers.
- Tests: `BLOCK='models/outfits' node tools/outfits/game.mjs ...` makes those downloads fail; `JAXDIR=/other/checkout/` serves another tree.

## Cost
A full outfit: 3,100 to 5,500 triangles, 1,300 to 2,500 of her skin hidden, so **+1,800 to 3,000** (budget 6,000). One draw + her x-ray twin + a shadow. Dressing takes 65-200 ms on a desk computer.

## Checked (build 2)
Four outfits in the kick, hurricane kick, slam, slide, roll and run (`2_moves.jpg`); in the normal city, her car, on skates (standing, rolling, in the air) and in the SMASHBALL arena (`2_everywhere_city_car_skates_ball.jpg`); the city by day, evening and night (`2_in_game_day_evening_night.jpg`, taken with the first trousers and shoes); the armour over jeans and cargos (`2_armour_over_loose_legs.jpg`) and over the dress (`2_armour_over_dress.jpg`); the LOW picture size.
Not checked: a real phone, frame rate, the room at night, the bike and the jet, the dress in the car.
Known: legs and arms can still cross the skirt for a moment in a roll; laces are soft up close; the high top is tall, because it hides a heel that stands 11 cm up.

## The room
Arrows beside her at the height of each piece; the panel changes the piece last touched: COLOUR, PAINT (BODY / its second material; ITS COLOURS / MY COLOURS for a shared print), PRINTS (tap a place, tap a print; SIZE, TURN; the crossed one = none), LOOKS (the ready-made ones). The rows scroll sideways. RANDOM; ARMOUR; IDLE / RUN / MELEE / SLIDE are the real moves held on the spot. Dragging turns the camera and the set together, so she never has to turn. No guns in the room. Opening it picks CYAN / BASE as the hero.

## HANDOVER (build 2818, for the next worker)
**Where it stands.** 10 pieces on CYAN / BASE, colours, 16 stickers, skirt, armour, the room, a default outfit. Colin, on 2816: "I love those outfits, way to go." Next (his idea): paint jobs + several prints a piece, then new shapes. Not begun.

**How the parts fit for that job**
- `make.mjs` paints ONE sheet a piece with three masks (R light, G trim, B thread). `ofPaint` (12zzs_outfit) colours them on a canvas at run time: 4 quarters (`OFQ` = slot to quarter), 1024 px each, 512 on LOW, and draws the sticker. A paint job belongs there: between the plain cloth colour and the R light, so folds, seams and ink stay on top. A second material zone needs a mask: G and B are taken, alpha is the free one.
- Print places are the rows' `decals` (`n, limb, a` = degrees, `s` = height, `w` = cm); the tool turns them into a place + turn on the sheet. A look holds one `d` a piece now; several prints need a new, still small, field. Old saved looks must keep working.
- UVs are flat panels in cm, one scale a piece (5.9 to 12.7 px per cm at 1024), panels in no fixed place: a pattern that must run on over a seam should be laid out by limb angle + height, not by sheet position.
- `hang` (cloth.mjs) = trousers and any wide leg. `ofSway` moves every grid with `sway: 1`, but it is written for ONE ring round the hips; a coat tail or a hanging sleeve needs it made general.
- `layer` + `cov` / `cov2` decide what hides what. One piece a slot now, so a jacket over a tee needs a new slot (and a quarter of the picture: there are 4 for 5 slots, as `one` shares).
- The armour's lock times are copied in `OFZ`. If the armour is rebuilt, they must be read again.

**Tools for looking** (first `cd tools && npm i`; `node_modules` must not be committed, and `bump.sh` wants it gone)
- `node tools/outfits/view.mjs tools/outfits/views/eight.json out.png 8`: 8 outfits front + back in 20 s. Also `trousers.json`, `armour.json`; moves: `CLIPS=/tools/outfits/views/clips.json node tools/outfits/view.mjs tools/outfits/views/moves.json out.png 8`.
- `tools/outfits/game.mjs`: the real game, headless. `Q='go=1' SUIT_OUT=<dir> RAPIER=<folder with node_modules/@dimforge/rapier3d-compat> node tools/outfits/game.mjs 7961 '{"jax.char":"cyanbase"}'`; then POST JS to `localhost:7961/`, `/shot/x.png`, `/log`, `/quit`. It takes 2 to 4 minutes to load: wait until `#load` is gone. `JAX.ofPut(rec, look)`, `JAX.camHook = cam => ..`, `JAX.usSet(true)`, `JAX.ultraSuit.hold = 1.2`, `JAX.veh.spawn('hero')` then `.on('hero')`, a pointerdown on `#skbtn` = skates.

**Open**
- Bots and other players' CYAN / BASE are cloned from her plain body (12_bots, 11_net), so they should still show only the base covers. Read in the code, not tested. Asked, no answer yet.
- Not checked: a real phone, frame rate, the whole game on LOW, the room at night or opened fresh with the default look, bike + jet, the dress in the car or on skates, evening + night with the new trousers, the suit-up pose with dress / cargos / leotard / tank / cap, whether the base covers show for a moment while the clothes load.
- Weak: laces soft, the high top is tall (it hides a heel that stands 11 cm up), a limb can cross the skirt in a roll, spikes on the tee's sleeve in a slide.
- Pictures in the repo: always clothed, no low angles under the skirt.

## What failed
- Picking triangles by their middles for a hem: zigzag edges. Hence real cuts.
- Shoes out of her foot skin: lumpy toes. Uppers are swept rings now.
- Image generation for the stickers: no credits on the account, so they are drawn by hand (SVG).
- Trousers draped down from the thigh round the leg bone: they followed the calf and pinched at the ankle.
- Shoe soles along her raised foot: a wedge, read as a high heel.
- Trims by the distance to the cut's plane: they jumped at the armpit.
- The skirt lifted by the thighs only: in a slide the seat came through it.
- `glowPatch` on the clothes: hot pink glowed. Left out on purpose.
