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
| Slam, hard landing (before; now chapter 8) | code (puffs, sparks, debris) | none | 2-6 m | shared puff + spark pools | `land` (new) |
| Double jump | jet feet kick + the flip card | thruster_loop, 1024 | 1 m | in the jet pool | `jetfeet`, `dash` |
| Jetpack | sheet cards (05g JFB) | thruster_loop, 1024 | 1.35 m | 1-2 draws | `jetpack` |
| Jet feet | same pool | thruster_loop, 1024 | .75 m | 1-2 draws | `jetfeet` |
| Skates | sheet cards (05zs) | skate_jet, skate_sparks 1024, skate_streaks 1024x512 | 1-2 m | up to 3 draws, 3 textures | `jetfeet` |
| Car boost flame | flame meshes on the car (CARFL) + fire puffs | none | 1-2 m | 1 draw a nozzle | `boost` (new) |
| Drift smoke | code (puffs) | none | 1-2.6 m | shared puff pool | `drift` (new) |
| Grenade trail | code (puffs) | none | .3 m | shared puff pool | `blast` (new) |
| Grenade blast (before; now chapter 8) | code (03g STYFX) + light + debris | none | 3 m | 1-2 draws | `blast` (new) |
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

## 8. THE BLAST: LAYERED BALLS (`src/12zzzj_ballfx.js`)
Colin, on the flat drawn card: "it's kinda lame... since the effect is made from essentially spheres, we can texture the spheres and layer stuff". The blast is 3-D again: 03g's idea (a hard noise mask that tears a ball open, dark violet inside, a twist) with many painted balls.
Pictures: `images/feedback/bigpush/blast/` (grenade before / after; slam: old card, new, on a round planet, then rocket, barrel, dream, evening).

**What one blast is** (`blsBoom`): a hot core, first in and first torn | 5 lumpy outer balls thrown out, each at its own moment | 4 small late ones | 4 burnt lumps that rise and stay till 1.6 s | a ball made of nothing but twisted strokes (`K` 3) | in the second mesh 9 spikes and 9 stones that fall and bounce. The lumps are in the ball's own shape (12 overlapping balls worked out once at load; the folds get ink).
**The skin**: `images/fxsty/balls.ktx2`, 1024 x 512, 8 cells = the 8 styles. Red = value, green = second colour, blue = the burnt twin, alpha = its glowing edge. Painted sheets: `images/reference/fx_stylized/balls_a/b.webp`; pack: `python3 tools/fxsty/balls.py && node tools/fxpack.mjs balls` (PICK chooses a or b per style). A new hero style needs a cell there and a row in `BLS.cell`.
**Who gets it**
| Blast | Look | Size |
|---|---|---|
| her plain / sticky grenade, the garage button, the goal | her style, her colours | whole (`k` 1) |
| her rockets and seekers | her style | small (`k` .7) |
| barrels, enemies' and other players' plain blasts: any `explode` with the plain 'boom' and no `fx` | orange fire on the cracked skin (`BLSFIRE`): not her pink, not the enemies' cyan | small under 2.9 m, whole above |
| slam, hard landing | her style; nothing in the middle, nothing on the camera's side (`eye`): behind and beside her | grows with the fall |
| the MELEE hit (fist, foot, blade) | her style: one hot ball at the contact, 4 bits, 7 needles, over in .3 s of real time (it runs on through the hit-stop) | **OFF until Colin says yes** |
| plasma, cluster, vortex, plant, EMP, the big robot | their own, untouched | - |

**Colin's look rules (Dec 24)**: "they look so sloppy, they have an outline, they're being drawn over her". So: ink rims are thin (`fragmentShader`, the .1 / .13 lines); an effect starts where the hit is; and NOTHING is drawn across her: the shader cuts away what lies between the camera and her body (`uHa`, `uHb`, `blsHer`, a capsule of .36 m; only for our own player). It works with the hero sprites off (`FXS.on` false, now the default): then `blsLook` takes her two colours and style from `HEROFX`. The slam and the hard landing are wrapped here directly (`blsStomp`), their old additive glow is muted and their light, up to 115 right on her, is held to 36.
**Numbers**: 2 draws for all blasts together, one shader, compiled behind the loader (0 compiles of it in play); 1,620 triangles a ball, about 25k for a whole blast; at most 6 live, 72 balls, 72 splinters; the third blast at once is a smaller one; the blast budget of 03 (BLB, BFX) still rules. Everything is cut out, not see-through, so overlapping balls hide each other.
**Switches**: debug panel LOOK, BLAST: LAYERED BALLS / THE ONE BALL (`jax.blastfx`); MELEE HIT: THE SHEET / PAINTED BALLS + NEEDLES (`jax.ballhit` = 1; to make it the default, turn the test in `BLS.hit` into `!== '0'`). `FXS.drawnBlast` true = the drawn card wins. Hit, reach, shake, sound and the light's strength are never touched, only the light's colour (the slam's light is the one exception, above).
**Looking**: `node tools/ballshot.mjs out.png ink,saw DAY ground|wall|air|slam` (bare stage, 2 s); `node tools/ballgame.mjs [sandbox] &` boots the game once and then takes a picture per `curl` (see its first lines).
**Tried and dropped**: evenly spread lumps (looked like grapes), a wide band of light (hid the balls), a mostly white spray skin (washed out under the game's bloom), slam balls of full size on the camera's side (hid her).
**Open**: where the screen's own shock lens is on (03b_warp `WRINGS`, not part of the balls) it still bends the slam's first .05 s over her; it did not show in build 3175; never seen on a real iPhone (time for overdraw); the locker's preview still plays the flat card; the smoke is dark against a night sky; other players' grenades show as plain fire, not in their own style.
**Careful**: after `npm i` in tools/, `bump.sh` runs texfit, which rewrites other people's textures in your folder. Move `tools/node_modules` away before you ship.
