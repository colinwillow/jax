# OUTFITS: real clothes on a hero's base body

**SLEEK FIRST (Colin, Dec 24; the rule for ALL clothes).** Her slim, athletic outline stays readable from the game camera in every outfit: waist, long legs, slim arms. There are two ways only: a piece is **FITTED** (close to the body, thin cloth: `slim()` in junk.mjs) or it **FLOWS** (light cloth that really moves: coat tails, skirt, ribbons, scarf, open hem: `float` on a hanging grid). Never a stiff, thick shape that just sits there. Bulk only as small accents: collar, cuffs, boots, headphones, and boots no wider than needed. No clean white (`bone: 1` = warm old bone, grime at the seams), no white specks on dark cloth.
Colin, Dec 23: every character is a BASE MESH you dress; clothes are swapped piece by piece; the ARMOUR closes over them. Try it: **`?sb=dressup`** (dev list, folder CHARACTERS), or in her workshop `?sb=garage` (`docs/GARAGE_ROOM.md`). First hero: CYAN / BASE (`cyanbase`).
Pictures: `images/feedback/dressup/`.

**HARD RULE: her own chest and hip covers stay on her always, in every combination and state, also with nothing chosen.** `cover` in the pack marks those triangles; `ofHide` never leaves them out; `tools/outfits/body.mjs` finds them (every triangle there that is not skin colour). Nothing chosen = her body exactly as uploaded. Clothes are ordinary streetwear and sportswear.

## The files
| | |
|---|---|
| `tools/outfits/make.mjs` | the tool: `node tools/outfits/make.mjs cyanbase` (15-25 s). Writes `models/outfits/<hero>.json` + `.bin` (470 KB, all pieces) and `textures/outfits/<hero>_<piece>.webp` (60 KB each) |
| `tools/outfits/garments.mjs` | **THE TABLE: one row a piece** + the colours |
| `tools/outfits/cloth.mjs`, `body.mjs`, `mesh.mjs` | how a piece is made (below) |
| `tools/outfits/paint.mjs` | the pattern of each piece: seams, stitches, pockets, laces, in ink lines |
| `tools/outfits/decals_carved.py`, `decals.mjs` | our own 36 prints (no real brand): `textures/outfits/decals.webp` (0-15, cut from the CARVED sheets; do not write it with decals.mjs again) + `prints.webp` (16-31, and 32-35 = four long ones) |
| `tools/outfits/paints.mjs` | our own 12 paint jobs, drawn as SVG: `textures/outfits/paint/<id>.webp`, 4 s |
| `src/12zzs_ofpaint.js` | paint jobs, prints, the ready-made looks, RANDOM: all tables |
| `tools/outfits/view.mjs` | a picture in 10 s without the game: `node tools/outfits/view.mjs shots.json out.png [columns]` (a shot = `{look, yaw, pose, vel, sec, suit}`; `sec` = seconds into the armour). With `CLIPS=/path/in/repo.json` a shot can be a moment of a real move: `{clip, at: 0..1, vel}`; the file is the game's own clips: `clip.constructor.toJSON` of `JAX.RECS.cyanbase.full` |
| `src/12zzs_outfit.js` | wearing it: one mesh, one picture, the skin under it hidden, the armour, the skirt |
| `src/12zzs_dressup.js` | the room |

The tools need `cd tools && npm i` (gltf-transform, draco, sharp).

