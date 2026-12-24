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

# WHAT FLOATS (`src/15c_skythings.js`, `src/15d_skythings2.js`, `src/15e_skythings3.js`, `src/15f_skythings4.js`)

Debug button, LOOK, **SKY SQUID: NEW / OLD** (OLD until Colin has judged). In `?sb=sky`: THING puts one near the roof and its far copies in the sky; SQUID: OLD shows the old flock from the same place.
```js
SKYT.level.street = ['squid'];        // the far copies of these things in that level (at most SKYT.max = 8 draws together)
asPlace('squid', x, y, z, turn);      // the near one, anywhere, like every asset (docs/ASSETS.md)
```
FAR = backdrop only: it follows her, sleeps when out of view, has its own light and haze (`skfMat`, one program for all of them), its lamps burn through. NEAR = solid, shot, stood on.
Different things in one level spread themselves: each copy gets its own slice of the round and all travel at one slow speed (`skySpread`), so none covers another (12 at once, all round, 20 minutes: at most 4 in view, 13k triangles, always a gap).
Heights count from her ground: a level that floats at 260 m gets them above it, not below.

| id | kind | tris near / far | what it does |
|---|---|---|---|
| `squid` THE SKY SQUID | FAR | 23.4k / 2.5k | far = its own model `squidfar` (15g): a dark hulk, few strong lights, eight thin arms of uneven length trailing far behind, fine cables. Near: swims in strokes; the lens looks at her, blinks, both lids shut when hit; arms wave, one winds itself up now and then; every 11 to 20 s the two hose arms reach out and the claws snap; fan, gears, pistons and a fire in the belly. Moves REACH, BLINK, SWIM, SOOT |
| `station` THE JUNK STATION | FAR | 14.1k / 3.2k | the wheel of containers turns round a still core; a small tug flies in, the claw takes it, holds it, lets it go. Move TUG |
| `tornblock` THE TORN BLOCK | NEAR | 13.6k / 2.3k | six lived-in floors on torn ground, drifting about a metre; pavement, balconies and roof carry her. Lights go on and off by themselves; every half minute the fuse goes: dark, the floors come back one by one, dirt drops. Move FUSE |
| `drillmount` THE DRILLED MOUNTAIN | FAR | 7.4k / 2.8k | the bit turns and pushes in and out, rubble rides the belt and falls off; now and then it jams, all of it shakes, it breaks free at speed. Move JAM |
| `deadboard` THE DEAD BILLBOARD | FAR | 5.7k / 2.5k | a tired burger on two coughing rockets, legs dangling; the lamps come back, it beams for four seconds, gives up. A hit wakes it. Move SMILE |
| `whaler` THE WHALE HAULER | NEAR | 6.8k / 2.5k | drifts a metre and a half to and fro; the walk along its back, the hut, its flanks and the two big cargo nets carry her (it never tips while near). Tail and fins swim, sad eyes blink; every half minute it sings: jaw down, steam from the blowhole, lamps running. Move SING |
| `teapot` THE TEAPOT | FAR | 5.7k / 2.4k | somebody lives in it; it boils: the lid dances, steam, it hops on four rocket feet. Move BOIL |
| `scrapgal` THE SCRAP GALAXY | FAR | 13.7k / 3.7k | two arms of cars, fridges, signs and lamps turning round a knot of junk, the inside faster than the outside; now and then the knot swallows, all of it draws in, and it spits a burning wreck out along its axis. Move SPIT |

Pictures they are built from: `images/reference/sky/things/`. New thing: a section in the newest `15*_skythings*.js` = `asDef(...)` + one `skyThing(...)` row; give the far version its own plain parts with `{ only: true }`.

## SKY SECRETS (Dec 24)
The junk station became THE LAST SHOP over `?sb=street`: `docs/SKY_SECRETS.md`, `src/15h_skysecret.js`. At most two sky things in one level. All 6 paintings of the set are used up. Open: a real phone, thumbs on the jet hops, sound by ear, a friend online in the shop (each player sees their own).

## Handover (Dec 24)
- Done: six skies, nine things that float (two NEAR: `tornblock`, `whaler`). Nothing is switched on in any level yet: that waits for Colin (`SKYT.level.<sandbox> = [...]`). SKY SQUID stays on OLD until then.
- Measured in `?sb=street` on LOW (software renderer): 12 far copies placed, 7 more textures and +1.3 MB against 85.8 MB, together with a painted sky. That camera was forced, which draws the full 8; with a free camera in `?sb=sky` at most 4 were in view, 13k triangles.
- Not checked: a real iPhone, a race lap, how the sounds sit in the mix, the jump across to the near ones with thumbs.
- Weak: the drilled mountain is the plainest; the whale's solid boxes are squarer than its skin at the shoulders; the five sky-room buttons lie over the top of the HUD on a phone.
- Ideas left: a sleeping robot head as an island, a tram line that ends in the air, a shoal of umbrellas.
