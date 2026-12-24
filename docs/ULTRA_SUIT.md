# CYAN'S ULTRA SUIT

Armour that transforms from her bare body: rigid plates slide out of a round unit on her back, run over her limbs in a wave, lock with a flash on their seams, and fold back in.
**Since Dec 23 the plates are FITTED: cut from her own body's surface by a tool, see "The fitted plates" just below.** What the sections after that say about how a plate is modelled (`pan`, `loop`, `slab`, the atlas) is the OLD suit; the timeline, the posing, the unit, the tubes, the pose and the tools serve both.
Pictures: `images/feedback/ultra_suit_11_beside_sheet.jpg` (sheet B, then ours in the default clothes, the jumpsuit, tee + jeans; front and back), `ultra_suit_11_move.jpg` (run, slide, kicks, LOW), `ultra_suit_11_game.jpg` (four hours, looks, run, aim); older: `ultra_suit_10_*.jpg`, `ultra_suit_8_shorts_low.jpg` (LOW), `ultra_suit_8_strip.jpg` (transform), `ultra_suit_8_light.jpg` (four hours, aim, run); older: `ultra_suit_4_strip.jpg` (the transform), `ultra_suit_5_clothes.jpg` (over tee + jeans, tee + shorts). Colin's sheets: `images/reference/characters/cyan_ultra_suit/` (`b_*` = B, the base; the others = A: its shoulder caps, hip shields, lamps; `back_unit.webp` = the unit).

