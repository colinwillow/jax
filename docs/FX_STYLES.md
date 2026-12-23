# EFFECT STYLES -- every hero draws their own way

Colin: "Everybody kinda has their own sprite sheets, so when you get a skin or a character it comes with their own... dash and melee effects."
Code: `src/12zzz_fxstyle.js` (drawing), `src/03e_cosmetic.js` HEROFX (who wears what, in which two colours). Sheets: `images/fxsty/<style>.ktx2`, drawn by `tools/fxsty`.
The look never changes damage, reach or timing: this part only draws; the moves run as before underneath.

## 1. What she makes, before (the audit)
| Effect | Drawn by | Sheet | Size in the world | Cost | Slot |
|---|---|---|---|---|---|
| Dash roll, kick-off, flip | sheet cards (07b DG2) | dodge2_dash / kick / flip, 1024 each | ~3 m | 1 draw a card, 3 textures | `dash` |
| Dash, old look | sheet cards | dodge_streak, dodge_swirl, 1024 | ~3 m | 1 draw, 2 textures | `dash` |
| Slide | built in code (09 SLT: spikes, a trail strip, sparks) | none | 1-5 m long | 2-3 draws + sparks | `slide` |
| Melee swipe and hit | sheet cards (09b) | smash_swipe3 1024x384, smash_hit3 1024x1024 | 2.6 m, 2.2 m | 1 draw a card, 2 textures | `melee` |
| Slam, hard landing | code (puffs, sparks, debris) | none | 2-6 m | shared puff + spark pools | `land` (new) |
| Double jump | jet feet kick + the flip card | thruster_loop, 1024 | 1 m | in the jet pool | `jetfeet`, `dash` |
| Jetpack | sheet cards (05g JFB) | thruster_loop, 1024 | 1.35 m | 1-2 draws | `jetpack` |
| Jet feet | same pool | thruster_loop, 1024 | .75 m | 1-2 draws | `jetfeet` |
| Skates | sheet cards (05zs) | skate_jet, skate_sparks 1024, skate_streaks 1024x512 | 1-2 m | up to 3 draws, 3 textures | `jetfeet` |
| Car boost flame | flame meshes on the car (CARFL) + fire puffs | none | 1-2 m | 1 draw a nozzle | `boost` (new) |
| Drift smoke | code (puffs) | none | 1-2.6 m | shared puff pool | `drift` (new) |
| Grenade trail | code (puffs) | none | .3 m | shared puff pool | `blast` (new) |
| Grenade blast | code (03g STYFX) + light + debris | none | 3 m | 1-2 draws | `blast` (new) |
| Muzzle flash | sheet on small crossed cards (09 FLASH) | flash sheet | .3-.6 m | 1 draw a gun | `muzzle` (new) |
| Rail grind | nothing drawn yet | - | - | - | - |

## 2. The eight styles
| Style | Drawing | Who |
|---|---|---|
| `spray` SPRAY CAN | fat tag strokes, a second outline, runs, overspray dots | CYAN (cyanb), roach |
| `ink` INK BRUSH | black dry-brush strokes, a white edge, flung drops | kuro, moussa |
| `paper` TORN PAPER | torn strips, printed dots, stacked comic bursts | FUSE (robot), relic |
| `glitch` GLITCH | shifted pixel blocks that move in jumps | SEVEN (peaches), bug |
| `ember` SMOKE + EMBERS | dark round smoke lit from below, rising embers | havoc, mammoth, GRIM (hero_new) |
| `chrome` LIQUID CHROME | poured metal with a hard dark horizon in it | stretch, bunny |
| `junk` JUNK FOOD | glaze with drips, sprinkles, gum balls | PEACHES (pink), HONEY (cyber4) |
| `saw` SAW TEETH | rows of teeth, needles, hot shards | r0h4, kilo, rodeo |

Each hero also has two colours of their own (HEROFX.set). They tint the style, and the old sheets too when styles are off. Nobody has plain cyan as the first colour: that is the enemies'.
A finish bought for a slot (03e COS) gives that slot's colour; the hero still gives the drawing.

