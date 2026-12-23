# THE PAINTED STYLE: what every surface in the game wears

Colin, Dec 23, on the arcade: *"fantastic starts, but do you see the atlases that are filling these? They're very, very generic... the example images look more painted and stylized. The atlases on everything need to have more character, in our game style."*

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

## EVERYTHING HAS ITS OWN LIGHT (Colin, on Stretch's limousine at night)
*"Neither him nor the limousine have self illumination... characters and cars and guns and power-ups and everything has a little bit of self illumination everywhere, so it looks illustrated and a little flat, kind of toon shaded."*
- Every new material goes through `glowPatch(m, { self: 1 })` (enemies, robots, props) or `{ self: 'veh' }` (vehicles, kits); heroes and what they hold get it by themselves (`hitPatch`, 04). No private versions, no raised `emissive` numbers.
- Since the DARK PAINT LIFT (01 `SDLIFT`, perf LOOK) dark paint gets MORE of it, so it still reads at night; black ink stays black.
- Every sheet you send shows the thing at NIGHT, away from lamps. If you cannot see its shape and its paint, it is not done. Picture: `images/feedback/bigpush/selflit/dark_paint_lift.webp`.