**Find it:** hero CYAN, skin BASE. The shield button in the bottom row (gamepad: quick bar, ARMOUR), or debug menu HERO: ULTRA SUIT / ULTRA SUIT LAMPS (sheet A's round pink lamps) / ULTRA SUIT TUBES 1 or 2 PER SIDE. The last two rebuild the suit and are kept (`jax.usextras`, `jax.ustubes`).

## The fitted plates
Colin, Dec 23: "We need to be building it from extracted body mesh parts instead of block modelling and cutting it after, because it looks really chunky."
**Change a plate:** edit its row in `tools/armour/design.mjs`, run `node tools/armour/make.mjs` (10 s), look at `node tools/outfits/view.mjs` pictures (clothed). Nothing in `src/` changes.

| file | what |
|---|---|
| `tools/armour/design.mjs` | THE TABLE: `LEG`, `ARM`, `BODY`, `BOOT`, `SOLES`, `TUBES`, `DISCS`, `RODS`, `GONE` |
| `tools/armour/field.mjs` | her body mesh as surfaces to draw on: one per limb (deg, t); `form` / `seatform` = chest and hips smoothed to the overall form, no detail of the body |
| `tools/armour/plate.mjs` | outline on that surface -> solid: grid, thickness, dome, ridges, rolled rim, facets joined into bigger flat planes (`tol`, cm) |
| `tools/armour/parts.mjs`, `paint.mjs` | gloves, soles, toe cap + heel cup (`art` = their drawing in (u, v)); the painted sheet, the ink alone, the zones' outlines |
| `tools/armour/overlay.py` | our outline on the sheet's, front + side, same height, and the widths of the leg. Give it views from far off (`"d": 52, "fov": 2.02`): from 5 m the feet look 5 % bigger than they are |
| `tools/armour/gap.mjs` | how far each plate's top stands off her skin: even / most / least, cm, and where |
| `src/12zzs_ultraunder.js` | the corset, the clothes she gets under the suit, what is not drawn under the plates: "What shows, what is closed" |
| `tools/armour/cloth.mjs` | measures what lies under the plates, for every garment and her skin -> `models/outfits/armour_cyanbase_cloth.json` + `.bin`. Runs at the end of `armour/make.mjs` and of `outfits/make.mjs` |
| `tools/armour/pokes.mjs` | counts cloth / skin / corset looking through each other, every garment, every clip |
| `tools/armour/make.mjs` | writes `models/outfits/armour_cyanbase.json` + `.bin`, `textures/characters/armour_cyanbase.webp` (2048) + `_lo.webp` (1024). `tools/texfit.json` keeps the 2048 |
| `src/12zzs_ultrafit.js` | loads them in the background and swaps them into the suit's own list by name; round shading for the unit and tubes |

**A row:** `name` = the plate's id (its flight, times and seam group stay those of the old plate), `on` = the surface, `pts` = the outline `[deg, t, corner radius cm or S for a smooth point]`, `pad` = room under it, `th` / `rise` / `dome` / `bev` = its thickness, `ridges` = crisp lines, `add` = a raised panel cut from the same surface, `col` / `zones` / `seams` / `lights` / `bolts` = paint, `hinge` = where a wing turns, `like` + `at` = a new plate that flies like another one.
**Chest and hips** lie on `form` / `seatform` and stay plain, solid and fully covering.
**`chest`** (field.mjs, hull 2) is the breastplate's surface: her own chest and ribs, smoothed (blur 1.9), pulled round slice by slice from side to side, but following her down the front. `torso` follows her closely (belt, spine, sternum, ribs), `form` is hulled every way.
**LOW** is its own coarser mesh of the same rows, never a cut-down of the big one.
**Switch:** perf panel HERO: SUIT (FITTED / HALF = limbs only / OLD), `jax.usfit`. Default FITTED. Take HALF and OLD out once Colin has judged it. While the file loads (`ufWait()`) the suit is not built.
**Close to her (Dec 23, second pass):** a plate that stands off makes her look wide. Shells .45 to .95 cm off the skin, plates .5 to 1.2, th .35 to .5. Big pink faces are broken by a dark panel let in (`zones: [{ p, col: 'dark', step: 1 }]`), a seam and cut corners. **The boot is a first fit:** her body gets flat feet (clothes worker, Dec 23); when that is on main, run `field.mjs`/`make.mjs` again and fit the boot + ankle cuff to the flat foot. Today it is built round her foot (24 cm), 33 cm long, stacked: cuff, two bands, low toe cap with a flat top, tread. Whatever has no row in the table stays the OLD plate: the bell on her calf was one (`calf guard front`).
**Ids:** new `knee joint`, `gem`, `sternum gem`, `buckle`, `knee link`, `boot band`; gone in FITTED: the names in `GONE`.
**A rod between two parts** (`usRod`) grows when it is pulled further than it reaches, so its halves never part. `RODS` moves its ends onto the slimmer leg.
**Her soles** are measured on her own body (`D.sole`). It used to be the lowest point of anything on her skeleton: with clothes and gear on, the boots' old parts were built 28 cm down and the heel light hung out under the boot like a spike.
**Shoes** draw in to the middle of her foot while the boots shut (`ofMerge`, slot `feet`), or their soles look out at the arch.

Checks (Dec 23, second pass), 60 clips x 6 moments, OLD -> FITTED: upper arm in breast 27 clips, worst -8.8 -> 16, -5.4; forearm in breast 7 -> 2 (-1.8); forearm in hip skirt 2 -> 2 (-1.3), in its plate 1 (-.7); arm in gorget -5.3 -> -1.5. Skin outside a plate in big kicks and slashes: tail cover 8 clips, 4.1 cm -> 13, 5.3; hip cover 2, 4.7 -> 18, 5.5 (melee_05; the rest under 1.6); side shield 3, .9; breast 0 -> 8, 1.0. Her own covers are under it.
Fourth pass (LOW): arm band in breast 14 clips, worst -4.8; forearm in breast 1, -.6; skin outside a plate: breast 34 clips, worst 2.0 (float_belly; third pass 14, under 1.0: the cloth is over it), chest strap 17, under 1.0. `pokes.mjs`, every garment x 60 clips x 2 sides, 1 moment (a full run with 2 moments before the last small fixes): a few pixels of a 500 x 700 picture look through on average; most of them are right (rips, cut hems, the open elbow). It cannot see cloth coming through other cloth (one colour): look at the layered looks (jacket + tee + trousers, dress, wrap, hazard suit) by eye. Real ones left: thin slits of her own hip cover at the seat in the deepest kicks, slivers at the belt, skin at the tank's edge with both arms over her head.
Third pass (LOW): upper arm in breast 13 clips, worst -4.8; forearm in breast 2, -.9; forearm in the hip plates 0; skin outside a plate: breast 14 clips, all under 1.0, chest strap 16, all under 1.0. Hip and tail covers no longer exist.

## What shows, what is closed (fourth pass, Dec 23)
Colin on the third pass: "It is a big improvement as far as shape. But it filled in her shoulders, her arms and her thighs; all that is supposed to be exposed to show the clothing underneath, and the butt as well."
**The chest in the saved sheets (`images/reference/characters/cyan_ultra_suit/*.webp`) is a PLACEHOLDER DRAWING, not Colin's design: do not copy its flat blocks.** His: a smooth, rounded, fitted breastplate in two halves, a narrow dark seam between them, a few thin panel lines and small rivets, a dark collar piece coming down between them, small teal bits on the upper edge, a teal diamond at the breastbone below. Always plain solid armour, no anatomical detail.
- **OPEN, no plate and no dark layer:** shoulders, upper arms (only the one `arm band`), the inner arm, the front and inside of the upper thighs up to the hip, the whole seat. Whatever she wears shows, or her skin.
- **CLOSED, solid, one clean outline:** the corset (breastplate to belt), one `thigh base` each (a closed sleeve; since Dec 24 its top is about half way down the thigh, nearly level, see THE BAND below), a dark band round each knee, the shins.
- **Gone** (`GONE`): `shoulder`, `shoulder tier`, `shoulder strap`, `hip skirt`, `side shield`, the disc `sternum gem`. **New:** `breast seam`, `spine front`, `rib plate low`. Places: `shoulder` now sits on the arm band, `hip` on the hip shield.
- **The corset is CLOTH** (`T.corset` in `tools/outfits/garments.mjs`, with the knee bands), so it bends with her where a plate would not. It is not in the wardrobe, the prizes or RANDOM (`ofPack` in 12zzs_ultraunder takes it out of the list). Its colour is the look's DARK zone. Colin's earlier rule was "no undersuit, no belly plate"; the sheet has this corset and he asked for it, but it can be turned off: perf panel, HERO, SUIT CORSET (`jax.uscorset`).
- **What she wears under it (Colin, Dec 23, "it puts the jean shorts on her which is weird"):** exactly what she wears. The suit NEVER adds or swaps clothes; with nothing on, her own covers show. One exception: the skater dress, whose skirt folds away, gets the shorts. No leggings any more; they are only a garment.
- **How** (`UU`): the added pieces lie ready in the outfit's one mesh and one picture, on a free quarter of the sheet (`UUC`: `item@uA` ..). While `US.sec` runs .2 to 1.05 a line runs down her body: over it the new pieces, under it what she wore. From `UU.lock` (2.5) every triangle that lies well under a plate is left out, cloth and skin, and comes back when the suit opens. One index is rewritten; nothing is rebuilt or freed. Her own chest and hip covers are never left out.
- **No bigger offsets, a measured limit:** `cloth.mjs` gives each point of a garment the room it has below the plate beside it (`uuRoom`). Trousers and hems lie 3.5 mm further out over her hip cover, the corset 4 mm (`UU.up`). A jacket's hem lies 12 mm out over trousers. What hangs (skirt, knot, tied sleeves) is left out whole; a dress is tucked into the added shorts.
- **RUN ORDER:** after `armour/make.mjs` or `outfits/make.mjs` the list is made again by itself. After changing only one plate row by hand: `node tools/armour/cloth.mjs`. If a garment's point count does not match the list (the OLD feet's shoes), it is drawn whole.
- **The breakaway target** wears tank, shorts and corset, whole (no triangle left out: its plates fall off).