## 3. How it works
- One 1024 sheet per style: dash 6 frames, swipe 6, blast 6, hit 4, flame 4, puff 3, 24 loose chips. Red = value (0 ink, .3 shadow, .6 colour, 1 white), green = first or second colour, alpha.
- One pool of 72 cards per style in play, one draw, ONE shader for all styles. The four ways a card can stand (own axes, along a line, facing the screen, a jet from its mouth) are in the vertex shader.
- Loaded 1.2 s after she is in the world, not at boot; freed 6 s after a hero change. If the KTX2 can't be read, the old drawings stay.
- 1.4 MB of texture memory per style in play (KTX2, with mips). A phone (LOW) throws a third fewer chips.
- While a style is on, the old additive glow under the same move is muted (slam, landing, grenade trail, jets). No rings, no glow balls.

## 4. For the garage (list, wear, preview)
```js
fxsList()                 // [{ slot, name, now, items: [{ id, name, hero: [ids], colours: [hexA, hexB] }] }]; id 'hero' = the hero's own, 'old' = the drawings from before
fxsEquip('melee', 'ink')  // one slot; 'hero' takes it back. Kept on this device (jax.fxseq), not on the server yet
const v = await fxsPreview({ hero: 'kuro', slot: 'dash', parent: group });   // or { style: 'ink', colours: ['ff2038', 'fff0f4'] }; size: 1 = as in the game
v.tick(dt); v.play('blast'); v.dispose();
```
The preview loops by itself, its floor is at y 0, dash / slide / boost run along x (look at it from +z), and it works outside a game (locker, garage). Slots: dash, slide, melee, land, blast, jetfeet, jetpack, boost, drift, muzzle.
These are not in COS.items and not in the loadout the server knows: that needs a server change first.

## 5. Seeing it
- Showroom: `?sb=showroom`, rows "FX: ..." (OUTFITS); the buttons are the slots.
- Perf panel, LOOK: FX STYLES (off = the old drawings), HERO FX COLOURS (off = cyan + magenta), FX STYLE, ALL SLOTS (try any style on anybody).
- Pictures: `node tools/fxshot.mjs <dir> <hero,...|all> NIGHT,DAY [seq]`.

## 6. A new style
1. Drawing functions in `tools/fxsty/styles.py` (`<name>_dash`, `_swipe`, ...) and its row in STYLES.
2. `python3 tools/fxsty/sheet.py <name>`, then `node tools/fxpack.mjs <name>`. Look at every frame (`LOOK=<dir>` writes a coloured picture).
3. A row in FXST (12zzz_fxstyle.js: frames a second, how its chips fall) and a hero in HEROFX.set (03e).

## 7. Measured (headless, LOW; the ON / OFF numbers on the branch before it was merged into build 2957) and what is open
- Sheets: one in play; another style worn = the old sheet is freed 6 s later (checked).
- Styles ON against OFF, the same steps: slide 7.06 m, dash 5.82 m, melee lunge 5.65 m, the same number of frames busy each; the most draws in a frame 77-82 ON, 80-86 OFF.
- A style in play: 1 draw, at most 20 cards seen at once in the picture runs (the pool holds 72).
- Tried with the real thing: a thrown plain grenade (trail + blast), the hero car's boost and drift, the preview of all ten slots, two Showroom rows, the story city's boot.
- Not checked: a real iPhone, a gamepad, evening and dream light, the time overdraw costs on a phone, jets and skates and muzzle flash in play (only in the preview), a melee hit on a real enemy, other players online (they still show the old drawings).
- Plasma, cluster and vortex bombs keep their own blasts; only their trail follows the style.
- Weak drawings: the glitch blast's middle is a plain white block; the paper blast thins out early.
- All sheets are drawn by code; one generated picture was tried and not used.
- Next: rail grind has no sparks yet; single pieces as drops need the server to know them.
