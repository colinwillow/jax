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
| `tools/outfits/decals.mjs` | the 16 stickers (our own drawings, no real brand): `textures/outfits/decals.webp`, 4 x 4 |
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

## A new hero
Her base body on the Mixamo bones with her own covers in the texture, then `make.mjs <hero>` and a row in `OF.heroes`. The cuts are given in her own joints and centimetres, not in numbers of this body. Not tried on a second body yet.

## Wearing it (`ofPut(rec, look)`)
A look = `{ top, bottom, one, head, feet: { id, c: colour, d: sticker or -1 } }`, saved in `jax.outfit.<hero>`, worn in the game when that hero is played. **Nothing saved yet = the default outfit** (`OFDEF`: cropped tee, cut-off shorts, high-tops); a saved look may leave any place empty. Perf panel, HERO: OUTFITS on / off.
- All pieces become **one skinned mesh + one picture** (2048 px; 1024 on LOW). Built first, then swapped in one go.
- Her skin under it is left out by a new index on a geometry of her own. The KTX2 copy of her model has its triangles in another order, so they are matched by their middles.
- **Shoes** lift her by how far their soles really reach under her own feet (`ofLift`, also given to the idle foot plant in 07b), and hand over to the suit's boots.
- **The skirt** (`ofSway`): every point hangs on a line from the waist. A thigh under it lifts the line until the cloth lies on the leg. Speed, a fall and a turn push it on a spring. Shorts are built in under it. 48 balls inside those shorts move with her skin and push the cloth off a bent hip, and the skirt's outer side is drawn as if 5 cm nearer (`aSway` in the shader), so nothing looks through between two of its points.
- **Armour:** as a plate lands (`OFZ`, the suit's own lock times by bone), the cloth under it is pulled to its `tight` place, so nothing loose sticks out. The suit has no undersuit (since 2805): the clothes are what shows between the plates. The cap goes as the helmet closes.
- Another player's puppet is cloned from her plain body, not in my clothes.

## Cost
A full outfit: 3,100 to 5,500 triangles, 1,300 to 2,500 of her skin hidden, so **+1,800 to 3,000** (budget 6,000). One draw + her x-ray twin + a shadow. Dressing takes 65-200 ms on a desk computer.

## Checked (build 2)
Four outfits in the kick, hurricane kick, slam, slide, roll and run (`2_moves.jpg`); in the normal city, her car, on skates (standing, rolling, in the air) and in the SMASHBALL arena (`2_everywhere_city_car_skates_ball.jpg`); the city by day, evening and night (`2_in_game_day_evening_night.jpg`, taken with the first trousers and shoes); the armour over jeans and cargos (`2_armour_over_loose_legs.jpg`) and over the dress (`2_armour_over_dress.jpg`); the LOW picture size.
Not checked: a real phone, frame rate, the room at night, the bike and the jet, the dress in the car.
Known: legs and arms can still cross the skirt for a moment in a roll; laces are soft up close; the high top is tall, because it hides a heel that stands 11 cm up.

## The room
Arrows beside her at the height of each piece; the panel colours and stickers the piece last touched (tap the sticker = on / off); RANDOM; ARMOUR; IDLE / RUN / MELEE / SLIDE are the real moves held on the spot. Dragging turns the camera and the set together, so she never has to turn. No guns in the room. Opening it picks CYAN / BASE as the hero.

## What failed
- Picking triangles by their middles for a hem: zigzag edges. Hence real cuts.
- Shoes out of her foot skin: lumpy toes. Uppers are swept rings now.
- Image generation for the stickers: no credits on the account, so they are drawn by hand (SVG).
- Trousers draped down from the thigh round the leg bone: they followed the calf and pinched at the ankle.
- Shoe soles along her raised foot: a wedge, read as a high heel.
- Trims by the distance to the cut's plane: they jumped at the armpit.
- The skirt lifted by the thighs only: in a slide the seat came through it.
- `glowPatch` on the clothes: hot pink glowed. Left out on purpose.
