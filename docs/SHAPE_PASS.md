# SHAPE PASS: no plain boxes (Colin, Dec 23)

His words, on images/feedback/shapes/canal_boxes.webp and rabbit_boxes.webp: "you get to see the contrast of how the buildings are all very like square...
the contrast of this sort of hero object looking very interesting versus the square buildings and the square sidewalk and the square everything. I don't not want
things to be square but we need to BREAK UP STRAIGHT LINES. Add a tilt, add some surface, add a top and bottom to a platform or a building or a post."

What was wrong: the street's buildings are not block-built; each is stBox() in src/12z_street.js: four flat walls with painted windows and a flat lid, so every
edge is one ruler line from pavement to sky. The hero pieces (rabbit, trash cans, alley) have a silhouette, the city round them has none.

THE RULE, for everything that stands in the world:
1. A BOTTOM, A MIDDLE, A TOP. A foot that is wider or heavier (plinth, kerb stones, steps, a shutter box), a body, and a top that ends in something
   (cornice, overhang, tank, broken parapet, sign frame, crooked chimney). Posts and platforms too.
2. NO EDGE RUNS UNBROKEN for more than about one storey (3 to 4 m) near her, or a third of the building far off. Break it: a ledge, a step back, a pipe, a bay, a missing corner.
3. A LITTLE TILT. Some things lean 1 to 4 degrees, taper toward the top or bulge at the shoulder. Not all of them: about one in three, so the straight ones make the crooked ones read.
4. BIG, MEDIUM, SMALL. One big idea per building, two or three medium, a few small. Not even noise everywhere; leave calm wall.
5. FLOORS TOO. No endless ruler grid: slabs of different sizes, a few sunk or cracked, patches, a drain, a kerb with chipped stones, changes of level.
6. SQUARE IS FINE. It is still a city. The silhouette against the sky is what counts first, then the corners at street level.
7. The solid shape follows what is seen where she can stand or touch; small trim never catches her or a wheel.
8. Same or nearly the same triangles: spend them on the outline, not on surface detail.

---

## BUILT A: THE OUTLINE (Dec 24) `src/12za_shapes.js` (object HSH, functions hsh*), picture images/feedback/bigpush/shapes/a_outline.webp

- `hshHouse()` draws one ordinary house in place of the stack of boxes; `put` in 12z_street.js calls it, then runs its old lines muted, so the dice, lots, doors and shop
  fronts stay where they were. Each house has ONE big idea (HSHK): lean, taper, cut (corner), bite (missing top corner), head (overhanging top), jut (overhanging floors),
  shed (slanted roof), plain; never the same as the nearest house. Then a crown with a shadow lip, a crooked hut / tank / chimneys, foot stones at the corners.
- What hangs on the front (pillars, ledges, awnings, units, neon, screens, ladders) goes through `ST.wp`, which bends its points with the wall. New things for walls: draw them between
  hshHouse and `hshDone()`, through stQ or stWallBox.
- Solids: leaning walls are sliced (`hshSolid`), cut corners are really open. The camera uses the same boxes.
- Who pays for the triangles: faces at the city's edge that nobody sees, and straight even pavement drawn in 6 and 12 m pieces instead of 3 m (`hshRun`).
- City triangles drawn, off / on: (-4,-8) 43.5k / 43.1k; (164,-78) 17.8k / 17.4k; canal 11.9 / 11.6; rabbit 25.6 / 26.1; start 27.0 / 28.3; high view 27.5 / 29.5.
- Switch: debug panel, VEHICLES/ROADS > CITY SHAPES (jax.cityshapes, reloads). Off = as before.
- Not touched: finished fronts, the downtown block, canal and alley places, the rows in 12zzzz_cityplaces.js. So the start straight changes little.

Boards: four new ads (round, taken, sleepharder, testdrive in images/reference/ads_city); the disc has its own round picture. All 6 paintings are used. The soft dark under street things
now lies on the slope of the ground (it was flat, and its far end was cut off by the pavement).

## BUILT B: THE GROUND (Dec 24) same file, picture images/feedback/bigpush/shapes/b_ground.webp

- `HSHG` replaces the floor part of the city's shader when its material is made (one program as before, no texture): slabs of many sizes, crooked joints, tones and tilts, sunk slabs,
  cracks, missing corners, weeds in some joints, tar patches, grates, worn hatches; kerb stones of many lengths, chipped (`hgKerb`). Detail fades with distance.