## How a piece is made
1. **Cut** out of her welded body along lines (heights, planes, a slanted neck), so a hem is a clean edge.
2. **Remeshed** evenly, pushed out along smoothed normals. `ease` = how far it stands off.
3. **THE CUT (`cutT`, `fit` in cloth.mjs):** a top follows HER outline at every height + the ease of that zone: `cutT([shoulders, chest, waist, hips], { front, side, back })`, ease in cm, front / side / back = how fast the cloth may come in under the chest (cm per cm). The waist is the narrowest place, nothing stands further out than the chest. **Never give a garment a radius of its own** (see What failed). **Trousers (`hang`)** hang round one straight line from the crotch to the ankle: her outline + `ease`, `follow` = how much of her own shape they keep (jeans .55, cargos .35, hazard suit 0), the rest a taut line down to the hem (`r` = how wide), and `gather` draws it in to a cuff. A skirt flares only below her hips (`flare`).
4. **Folds** are real shape + painted ink, placed where cloth pulls: armpit, waist, crotch, back of the knee, ankle. Few, left and right never the same; a wide fold gets a heavy line, a small one a thin line.
5. Hems get a **lip** (thickness). Weights are copied from the skin under it.
6. Laid **flat like a sewing pattern** and painted: one grey picture a piece. R = light, G = trim, B = thread. Colours come at run time. An armhole's trim is measured on the flat pattern from its real edge (`rimD`).
7. It writes which skin it covers (`cov`), which pieces under it it covers (`cov2`), and for every point a second place just off her skin (`tight`), for the armour.

**Shoes** (`rings`, `upper`, `sole` in garments.mjs): rings swept round her flat foot and a flat stiff sole from heel to toe, 4 cm thick; the shoe goes with the Foot bone, its front bends with the toes. The toe of the upper keeps inside the sole's outline (`kS`), both share one middle line (`CX`).

## HER FEET (Dec 23)
Colin: she was rigged "like the position they would be in high heels", so shoes and rollerblades looked wrong. `node tools/cyanbase/feet.mjs cyan_base_old.glb cyan_base_game.glb` makes the body with flat feet out of the old one: the foot unrolled at ankle, middle and toes, the heel's back and the front of the ankle put right, the sole level; no point, weight, bone name or picture changes, only places. Then `ktx2conv.mjs`, `outfits/make.mjs`, `armour/make.mjs`.
| measured (cm at her size) | old | flat | cyanb |
|---|---|---|---|
| heel over ball, rest pose | 8.4 | 0 | -0.2 |
| heel over ball, idle | 5.7 | -0.2 | -0.4 |
| heel over ball, planted foot, walk / run | 7.3 / 7.6 | 3.7 / 2.7 | -0.8 / 0.5 |
| ankle joint / toe joint over the ground | 18.0 / 1.9 | 8.3 / 1.2 | 18.3 / 5.2 (boots) |
| foot length | 20 | 27 | 33 (boots) |
| hips over the ground, rest | 101.5 | 91.8 | 104.9 |
| knee bend, idle | 43 deg | 43 deg | 43 deg |