## THE BAND of bare thigh (Dec 24, Colin: "a little bit of a gap where you can see a bit of her thigh under the ends of the shorts and above the armor")
The shorts (`shorts`, `bikers`) end 5 to 7 cm higher and set one's thigh pieces start lower: sleeve top at t .52 - .035 cos (was .335 - .205 cos), shield from .49, strap at .64, hip shield shortened so that it lies on the shorts. The bare band standing is 5.2 to 7.8 cm all round. Runner, bruiser and street stop at the knee: 10 to 22 cm. **After any change of a short or a thigh plate: `node tools/outfits/thighgap.mjs`** (2 s, exit 1 if the band is under 4.5 or over 9; `V=1` = plate by plate).

## Nothing on her seat (third pass, Dec 23)
(What this section says about leggings, `hip skirt` and `side shield` is history: see the section above.)
Colin on 2846: the rear plate + front flap "looks like a DIAPER ... there's no butt plate. Whatever outfit she has under it should just exist there"; the chest "almost like a chest diaper instead of actually being extracted from her chest geometry"; the groin piece a "weird LEAF-looking thing".
- **Gone** (in `GONE`): `hip cover`, `hip plate`, `hip skirt plate`, `tail cover`, `rear plate`, `rear plate low`, `buckle`. The sticker place `seat` is gone too. **New:** `clasp`, a small dark plate with a light on the belt's front. Never put a plate on her seat or a tip hanging from the belt.
- **Hips:** a slim belt (`belt`, `belt back`, lower in front) and one plate on each SIDE only: `hip skirt` (dark, 66 to 119 deg) under `side shield` (pink); both gone since the fourth pass.
- **Chest:** `breast` = one thin shell on `chest`, room .85 cm (more over the centre line, or a tee shows through), .3 thick, one seam between the upper and lower panel.
- **How close:** `gap.mjs`: breast 1.4 cm even, 2.7 most (the bridge over her centre line); everything else at most 2.6; only the ankle cuffs stand off (2.9 / 3.4), they wait for the boots.
- **Her clothes show there, so she always wears some** (`12zzs_ultraunder.js`). Her default outfit (its shorts) and a look with nothing below get plain dark LEGGINGS (`leggings` in `tools/outfits/garments.mjs`, also in the wardrobe) with the suit; the player's own trousers, skirt or jumpsuit stay. They lie ready in the outfit's one mesh and one picture (item `leg_suit`, its own quarter of the sheet; with a hat on, the empty trousers' quarter: `leg_suitb`). While `US.sec` runs .2 to 1.05 a line runs down her legs: leggings above it, shorts below it (`uuAt` rewrites one index). A top is tucked in. Nothing is rebuilt or freed.
- **Under the squeeze** (`ofMerge`): skin-tight one-pieces lie 3 mm out, a tee's hem 4.5 mm over trousers. The hip plates used to hide both.
- **The breakaway target** wears the default outfit with the leggings, pulled in tight.

## Round trip to Cinema 4D (Colin edits the shapes himself)

**For him: `exports/cyan_suit/README.txt`** (what to open, what he may change, what keeps its name, where it goes back). `exports/` is in the repo, never in the game (`tools/cfdeploy.mjs` SKIP).

- **Out:** `node tools/suit_export.mjs` (10 s). `cyan_suit.obj/.mtl/.jpg`: 136 objects, 20,815 triangles, metres, Y up, bind pose, `name_L` / `name_R`, five materials (MAIN SECOND DARK METAL LIGHT, from `_paint.json`), the full version (not LOW). `cyan_reference.obj`: all `REF_*`, she always wears tank, shorts and corset (public repo: never the body alone). It stops if the viewer and the file disagree by 3 mm. OBJ only: there is no Blender here for an FBX. **Run it again after every `tools/armour/make.mjs`**, or he edits an old suit.
- **Back:** `node tools/suit_import.mjs his.obj [mirror=L|R|off] [dry]`. Writes `models/outfits/armour_cyanbase_colin.json/.bin` + its own `_colin_cloth` list. Same format as the code's file plus `hiR/loR/shR` (her right side has its own shape), `one: 1 / -1` (on one side only), `colin: 1`.
  - Size (m, cm, mm ..), Z turned over and Z up are found by trying them against the plates' known places. Quads and n-gons are read.
  - Same points (by order in the file, by order of the faces, or by place): only the movement is taken. Normals turn with their faces, so hard edges stay; the LOW shape gets the same movement; paint and seam data stay.
  - Other points: hard edges from a 38 degree limit, seam data from the nearest old point, LOW = his shape as it is (it warns when LOW gets heavy).
  - One side changed = mirrored. Both changed = each its own. Bone, flight, hinge, breakaway: from the plate of that name; a new plate takes the nearest one's (`like`).
- **In the game:** HERO, SUIT SHAPE: COLIN / CODE (`jax.usshape`, `JAX.ufShape('COLIN')`, no reload). Without his file COLIN falls back to CODE and the button says so. To ship his: the word `'CODE'` at `UF.shape` in `12zzs_ultrafit.js`. The old-feet body (`_old`) always uses CODE.
- **When the code's suit changes after he took his file:** import his OBJ again, that is all. `suit_export.mjs` keeps every version it writes in `tools/armour/bases/<build>.json/.bin/.paint`; the importer finds the one his file was made from (it says which) and takes only what HE changed against it. His plates are laid onto the picture as it is now (a new `make.mjs` packs the sheet anew). **Foot and ankle plates that the code rebuilt since (`FEET`) stay the new ones**, whatever he did to the old ones; it names what it did not take, `boots=his` takes it. Tested: the 2877 export untouched = "nothing changed"; edited = his edits on the new boots.
- **After every `make.mjs` with his file in use:** import again, or his plates keep the old places on the picture.
- **Try it without Cinema 4D:** `node tools/armour/roundtrip.mjs out.obj` writes an edited suit as another program would (cm, Z over, points renumbered); then import it. Picture of such a test: `images/feedback/suit_roundtrip.jpg`. `SHAPE=COLIN node tools/outfits/view.mjs ..` or `ultrasuit_view.mjs out.png colin` shows it. Delete the `_colin` files afterwards.

## The boots (sheet B, on her flat feet, Dec 23)
- **Where:** `BOOT` rows + `SOLES` in `tools/armour/design.mjs`, the boot's round shape (table `S`) in `field.mjs boot()`, the cuff on the shin (`boot shaft`, `ankle spike`, `ankle cuff`, `.. front`, `.. back`). Heights in cm over the sole's underside, her bare foot is at 4.5.
- **Cuff** at t .74 to .97 of the shin, the thinnest of her ankle: a ring of three (front + two halves), a V over and a point under the side, the lamp in the outer one (`DISCS` ankle light), the spike above it. It must stay above the instep: under t .96 her skin swings out to the front and takes every plate with it.
- **Foot:** dark boot (runs UNDER the toe cap to zt + 7, or her toes / a hole show when the ball bends), strap with the lit buckle, toe cap (zt - .2 to zt + 14.4, on the toe bone), heel cup + notch + low side wall in one piece (`boot heel`, `hgt`), heel light, two treads.
- **Gone:** `boot band` (not on the sheet), `heel piston barrel / rod` (`GONE`: it hid the heel light and is not on the sheet).
- LOW: `ltol` is multiplied by about 5.8, so .05 is fine and .3 is coarse. Too coarse = the heel light sinks in.
- **Look at them:** `node tools/ultrasuit_view.mjs out.png w=700 h=560 0,-.06,.24 90,-.06,.24 180,-.06,.24`. The viewer no longer bends her feet by 18 degrees (that was the old high heel), so pictures from before this show a dropped heel that was never in the game. Clips dumped before build 2857 are for the old feet: dump them again.

## Paint jobs
Colin, Dec 23: "One spot colour or two; like a jumpsuit that's pink underneath and lime green armour on top... and having plates or places for decals."
**A look** (the paint shop's format, `src/12zzr_paints.js`, cleaned by `pntClean`): `{ zones: { main, second, dark, metal, line: { c: '#rrggbb', p: print, s: size, t: 1, c2 } }, st: [{ id: 'skulls.3', at: 'shoulder L', k: size, r: quarter turns }] }`. Only ids, colours and places. `null` = as made. Kept in `jax.armour.<hero>`.
- **`usSkin(look, keep = true)`** (`JAX.usSkin`) puts it on. Three to try: `UFLOOKS`, perf panel HERO: ARMOUR PAINT.
- **Zones:** `main` = big plates, tubes; `second` = second layer (`pinkD`); `dark` = shells, straps, gloves, soles; `metal` = tints the steel and bone; `line` = lights, they glow in their colour. A zone that is left out keeps today's colour. `'main R'` = her right side only.
- **Places** (`PLACES` in `design.mjs`): shoulder, chest, forearm, hip, thigh, shin, knee, toe (each with ` L`, ` R` or neither = both) and back. A sticker is cut at its plate's edge and reads the right way on both sides. Tubes, gloves and rims take a zone's plain colour or print, no stickers.
- **How:** `make.mjs` writes `models/outfits/armour_<hero>_paint.json` (each zone's outline, the old atlas' cells, the places) and `textures/characters/armour_<hero>_ink.webp` (+ `_lo`): lines, wear, shade and bolts, clear where paint shows. `usSkin` draws outlines, zones, stickers, ink, lights on ONE canvas. Same mesh, same material, same draw. These files are only fetched for a look of your own.
- **Left and right** share one sheet (LOW 1024). A sticker or an ` R` zone gives her right side its own half (LOW 2048 x 1024) by moving the uvs (`ufSplit`).
- **Glow:** as made, bright cyan glows (`glowPatch`). Under a paint job only alpha 1 glows (= the lights), or a cyan print would light up.
- The breakaway target always wears the plain colours (`ufPlain`).

## Colin's rules
- The body is his model exactly as uploaded. No clothing is ever added to her; her own chest and hip covers always stay on. Chest and hip plates are plain solid armour.
- **No undersuit** (build 2805): "She needs just her undergarments because we're gonna put clothes over her. She can't have that black suit." Never put a dark layer over her body, in the transform either. Dark is fine only as part of a piece: a strap, a glove, a boot shaft.
- Rigid pieces on her bones, one mesh, one material. Nothing pokes through in run, flip, slide, aim, melee or driving.
- He will swap in his own clothed body: fit by bones and measured sizes, nothing tied to this mesh.
- **Damage (later, no job yet):** the armour comes off in bits. Every plate stays its own piece with its own matrix (`S.M[i]`, written in `usPose`), so shifting, tilting or throwing one off is one more matrix there. Never merge two plates.
- **Tiers (later, no job yet):** thicker tiers on top as power-ups, each hero with their own. A plate row gets a `tier`; a tier 2 plate sits on the same limb with more `pad`.

## Files
| file | what |
|---|---|
| `src/12zzs_ultrasuit.js` | all of it (last entry in PARTS) |
| `tools/ultrasuit_atlas.py` | draws `textures/characters/ultrasuit_cyan.webp` |
| `src/12zzt_suitup.js` | the suit-up pose |
| `src/10_update.js` | calls `usTick(dt)` before the hand IK; `usLift()` raises her by the boots' soles |
| `src/12zzl_quickbar.js`, `src/05z_blades.js` | the ARMOUR entry; the skates' seat under the soles |
| `tools/cyanbase/rig.mjs` | makes `models/characters/cyan_base_game.glb` from Colin's `models/cyan_bare.glb` (row `cyanbase` in `src/07_player.js`) |
| `docs/ultra_suit_tools/` | the viewer, the game driver, the overlap test (below) |

## How a plate is made
1. **`usMeasure`** reads her bones in the bind pose and, for each limb, how far her skin reaches from the limb's middle line: 10 steps along x 24 ways round. `usR(limb, t, deg)` gives that radius.
2. **A limb** (`USLIMB`) = [bone it rides on, from, to, which way is 0 deg, bones whose skin counts]. Extra names on the same measure but another bone: `mid` = torso on Spine1, `low` = Spine, `hip` = Hips, `seatL` = the seat on her thigh, `toe` = the foot on the toe bone. Fingers: `Index1` .. `Thumb3`.
3. **A place** = limb, `t` (0..1 along it, may go past the ends), degrees round it (0 front, 90 her outer side, 180 back), `pad` (cm off the skin).
4. **`pan(limb, corners, o)`** makes a plate from its corners: `[[deg, [t of each row, top to bottom], pad or [pad of each row]], ..]`. So an outline has real points and notches, and a plate can flare. Flat facets between the corners and a chamfer in cm all round. `o`: `cell`, `th`, `bev`, `rnd` (0..1 how round its section is), `box` = its own radius, `sm` = smooth, `s` = small (LOW leaves its chamfer out).
5. **`loop`** = a strap all the way round a limb, with an edge. **`ring`** = a closed tube without thickness (glove, fingers). **`slab`** = a small block on a limb. **`clasp`** = an outer plate that travels + two wings that swing shut. **`pop` / `lamp`** = a small part that slides out of its plate after that has locked.
6. **`piston`** = two parts, each on its own bone, that look at each other (`p.rod`, `usRod`): the rod slides as she bends. Behind each knee, behind each heel.
7. **A vent flap** = a pop with `vent: { ax, open, k }`: it turns by `US.vent[k]` (`usVent`).
8. **`add(name, group, [leaves, locks], limb, [t, deg], way, kit, {both})`** puts it in the list. `both: false` = one in the middle; else the left is modelled and the right is its mirror.
9. Boots: `usBoot`, `USKit.loft` through cross sections that keep clear of her foot's points. Unit: `usUnit`. Tubes: `usTubes`.

**The table's row** (for damage): as before, plus `rod` (no limb, no `stops`, placed by `usRod`) and `pop.vent`. Every part still has its own matrix `S.M[i]`.
**Kit:** a new solid that looks hollow is wound the wrong way.
**Another body:** same bone names + one row in `USFIT`, id = the hero's (`pad` m more room everywhere, `arm` = degrees each hanging arm is held out, `sole` = the soles' thickness when built, `lift` = how far they raise her, `heel` = how much flatter her foot stands in play than in the bind pose, deg).

## The look (build 2800, from sheet B)
Big: hip shield, calf guard, gauntlet, toe cap. Medium: knee, thigh shield, cuffs, shoulder cap. Small: lamps, clips, pistons, flaps. Pink stays clean (light rim, deep underside, one cut line); dark is straps, gloves, the boots' shafts and edges; bone-white only on the claws, the calf flaps and the piston rods. The game's grade pushes pink to red, so the atlas pink is painted more magenta than it should look.
Idle life: the core breathes, the calf vents open every 5 s (and stay open while she is quick), the tubes swing.

## What each piece covers (for the clothes under it)
Everything else is her body or her clothes. Clothes lie between the skin and the plates; a plate's inner face is `pad` cm off the skin (its row), most .4 to 2.
| region | pieces | inner face, cm off the skin |
|---|---|---|
| neck | collar, gorget | 1; 1.5 |
| chest, front | breast, strap (over the shoulder), sternum, rib plate | .5 to 1.2; 1.5; 1.4 to 2.6; 1.4 |
| chest, side + back | chest strap, rib strap, back strap, back pad | .4 to .8; .7; 2; 2 |
| belly, small of the back | the corset (cloth), `spine front`, sternum | |
| hips | belt, belt back, clasp; on the sides only the hip shield, on the thigh sleeve. Seat and front: nothing, her clothes | belt 1 |
| shoulder, upper arm | nothing but the arm band | .5 to 1.3 |
| forearm | gauntlet (its wings are the dark shell), fore light, cuff | .5 to 3.4; 1; 1.1 to 2.9 |
| hand | glove, hand, fingers | .2 to .6 |
| thigh | hip shield, thigh base (dark shell), thigh shield, thigh strap | shell .8 to 1; shield 1.7 to 2.4; strap .5 |
| knee, shin, calf | knee, calf shell (dark), calf guard, calf vent, greave top, greave | knee .9 to 3.5; shell .5; guard .6 to 2.2; 1 to 1.9 |
| ankle, foot | boot shaft, ankle spike, ankle cuff, boot, soles, toe | 1; .9; 1.9 to 3 |
| head | **nothing, ever** (Colin, Dec 23: the head stays free, players dress it themselves later). The suit adds nothing and never puts a hat on; bare head + her own headphones, the tubes end in a `plug` on each cup (`usPlug`, always worn). A hat the player chose may stay on. Pictures and tests: no hat | |
**Always worn** (`S.P[0 .. S.nUnit)`, drawn with the suit off too): the back unit, its vertebrae, core and claws, the tubes and their two plugs. Her ankles have no always-worn piece of ours.
Gone since build 2805: yoke, bib, neck, flank, belly, waist, back rib, loin, hip sleeve, seat sleeve, sleeve, fore sleeve, thigh sleeve, knee pit, shin sleeve, garter, waist plate, thigh hose. New: chest strap, rib strap, shoulder strap, thigh strap, boot shaft.
`belt`, `belt back`, `tail cover`, the rear plates and the side shield follow the pelvis alone, or their halves part in a run.

**Dark inside the pieces, about a third:** a big pink plate lies on a dark shell of its own that covers the same place, closer to her and larger all round (cell `shell`, `dark` or `lip`). The shell does the covering, the pink on it can be small and pointed.
**Two pinks:** `pink` on top, `pinkD` for second-layer plates; and the material makes every plane that looks down (standing pose) deeper, `vUSN` in `usMat`.
**While she swings** `usClear` also keeps her elbows and forearms out of her chest; not at other times, or her hands would leave the gun.

## How it is posed
Every part is one bone of a small skeleton of its own. The renderer asks that skeleton to update after all her pose layers, and `usPose` then reads her final bones and writes the parts, so a plate never lags. The mesh sits on the scene root, not under her model.
A limb plate follows one bone. A body plate follows the mean of the bones that move the skin under it (`S.mix`), still as one stiff piece. `usArms` holds her hanging arms out 11 degrees, then `usClear` turns an arm out when its forearm goes into her waist (sword swings), by how deep it is. Both are off for two-handed guns and vehicles.
The boots are built level, for her standing foot, then turned back into the bind pose by `heel`. `usLift()` is added to her root AND to the floor the idle foot plant uses (07b `plantTick`), or the plant puts her bare skin on the floor and the soles under it.
The mesh is on her sharp layer (`hiRoots`, 10) and writes her x-ray stencil. Without that it draws at the world's lower resolution, and the x-ray ghost of her far leg flashes over it for one frame every half second.

## The suit-up pose (`src/12zzt_suitup.js`, build 2810)
Colin: like Wolverine shooting out his claws. Both fists rise (.5 s), a beat, then both arms snap down and out at .74 s; held low, blended out by 1.42 s. Off = a shrug that throws the plates open. Switch: perf HERO: SUIT-UP POSE (`jax.suitpose`); off = the suit's own clock.
- **The suit follows the arms.** `uspSec` is the suit's clock while the pose runs: a table in `USP.put` / `USP.off` from seconds to `US.sec`. The forearms wait open while her fists are up and shut on the snap; the legs run on after it.
- **The clip** is one name, `USP.key` (file `models/characters/dance_suitup.json`, Mixamo Mutant Flexing Muscles). For another take, change the key and the moments in `clip`.
- **Hips and feet (Dec 23, docs/OUTFITS.md HER HIPS AND HER STANCE):** the hips turn as far as his (`USPF.hips` 1); she steps into his wide stance and the soles stay there (`footLock` in `uspPose`).
- **`uspFix`** makes the mutant hers, once at load: straighter back, arms aimed at `USPF.top` and `USPF.low`, fists wound from her own finger bones, feet flat. His timing, hips and legs stay. Untouched he is hunched, his fists reach only his shoulders and her toes point up.
- **The camera** (`uspCam`, called at the end of the camera's work in 10): standing still only, it eases to half the distance and a third of the height (`near`, `low`) and back. Off while running, over the shoulder, on the cube. Switch: perf HERO: SUIT-UP CAMERA (`jax.suitcam`).
- **Pressed while busy** (a roll, the last shot, a wall touched while running: `USP.why` says which): the move starts as soon as she is free, at the moment the suit has reached, up to `US.sec` .8. Later than that the suit closes without it.
- **The layer:** `uspPose` runs after the aim layers and before the guns are placed. Arms, chest and head always; hips and legs only while she stands still, then the foot plant once more.
- **The gun** goes to the hip mount (or away, a long gun) as for a grenade throw, and comes back with the usual draw. Shooting, melee, throwing, slide, roll, flip, wall, knockdown or a vehicle cuts the pose; the suit still finishes, at double speed.
- Pictures: `images/feedback/suitup_pose_standing.jpg`, `_running.jpg`. **New pictures always with clothes on** (`JAX.ofPut(rec, look)`): the repo is public. For a new one: `JAX.suitPose.hold = .74`, then `JAX.usSet(true)`; `null` lets go.

## The transform (`src/12zzs_ultragrow.js`, Dec 23)
Colin: "transform armor", then one more level: machinery that grows over her from the back unit. Nothing flies any more.
`US.sec` runs 0..2.6 and back; everything is a function of it. The pose takes 2.16 s on, 1.4 s off.
- **The wave:** three lanes start at the unit: trunk (back round to the front, the middle closes like a zip), arms (shut on the snap, `US.sec` .9), legs (to the toe caps, 2.42). `USG.path` = cm along a lane -> the moment a plate there locks. The seams flash with the wave (15 steps).
- **A plate** slides out from under the one before it, stands open like a scale, slams shut. It is worked out from the plate's own shape (`p.gr`), so a new set needs no row for it. `USG.dur`, `USG.open` = how long, how far open.
- **Closed sleeves** (arms, legs) are cut in two shells while they close: the outer one shuts, "`<name>` clamp" runs round from the back (`usgSplit`; `US.whole` = not cut, for the Cinema 4D export).
- **Six little arms** (`usgArmParts`: chest, arms, legs) press the big plates home and walk on over what is already shut, then fold into the unit. They are the last parts of the mesh, not drawn once the suit is on (`S.iPlates`).
- **Off:** plates loosen first, then the same way back, feet first, into the unit. **Cloth** pulls tight under a plate just before it lands (`OFZ`, `uuLine`); the soles lift her with `usRise()`.
- Pictures: `images/feedback/bigpush/armour/transform.webp`. The clips `SUITUP`, `USP.put`, `USP.off` = the clock.
`US.hot` (0..1: transform, dash, boost, fast skating, riding) drives the core's turn and light.

## The sets (Dec 23): runner, bruiser, street, and every mix

A suit is put together by SLOT: `torso`, `arms`, `legs`, `feet`. Each slot takes its plates from one set; four ones = the fitted suit as it always was (nothing of the sets is loaded then).

| set | idea | picture |
|---|---|---|
| `one` | the fitted suit | |
| `runner` | shins, forearms, spine, fins that point back | `images/reference/bigpush/armour/runner.webp` |
| `bruiser` | big shoulders, big fists | `bruiser.webp` |
| `street` | road signs, hubcaps, a tyre, belts; left and right differ | `street.webp` |

**THE HOOK** (the wardrobe, prizes, a level): all on `JAX` too.
- `armourSets()` -> `{ slots: [..], sets: [{ id, name }] }`
- `armourNow()` -> `{ torso, arms, legs, feet }`
- `await armourPut('runner')` or `await armourPut({ arms: 'bruiser' })` (what is left out stays). She takes the old suit off and the new one on; `{ quick: true }` = at once, `{ keep: false }` = not saved. Saved in `jax.armourset`. Address: `?armour=runner`. Perf panel, HERO: ARMOUR SET.

**In the wardrobe and the paint shop** (`src/12zzs_ultraward.js`): the wardrobe's tab ARMOUR has FOR: ALL / CHEST / ARMS / LEGS / BOOTS and then the sets; a tap takes the old suit away and the new one grows over her. Hooks in others' files, one line each: `uwTab` in `12zzs_dressup.js`, `uwOf` + `uwPlaces` in `12zzw_paintshop.js` (on a mix, each set answers for its own plates: what a tap picks, which sticker places there are).

**A set is one table**, `tools/armour/sets/<set>.mjs` (rows as in `design.mjs`; extras are explained at the top of `runner.mjs`: `slot`, `grp` = leaves together with, `sides: [1]` = her left only, `mix` = shared between two bones, `mid`, `tint` = its own colour until she is painted, zones with `ink` = print that stays on a paint job, `ink` + `w` = a printed line w cm wide). Surfaces for things that do not hug her (`tools/armour/surf.mjs`): `shell` (a tube round a limb), `card` (a flat thing: a sign), `onLimb` (a card on a limb), `blade`.
1. `node tools/armour/make.mjs cyanbase <set>`: the plates, the picture, and what lies under them slot by slot (`cloth.mjs cyanbase <set>` alone after clothes changed; `cloth.mjs cyanbase slots` = the same for set one).
2. One word in `UFS.sets` (`src/12zzs_ultrasets.js`). The transform, the breaking, paint, stickers, the steps and the showroom row need nothing.

Several sets share ONE picture and ONE mesh: `ufsLay` packs each used slot's plates into a 2048 sheet. Same draws and programs as set one; triangles a side LOW: runner 3,000, street 3,200, bruiser 4,300 (set one 4,600).

Showroom (`?sb=showroom&piece=armour-runner`, `armour-bruiser`, `armour-street`, `armour-one`): SUIT UP, OFF, BREAK, STEP 1-3 on a copy of her (`src/12zzzz_armourshow.js`).

Known weak: the bruiser's shoulders come up beside her face when both arms go straight up (the slam), and its fists touch in a tight tuck. In a tuck the street knees stand off her shins a little.

## In steps (`src/12zzs_ultratier.js`, Dec 23)

Step 1 = spine + boots, 2 = arms + legs, 3 = the chest: the whole suit. `armourTier(0..3, { quick })`, `armourTier()` = where she is. Each step is a piece of the transform with its own clock (`S.clk`, five groups: spine, boots, arms, legs, chest; `null` = no steps, the suit runs on `US.sec` exactly as before). A step waits for the one below it (off: above it). What is hidden under the plates follows the steps (`utLists`, the slots' lists).

The suit button stays all or nothing. **GROWS WITH POWER-UPS** (perf panel, HERO; OFF by default, `?grow=1`): each timed power-up she uses = one step up, 8 s after the last one ran out she loses a step every 2.5 s. Only steps the power-ups gave are taken back.

Known: the plates of set one pull all her clothes snug from step 1 on. The street set has nothing on her spine but the unit, so its first step is the boots.

## The plates
Read them from `usParts`, or print the table from the running suit: `node docs/ultra_suit_tools/viewer.mjs docs/ultra_suit_tools/table.js`.
Always on her: the unit (housing, turning core, 6 vertebrae, 4 claws) and the tubes.

## The atlas
1024 px, cells listed in `USA` in 512ths (the script uses the same numbers). `pink`, `pink1` (a line across), `pink2` (a seam down), `knee`, `dark`, `under` (not used now), `strip` / `fore` (dark with a long light), `abs` (scales), `sole`, `hip` (the shield's lamp), `lens` (the core), `lampP` / `lampT`, `rib` (tubes); `bone`, `mech`, `hose`, `vent` = painted tiles of the super cannon; `cPink` .. `cSteel` = flat colours. The outer 5 % of a cell lies on the chamfer. What is bright teal glows by itself (`glowPatch`).

## Cost (headless)
| | triangles | draws |
|---|---|---|
| folded (unit + tubes) | 2,192 (LOW 1,749) | 1, +1 shadow |
| armour on (204 parts + the unit) | 13,399 (was 16,904) | 1, +1 shadow |
| armour on, LOW | 11,064 | 1, +1 shadow |
| **FITTED**, armour on (210 parts) | 27,756 | 1, +1 shadow |
| **FITTED**, armour on, LOW (155 plates) | 11,366 | 1, +1 shadow |
The default outfit's sheet has 3 rows instead of 2 now (tank and corset): about 2.7 MB more picture memory on LOW (worked out, not measured).

## Tools (`docs/ultra_suit_tools/`)
Pictures go to `SUIT_OUT` (default `/tmp/suit`). One browser at a time.
- **Beside the sheet, 3 s:** `node tools/ultrasuit_view.mjs out.png` (front, side, back in the bind pose; `lo` = LOW; other views `yaw,y0,y1,cx,pitch`), then `python3 tools/ultrasuit_beside.py out.jpg out.png [before.png]`.
- **Any clip, 3 s:** the same tool with `clips=/x.json name@0..1@yaw ..`. x.json = her clips dumped once from a running game: `const o={};for(const [n,c] of Object.entries(JAX.RECS.cyanbase.full))o[n]=c.constructor.toJSON(c);return JSON.stringify(o)` (17 MB, do not commit). The overlap test over all 60 clips runs there in 4 s: `V.clip` + `V.A.usPoke` in `eval=`.
- **The game loads her clips faster with drawing off:** `JAX.renderer.render = () => {}` for a few seconds.
- **The old viewer:** `node docs/ultra_suit_tools/viewer.mjs docs/ultra_suit_tools/views.js && python3 docs/ultra_suit_tools/sheet.py` gives `us/A.png` (all round), `T.png` (8 steps, front and back), `C.png` (close-ups). It runs the real part file on her real body, without the game's light. `table.js` in place of `views.js` prints the plate table.
- **Game, 2-5 min to load:** `npm i --prefix /tmp/suit/rap @dimforge/rapier3d-compat` once, then `node docs/ultra_suit_tools/game.mjs 7961 '{"jax.char":"cyanbase"}' &`. POST JavaScript to `localhost:7961`, or call `/shot/su/x.png`, `/log`, `/reload`, `/quit`. `bash docs/ultra_suit_tools/game_shots.sh` = the 8 steps, the poses and the overlap test; about 20 min, so run it in the background.
- `JAX.ultraSuit.hold = 1.25` holds one moment, `null` lets go.

## The overlap test, and why it over-counts
`overlap.js` plays all 60 clips, 6 moments each, and calls `usPoke`. `belt: 4 clips; x 2.1` = her skin is 2.1 cm outside that plate. `arm in breast ... -13.7` = a point of an arm plate is 13.7 cm inside the breast plate.
- Skin through a plate is reliable: worst 4 cm (hip cover, melee_05), the rest under 1.
- Arm in body counts the thick arm plates only (gauntlet, cuff, band), and still treats a body plate as solid to the spine. Now: forearm in waist 0 clips (was 7, to -11.9), in the hip skirt 3 (was 10, to -13.4), worst left -4.3 (flip). Upper arm in breast 27 clips, mostly 3 to 6 cm (katana_spin 11): in the pictures that is the band tucked in at the armpit.

## Her feet are flat now (Dec 23, docs/OUTFITS.md HER FEET)
The body changed under the suit: 9.7 cm lower (`headY` 1.42), ankle joint 8.3 cm and toe joint 1.2 cm over the ground, foot 27 cm long and flat. `FOOT.tilt` 18 -> 0, `USFIT` heel 18 -> 0 and lift .035 -> .045 (the whole sole counts now), the toe box in `boot()` lower and shorter. FEET: OLD in the perf panel keeps the old numbers and files (`armour_cyanbase_old*`).

## What failed
- A painted bodysuit and clothes on her: Colin threw them out.
- Torso plates on one bone: poke when she bends. Hence `S.mix`.
- One wide front hip cover: the thighs came through. Now a centre plate + one skirt on each thigh. Seat skin is moved by the thigh bones, hence the `seat` limb.
- Closed arm bands: thick metal between arm and chest. Sleeve and band are open on the inside now.
- A bright flash at the end hid the boots; only the seams light now (`.35`, teal, on the rim).
- The tubes keep 15 cm off the line of her neck (`usTubes`), or a head thrown far round drags them over her hair. Measured over 60 clips: never nearer than 2.4 cm to hair or neck (a tube is 1.95 cm thick from its middle).
- Camouflage blotches on the pink (second pass): it read as dirt. Clean plates, dark only in the gaps.

## Open
1. Skin that still shows: tops of the shoulders and collarbones (bare on sheet B too), the armpit at the back when an arm is up, the inner thigh in a slide.
3. A far version, more sound, timing after Colin's notes.
4. **Never checked:** a real phone, skates under these boots, seated in a car, the 60-clip test inside the game (it ran in the viewer).