- `hshStones`: 124 heaved slabs and knocked kerb stones, 4 to 7 cm, drawn only close by, never a solid.
- Pavement and yard now share one colour (the straight light line along every pavement is gone). Straight kerbs are drawn in long pieces too: fewer triangles than after A in every view.
- Same switch. Not touched: the canal's own yard, the downtown block, the finished fronts, the alleys, the mart.

## BUILT C: THE FLYOVER (Dec 24) same file, picture images/feedback/bigpush/shapes/c_flyover.webp

- `hshDeck`: the edge comes in lengths of 12 m with their own height, tilt, depth and tone; a post with a cap between them, a rib under it (on the ramps a buttress to the ground).
  Lengths whose edge line is truly even are drawn as one 6 or 12 m piece; that pays for everything.
- `hshPier`: foot, shaft, head in three kinds (hammer, two slanted legs, crooked shaft with a collar). Legs only where they stay clear of the road. Solids in slices. `hshLeg`: the twin
  pillars beside the city places' lanes (hook in 12zzzz_cityplaces.js).
- City triangles, old city / after A+B+C: (-4,-8) 43.5k / 41.6k; (164,-78) 17.8k / 17.1k; canal 11.9 / 11.4; rabbit 25.6 / 24.9; start 27.0 / 27.6; high view 27.5 / 27.6.
STILL PLAIN: the stair towers up to the flyover, free walls between lots, the lamps' square plinths, the start straight (finished fronts, downtown).

Small notes on the street things (Dec 24, picture d_small_notes.webp, top row before): less pink in the bike rack and the ladder, teal manhole hose, all hoses fatter and lighter, fan casing bone and pink,
the generator's rails closed, the dumpster's eyes open wider. One pole in three (not the telephone poles, wires hang on them) leans 1.5 to 4 degrees (`o.lean`, core.js mat()).
STILL OPEN there: thicker ink, darker undersides at night.

## BUILT: A2, the bold houses + the flyover's surface
- **Bold houses** (`src/12za_shapes.js`, `HSHB`): 14 houses by hand behind the canal mouth and round the rabbit (plan middle + what): lean 5.7-6.6 degrees, top floor shoved 1.15 m out + .7 m sideways, one or two smaller storeys stacked on top, a tilted cap, a tank or a two-storey shack. Matched to the nearest house within 3 m; `HSH.bold` must read 14 after a build. The rest stays quiet.
- **Start straight** (`HSHT`, `hshTops`): the fronts are downtown's and untouched; on the roofs of three houses: a storey pushed out 1 m with one upper corner missing (x 12-24 and 81-92), a shack, two tanks. Only while downtown is on. From the very start spot (-46, 121) the flyover's deck hides most roofs: the change is seen from about x -15 on.
- **Windows**: styles 2 and 3 have real walls between the floors, the rain and rust runs are fainter (swapped in the `stMat` wrapper; `HSH.err` names a part not found).
- **Flyover, style 26** (`HSHC`): painted concrete by numbers in the city's own program: paint off in places, joints, stains from the joints, chipped edges with steel, hazard paint on the feet. No texture. Style 26 is not in the far or puddle rules of other files.
- **Street art**: `HSH.art`, 16 of 50 piers, the decal kit's sheet, one draw for all, hung up when she first comes within 90 m.
- **Rabbit's slab**: `_asSlab` in `src/13g_landmarks.js`: painted concrete in two courses, a broken lip.
- Pictures: `images/feedback/bigpush/shapes/e_bold_day.webp`, `e_bold_night.webp` (before, after; the night one still shows the slab before its last paint).
- Open: thicker ink and darker undersides at night; a real phone; cars against the new corners, rails and piers.

## The start view's triangles (-46, 121, night)
- Heaviest: the squids in the sky 28.6k, the city's blocks 28.3k, the road 22.8k, the food pit 21.6k and AGAIN 21.6k in the wet road's mirror.
- **Cut**: the mirror draws the pit's own far version (4.4k; `src/12zc_market.js`, `cam === RDM.cam`). Same picture.
- **Measuring**: a debug camera (`DBG.camHook`, all our test pictures) switches off the squids' view test, so it draws all 6 (28.6k); in play only those in view are drawn (one, 4.8k, at this spot). Test numbers in the city are up to about 24k too high.
- Now: 234k in the test count, 211k to 223k with the squids' view test on.