- She is 9.7 cm lower at the same size: `headY` 1.517 -> 1.42.
- **The ankle -> toe line decides how a borrowed clip lays the foot** (`retargetClips` turns it onto the clips' own 32.3 deg). It has cyanb's 41.7 deg now; with 32.3 the ball stood 2.5 cm lower than the heel.
- Skates, for her only: `skSole` .012 and `skMid` .078 (the skate's middle in front of the ankle) in her CHARS row.
- **HERO: FEET (BASE): FLAT / OLD** in the perf panel loads the page again. OLD = `cyan_base_old.glb` with its own clothes and armour (`cyanbase_old*`, `armour_cyanbase_old*`). When Colin has seen it, the old set can go, but keep `cyan_base_old.glb`: the tool reads it.
- The idle foot plant (07b `hlfData`) counted her shoes as part of her foot, so she stood 2.3 cm over the floor in shoes. It reads her skin only now.
- `node tools/feet/measure.mjs x.glb` (from tools/) prints any hero's foot numbers.

## HER HIPS AND HER STANCE (Dec 23; all the Cyans)
Colin: "she's being held in place by her hips and her feet go out and then come back". Two causes, both in how a clip reached her, not in her rig: she needs no new rig.
- **The hips' travel was thrown away.** `stripRootXZ` (07) keeps a sway under `ROOTM.sway` = .25, meant as metres; the Cyans' clips are in centimetres, so everything over 2.5 mm was pinned. `idle2` (the weight shift) lost 18 cm and its feet slid 17. Heroes in `HIPT.ids` are measured in metres now and their sideways / forward travel goes by their leg length; the height still goes by the hips' height over the floor (from her rest height she sank 8 cm in rolls and knockdowns).
- **The suit-up take's hips were turned back** by more than half (`USPF.hips` .45, now 1). His hunch comes out in the spine only.
- **FEET STAY PUT** (`footLock`, 07b): while she stands each sole has a place and a heading, held by a two-bone leg IK. Where the clip wants a foot more than 6 cm away she takes a step (.24 s), one foot at a time. The suit-up steps into its wide stance and holds it (`loose`).
- **Skates:** `skcAlign` tipped the whole skater back by 2.3 deg to match her head (off under 15 deg now), and `skcBalance` tips the pelvis forward in the poses whose weight hangs behind the skate (daffy, one foot back, swizzle, the plain idles).
- Walk: one cycle per 1.65 m (`TIER.len.walkC`), what the clip covers on her legs.
- Switches: HERO: HIP TRAVEL (CYANS), PLAYER & MOVES: FEET STAY PUT (CYANS).
- Checks: `node feet/clips.mjs <hero> [clips]` (no game, 2 s: hips' turn + travel, source against hers, foot drift, side view), `node feet/live.mjs <hero> [query]` (the game). `OLD=1` on the first = before.
- **Not solved:** jogging and running still slip, as the stride length is set by feel (`TIER.len` 2.5 / 3.4 m; the clips cover 3.9 / 2.5 m on her legs). Kicks: the takes' own feet slide 8 to 32 cm.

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
`docs/BASE_BODY.md` (for whoever makes the body), then `cd tools; node hero_import.mjs <file.glb> <id>`: checks the file, cuts every garment again on that body, prints what does not fit. Its list of bodies is `tools/outfits/heroes.json`. `node outfits/stretch.mjs out.glb` makes a test body of other proportions out of Cyan's. `HERO=<id> node outfits/fitcheck.mjs`, `BODY=... HEROID=<id> node outfits/view.mjs ...` work on it too.

## WHOLE LOOKS + THE NEW SLOTS (build 4)
Nine looks in `OFLOOKS`: EXPRESS (courier), GOO LAB (mad scientist), DOWNPOUR (rain cape), APEX (road racer), SNACK BAR (mascot), GREASE MONKEY (mechanic), HOT HANDS (street brawler), HIGH VOLTAGE (super hero), BUZZKILL (bee wrangler). Each is a dressed copy of her in the showroom, folder OUTFITS (`12zzs_looks.js`, `OFSHOW`: a new row = one line, nothing is made before it is opened). Design sheets: `images/reference/bigpush/clothes/`.
- **The second three (Dec 23):** `tiger` vest, `balloons`, `ropebelt`, `wraps`, `headband`; `hero` suit, `halfcape`, `gauntlets`, `herobelt`, `eyemask`; `honeycomb`, `bloomers`, `beebelt`, `beehat` (its veil is a net of cords, so no see-through layer). Net triangles 5,893 to 5,917: nothing to spare. What hangs from a belt needs `tight: skinT(-1.2)`, or it looks through the hip plates. `fitcheck` has a limit `balloon` for trousers that are round on purpose, and skips both capes. `poke.mjs`: 943 triangles for the three over nine moves, most of it skin at the brawler's and the bee's hems and armholes in the run (46 to 64).
- **Slots:** top, outer, bottom, one, extra (gloves), pads (knees), bag, face, head, feet. `OFQ` = where a slot lies in the picture and how big (1 or .5). Head, face, bag, pads never hide another piece (`OFSOLO`). Never on by default, and RANDOM never adds a bag, a face piece or pads.
- **`tools/outfits/gear.mjs`** = the table for whole looks, `paint_gear.mjs` = its painters. A `raw: 1` piece has no cloth cut from her skin, only grids. Helpers: `box`, `tube`, `strap`, `hairR` (her hair's radius all round), `plate` (a dome plate over a joint), `patch`, `band`, `roll`, `tail`, `B.capP` (a point on a cap). A grid's outside: u to her left, v up = `flip: false`. If a piece comes out dull and dark, it is inside out: turn `flip`.
- **`asis: 1`** = her own triangles are kept (gloves with real fingers).
- **`fold: [z0, k]`** = a bag that folds flat on her back in a roll, a slide, on a seat (`ofFold`).
- **`cape: [y0, y1]`** = flies from the shoulders (`ofCape`): 12 springs round her, wind, turns and falls; only outwards from where it was sewn.
- **`ofOver`** lifts a strap or a belt over whatever is worn under it.
- `ITEMS=a,b node outfits/make.mjs cyanbase` makes only those (seconds; a NEW piece must be named). All of them: two minutes, four at a time, so run it in the background.
- `poke.mjs`: `ONLY=RACER,CAPE`, `PAGES=2`. `fitcheck.mjs`: `LOOSE` = 'wide' for what is wide on purpose.
- LOW: her clothes are one picture of 768 x 1152; the phones' texture cap is lifted for that one upload (`ofPut`), or three rows of slots came out at a third of their size.
- Two pieces may not have two colours of one name: the looks find a colour by its name.

## Wearing it (`ofPut(rec, look)`)
A look (its fields: PAINT JOBS + PRINTS above) is saved in `jax.outfit.<hero>`, worn in the game when that hero is played. **Nothing saved yet = the default outfit** (`OFDEF`: cropped tee, cut-off shorts, high-tops); a saved look may leave any place empty. Perf panel, HERO: OUTFITS on / off.
- All pieces become **one skinned mesh + one picture** (2048 px; 1024 on LOW). Built first, then swapped in one go.
- Her skin under it is left out by a new index on a geometry of her own. The KTX2 copy of her model has its triangles in another order, so they are matched by their middles.
- **Shoes** lift her by how far their soles really reach under her own feet (`ofLift`, also given to the idle foot plant in 07b), and hand over to the suit's boots.
- **What hangs** (`ofSway`): a skirt, a coat tail, the lower half of the long tee, tied sleeves, belt ends. In `garments.mjs` such a part is a grid with `sway: 1` (helpers `flare` and `tail`); the tool writes a row for each in `sways`, and each row is a GROUP with its own ring round her. Every point hangs on a line from its ring. A thigh under it lifts the line until the cloth lies on the leg. Speed, a fall and a turn push it on a spring. Her legs are measured as they are dressed (wide trousers push further), 48 balls under the cloth that covers her hips move with her skin, and **nothing pushes a point in the pose it was sewn in** (it keeps its own distance), so the standing shape is exactly the one in `garments.mjs`. Its outer side is drawn as if 5 cm nearer (`aSway` in the shader).
- **A jacket over a tee:** the jacket tells by body triangle how far it stands off her (`clr`, half millimetres); what is under it is kept inside that, and left out where it is well covered (`cov2`). What hangs is only left out above the hem of the piece over it (`ofHem`): a hoodie can never swallow a skirt.
- **What cannot be worn together** (`ofRule`): any jacket over the fighter wrap (its shoulder guard) or over the skater dress (its wide skirt); a jacket, the long tee or the fighter wrap with the half-worn hazard suit. The newest choice stays, the other makes way for something plain.
- **Armour:** as a plate lands (`OFZ`, the suit's own lock times by bone), the cloth under it is pulled to its `tight` place, so nothing loose sticks out. The suit has no undersuit (since 2805): the clothes are what shows between the plates. A hat stays on: the suit has nothing on her head.
- **LEGGINGS** (`leggings`, layer 1.5): in the wardrobe only. Under the ultra suit the default outfit wears the tank top + shorts, and a dark CORSET garment (`corset`: in the files, never in the wardrobe, the prizes or RANDOM) is added: `src/12zzs_ultraunder.js`, docs/ULTRA_SUIT.md "What shows, what is closed". `outfits/make.mjs` ends with `tools/armour/cloth.mjs`, which measures every garment under the armour; without it a changed garment looks through the plates.
- **Never undressed in play.** Bots, other players and the breakaway target get the DEFAULT outfit: it is baked once per hero when she loads (`ofDefBake`: one geometry, one half-size picture, one material) and every copy shares it, on the copy's own skeleton (`ofCopy`, through `netPuppet` and `botClone`). The target wears the `tight` version, because its armour is on.
- Her clothes are put on inside her load, so nobody sees her before them. The download is tried 4 times; if it fails for good, she is replaced by the hero in `OFALT` (`OF.fell` says so). Only a player who saved an EMPTY look has just her base covers.
- Tests: `BLOCK='models/outfits' node tools/outfits/game.mjs ...` makes those downloads fail; `JAXDIR=/other/checkout/` serves another tree.

**Taken out:** `OFGONE` (12zzs_outfit) = pieces that are in the files but nowhere in the game: wardrobe, looks, RANDOM, prizes, and a saved look drops them. Today the snapback (Colin: "looks stupid"). The head slot stays for hats and helmets to come; nobody wears anything on the head unless the player picks it.

## Cost
The 26 ready-made looks: **+2,100 to 5,350** triangles net (budget 6,000; the most is LONG COAT + cargos + gloves). One draw + her x-ray twin + a shadow. Dressing takes 65-200 ms on a desk computer.

## Checked (build 2)
Four outfits in the kick, hurricane kick, slam, slide, roll and run (`2_moves.jpg`); in the normal city, her car, on skates (standing, rolling, in the air) and in the SMASHBALL arena (`2_everywhere_city_car_skates_ball.jpg`); the city by day, evening and night (`2_in_game_day_evening_night.jpg`, taken with the first trousers and shoes); the armour over jeans and cargos (`2_armour_over_loose_legs.jpg`) and over the dress (`2_armour_over_dress.jpg`); the LOW picture size.
Not checked: a real phone, frame rate, the room at night, the bike and the jet, the dress in the car.
Known: legs and arms can still cross the skirt for a moment in a roll; laces are soft up close; walking and running she lands a little more on the ball than cyanb.

## The room
Arrows beside her at the height of each piece; the panel changes the piece last touched: COLOUR, PAINT (BODY / its second material; ITS COLOURS / MY COLOURS for a shared print), PRINTS (tap a place, tap a print; SIZE, TURN; the crossed one = none), LOOKS (the ready-made ones). The rows scroll sideways. RANDOM; ARMOUR; IDLE / RUN / MELEE / SLIDE are the real moves held on the spot. Dragging turns the camera and the set together, so she never has to turn. No guns in the room. Opening it picks CYAN / BASE as the hero.

## HANDOVER, WHOLE LOOKS (Dec 24; the older handover below still holds)
**Done:** the flecks on the fighter wrap and the hazard suit, the slots, nine whole looks, the hero import (`docs/BASE_BODY.md`), a showroom row for each look. 31 of 31 pass `fitcheck`.
**Looked at in the real game (LOW):** all nine standing, in a roll and a slide, in the lot at night; the courier, scientist, cape and the last three on skates; the courier, scientist, cape, mascot, brawler, hero and bee in the buggy. The last three in the city by day, evening, night and dream; the armour closing over them in six steps; in the wardrobe the looks arrive whole and the HAT and FACE rows step through.
**Not looked at:** a real phone or its frame rate; crouch (only the landing pose); racer and mechanic in a car; racer, mascot and mechanic on skates; bike and jet; the new pieces on any body but Cyan's in the game.
**Weak:** skin crosses a hem or an armhole for a moment in the run (scientist, mascot, brawler, bee: 46 to 65 triangles). All nine looks are under 6,000 triangles net, but the courier (5,994) and the scientist (5,992) have nothing left and the brawler, hero and bee about 100. The hero's bag slot is the belt, so no bag with it.
**Traps:** a sandbox locks the time of day. In a slow headless page the time fades over frames: set `JAX.TIME.mode`, `.e` and `.f` together. So look at the light in `?go=1`. New files under `models/outfits` and `textures/outfits` must be added by hand to the commit.
**A copy of her without legs or a head (fixed Dec 24):** on phones PLAYER HI-RES (`10_update.js` HIRES) puts her on layer 5 and draws that layer only inside her own box on the screen. A clone keeps the layer, so its body showed only where it crossed that box, while its clothes (made fresh, layer 0) were whole. `cloneVis` (11_net: bots, players, targets, dummies) and `ofShow` now set a copy to layer 0. **Any new `skClone(rec.scene)` must do the same.** It never shows at desktop quality: look with an emulated phone (`tools/showroom.mjs`).
**The next round (Dec 24), done:** `labcoat` hangs straight to her calf (`H.flare` option `long`: its lower part goes with her shins, so it does not cut through them); three pairs of shoes of their own: `runners` (courier), `stormers` (rain cape), `snackers` (mascot: her boots with striped socks), all made by `boot(rows)` + `pair` beside the stompers; the racer's orange and white go round the back; the mascot's stripes are clean, the bun fatter; the cape has a cloud badge, mud from the hem up and a wider hood that stands off her back. `mascot` is as puffy as `fitcheck` allows: a rounder one means a higher limit there.
**The small hip plate over shorts:** `src/12zzs_hipplate.js` leaves set one's `hip shield` off while `shorts` or `bikers` are worn; `tools/armour/cloth.mjs` does not cut the shorts away under it. A new short garment goes in both lists. The breakaway target keeps its plate (it wears a fixed copy).
**ROUND THREE, THE JUNKYARD (Dec 24):** the ten looks of `images/reference/bigpush/clothes/junkyard_a/b.webp`. Their pieces are in `tools/outfits/junk.mjs`, their paint in `paint_junk.mjs`. Done: SLEEP MODE (the junk robot fan: `sleepy`, `pleats`, `slouchers`), SPARE PARTS (the scrap mechanic: `scrapjacket`, `zipneck`, `scrapcargo` with one leg cut off, `scrapboots`), BIG MOUTH (the skate gremlin: `gremlin`, `gremshorts`, `plateknees`, `gremboots`), DEAD AIR (the radio pirate: `piratecoat`, `piratepants`, `pirateboots`). A pair of shorts the small hip plate is not worn over stands in TWO lists: `HPS.over` (12zzs_hipplate) and the regex in `tools/armour/cloth.mjs`; then bake the four armour cloths again.
- **A light on the cloth:** a painter sets `o.glow = 1`. The outfit picture's alpha carries it (85); `ofPaint` makes it cyan whatever the colours, `ofMat` lets it shine.
- **A part that moves by itself:** a grid with `anim: { k, c, ax }`; `src/12zzs_ofalive.js` moves it. `eye` = the screen's eyes (shut, a slow blink, open and happy now and then and in the air), `key` = turns about its axis.
- **The robot boot:** `boot(rows, fat)` + `pair` + `tongue`, painted by `clunk(c, o, { sole, tread, cuff, side, strap, toe, heel })`. `slate` = a flat plate with round corners, `pouch` = one on the upper arm.
- **Wound inside out:** a grid drawn the wrong way round shows its own dark inside; until now that was every pocket on her left and on her front, the socks, the bib and the lapels. `cloth.mjs` turns such a part by itself; `node outfits/wound.mjs` lists what is left (90 s for all; slabs and soles are listed but fine).
- **Light cloth:** `H.flare(X, { float: 1, .. })` or `{ ...H.tail(..)(X), float: 1 }`: that hanging group lags, streams behind her and flutters (`fl` in `ofSwayMake` / `ofSway`). A coat = several `H.flare` panels with their own a0 .. a1, each its own group. `anim: { k: 'swing', c, ax }` = a loose wire on arm or shoulder.
- **Waiting:** the tin toy soldier and the road crew are written in junk.mjs (their paint too) but taken out at its end; they were cut before SLEEK FIRST and need slim shapes.
**Next, if wanted:** the design sheets are in `images/reference/bigpush/clothes/`; every sheet so far is built, so a new look starts with a new sheet.

## HANDOVER (after build 3, for the next worker)
**Where it stands.** 21 pieces on CYAN / BASE (the snapback is made but taken out, `OFGONE`). Build 1: nobody is undressed in play. Build 2: paint jobs, prints, two materials, looks. Build 3: BAGGY HOODIE, FIELD JACKET, ROAD CREW VEST, LONG COAT (slot outer), LONG TEE, LOPSIDED TOP, RING FIGHTER WRAP (top), HAZARD SUIT HALF DOWN (bottom), FINGERLESS GLOVES (extra), JUMPSUIT (one: neck to ankle, made to go under the armour), LOW RUNNERS (feet); the high-tops slimmed; 26 ready-made looks. No shop, drops or prices for paint and prints yet (12zzw_chipslots gives whole pieces and one sticker, `d`, which goes on top of the prints).

**A new shape, in short**
0. `full: <height>` = a suit that covers torso and legs, with the waist seam there.
1. A row in `garments.mjs`: cuts, drape, folds, trims, print places. Jackets start from `jk(hem, sleeve, gathered)`; sewn-on parts are grids: `hood`, `collar`, `lapel`, `band`, `knot`, `flare`, `tail`, `patch`. `hangR` reads the finished cloth, so a sewn-on part starts exactly on it. `fine: .5` = smaller triangles towards the wrist (else a wide cuff has four corners).
2. A painter with the same name in `paint.mjs` (`o.z` = second material). Colours of its own in `PAL`; every piece also gets the 8 sets.
3. `cd tools && node outfits/make.mjs cyanbase` (30 s for all), look with `view.mjs`, a look in `OFLOOKS`.

**Tools for looking** (first `cd tools && npm i`; `node_modules` must not be committed, and `bump.sh` wants it gone)
- `node tools/outfits/view.mjs tools/outfits/views/eight.json out.png 8`: 8 outfits front + back in 20 s. Also `looks.json` + `looks3.json` (the 26 looks), `shoes.json`, `paint.json`, `random.json`, `trousers.json`, `armour.json`; moves: `CLIPS=/tools/outfits/views/clips.json node tools/outfits/view.mjs tools/outfits/views/moves.json out.png 8`.
- `tools/outfits/game.mjs`: the real game, headless. `Q='go=1' SUIT_OUT=<dir> RAPIER=<folder with node_modules/@dimforge/rapier3d-compat> node tools/outfits/game.mjs 7961 '{"jax.char":"cyanbase"}'`; then POST JS to `localhost:7961/`, `/shot/x.png`, `/log`, `/quit`. It takes 2 to 4 minutes to load: wait until `#load` is gone. `JAX.ofPut(rec, look)`, `JAX.camHook = cam => ..`, `JAX.usSet(true)`, `JAX.ultraSuit.hold = 1.2`, `JAX.veh.spawn('hero')` then `.on('hero')`, a pointerdown on `#skbtn` = skates.

**Open**
- Not checked: a real phone, frame rate, bike + jet, the room at night.
- Weak: laces soft; the jumpsuit's zip and waist seam waver a little up close; a fleck of glove at the thumb under the armour; a limb can cross hanging cloth for a moment in a roll; the short denim can show at the front of the long tee in a deep stride; the coat's skirt stands a little off the open front.
- Pictures in the repo: always clothed, no low angles under the skirt.

## THE CUT, checked (Dec 23, Colin: "sculpted as though there's a giant belly")
- `cd tools && node outfits/fitcheck.mjs` (3 s): ease per zone from the front and the side, waist narrower than chest and hips, no belly line past the chest, no trouser leg bowing out. Fails with exit 1. Limits: `LIM`, `LEG`. Run it after every `make.mjs`.
- `OLD=<another checkout> node tools/outfits/sheet.mjs out.png`: every garment front + side with her outline over it, old beside new.
- `node tools/outfits/poke.mjs [another checkout]`: skin or an under layer through the cloth over nine moments of moves, in triangles. It also counts what turns at a hem, so compare two checkouts; it is not zero.
- **Layers in order:** a jacket is drawn as if 1.5 cm nearer, a top .5 cm (`aSway` below 0, uniform `ofLay`), so two flat triangles that cross at a hem never show. Off while the armour is on, or a jacket looks through a plate.
- Skirts are evened out over 7 cm of height (`roll`) and widen only below the hip (`flare`), or there is a corner at her hip. Pockets on an open jacket start past the opening's angle at the WAIST (46 deg), not at the chest, or they stick out over the edge.
- The clothes of the OLD feet (`cyanbase_old*`) still have the old barrel cut.

## THE SHORTS AND THE ARMOUR (Dec 24)
CUT-OFF SHORTS and BIKE SHORTS end at 36% of the thigh (`yy(.36)`, a little higher outside): 13 to 16 cm below the hip joint, seat covered in every move looked at. Over them the fitted suit leaves a band of bare thigh: docs/ULTRA_SUIT.md THE BAND, checked by `node tools/outfits/thighgap.mjs`. After clothes change shape also run `node tools/armour/cloth.mjs cyanbase slots`, and with `runner`, `bruiser`, `street` in its place.

## What failed
- **Tops with a radius of their own** (`prof`: jackets 17.4 to 22.6 cm all round, tees 15.5 to 20.5, from the chest to the hem) and a drape that never came back in: her waist is 7.5 cm to the side, so 10 to 14 cm of air = the belly. There is no cloth simulation; the shape was asked for.
- `hangR` read the under side of a sleeve as the coat's waist: the belt stood 6 cm off. It leaves points near the arm out now.
- A high-top as one flat-sided block round her raised heel: a boot without an ankle. Now the upper hugs the heel, the collar is low, and a midsole in the third colour climbs under it (`sole(k, side, rise)`, `rings(low)` in `garments.mjs`).
- Radii in the tools: `X.DT.torso.D` is in cm, `tor.R` in world units. Mixing them put a coat 19 units away.
- The same leg thickness for every skirt: it blew up everything narrower than the dress. Hence each point's own distance.
- Two layers pulled to the same `tight` place under the armour: flecks. Skin-tight one-pieces lie 3 mm out, a top's hem 4.5 mm over trousers (`ofMerge`). A jacket rests 4 mm further out, a glove 8 mm further in, anything that hangs 4.5 cm further in (else its fold draws a line over the hip plates).
- Picking triangles by their middles for a hem: zigzag edges. Hence real cuts.
- Shoes out of her foot skin: lumpy toes. Uppers are swept rings now.
- Image generation for the stickers: no credits on the account, so they are drawn by hand (SVG).
- Trousers draped down from the thigh round the leg bone: they followed the calf and pinched at the ankle.
- Shoe soles along her raised foot: a wedge, read as a high heel.
- Hiding a high heel inside every shoe (platforms, tall collars): always a moon boot. The body had to change, not the shoes.
- Feet: bending the toes back fully curls them down like claws once the move is evened out; they stay 7 deg up. Pulling only the skin at the front of the ankle in leaves a notch; it has to come in over 18 cm.
- Trims by the distance to the cut's plane: they jumped at the armpit.
- The skirt lifted by the thighs only: in a slide the seat came through it.
- `glowPatch` on the clothes: hot pink glowed. Left out on purpose.

## The wardrobe's panel (Dec 24, `src/12zzs_dressup.js`)
Colin: the menu took up half the screen and her head was hidden. Now: **30 % of the height upright, 36 % of the width sideways**, never more, whatever is open. Every button is at least 40 px.

| row | what |
|---|---|
| tabs | TOP, BOTTOM, SHOES, EXTRAS, ARMOUR, LOOKS (`DRSGRP`: which slots are behind each). The lit tab again = the next kind behind it (hat, face, gloves ...) |
| strip | a picture of every piece, each slot starts with its empty one (NO HAT). A finger drags it |
| piece | the name of what she wears + COLOUR / PAINT / PRINTS. One of them open takes the strip's place, so the panel never grows. ARMOUR: whose place. LOOKS: back / next |
| foot | ROOMS (a card with all rooms and PLAY), RANDOM, UNDO (30 steps, clothes and armour), DONE (saved, back where she came from) |

- Beside her: the move (IDLE, RUN, MELEE, SLIDE) and WHOLE / CLOSE-UP. The camera goes to the part that is being changed (third field of `DRSROW`: middle, height, from above; `DRSARM` for armour). WHOLE, or a tap next to the panel = head to feet.
- Top left, every room: BACK and a line that says where you are (`czBar` in `12zzzc_customize.js`). BACK, B and Escape close the open layer first, then leave.
- **A new piece needs its picture**: `images/ui/wardrobe_items.webp`, order = `DRSPIC`. Make it again: post `tools/outfits/itemthumbs.step.js` to a menushot server on `?sb=garage&go=1`, then `python3 tools/outfits/itemthumbs.py`.
- Clothes have fixed colour sets, so there is no colour slider here.
