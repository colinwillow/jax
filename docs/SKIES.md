# THE SKIES, AND WHAT FLOATS IN THEM

Look at them: `?sb=sky` (THE SKY ROOM: one small roof, buttons SKY / TIME / TINT). In any other level: debug button, LOOK, `SKY: …` and `SKY TINT`.
**Every level still has the sky it had.** A level gets one of these only when it names it.

## Give a level a sky (one line)
```js
SKYS6.level.street = { sky: 'acid', tint: 0xff4fa0, k: .3 };   // the level's ?sb= name; tint and k (strength 0..1) may be left out
```
From code: `skySet('moon', { tint: 0x38d8f0, k: .5 })`, and `skySet(null)` = today's sky back.

## The six (`src/15a_skies.js`, table `SKYS6.list`)
| id | what you see | my suggestion, Colin chooses |
|---|---|---|
| `torn` THE TORN WALL | one huge wall of cloud, torn open along its edge by light | WRECK YARD, CRANE, BLADE DERBY |
| `acid` THE ACID BANKS | flat dirty banks, rain far away, lightning inside them | CITY STREETS, SCRAPYARD CORNER, SEWERS' open parts |
| `galaxy` THE GALAXY ARM | a leaning arm of star dust, clear air, stars | GRAVITY ORBIT, PLANET CITY, W1 SPHERE |
| `moon` THE BROKEN MOON | a giant moon with a piece knocked off, thin low clouds | THE PEAK, SKATE DISTRICT, ROOF LAUNDRY |
| `comet` INK AND THE COMET | almost nothing, ink, one comet | HIVE BASE, THE CONSTRUCT, SMASHBALL (busy levels) |
| `sea` THE HANGING SEA | clouds hanging like waves over your head, one hole of light | HOME PORTAL, BACK TO NATURE, FUN TRACK |

## How it works
- One picture per sky, `images/sky/set/<id>.ktx2`, 2048x1024: upper half = the painting (the side with the focal point), lower half = the rest of the round. One dome, **one draw**, it stands in for the old picture; never two in memory.
- The four times are three colours each (dark, middle, light) laid over the painting's own light and dark, plus gain, stars and the level's fog colour: table row `T`. One time in every sky is the painting's own colour (amount 0).
- Straight up and straight down: a quiet piece of the painting (`cap`) laid flat overhead, so there is no pinched pole.
- Life: clouds stream in their own shapes, the light parts at the focal point breathe, stars twinkle, far lightning (`bolt`) lights the banks from inside.
- A change fades through the fog colour: old picture out of memory first, then the new one in.
- New sky: a painting of two 3:1 strips in `images/reference/sky/set/`, a line in `tools/skies/pack.py`, `bash tools/skies/make.sh`, a row in `SKYS6.list`.
- Pictures: `node tools/skies.mjs <folder> sheet,hud,cost` (about 65 s), also `round:<sky>:<TIME>` and `wide:<sky>:<TIME>`.
- Not touched: the cube race's own sky, the garage, the hub.
