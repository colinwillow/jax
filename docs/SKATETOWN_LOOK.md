# THE SKATE DISTRICT: the look, a plan (Dec 24, nothing of it is built)

Picture: `images/feedback/skatetown/look_canal.jpg`. Left the grey build from her eye in the canal, right the same view painted over. The painting is a target for mood and materials: it has moved some things (the kicker, the long rail's height, houses closer to the bank). The shapes she rides stay as they are in the game.

**In one line:** an old concrete canal that the neighbourhood painted, town houses on one bank, a farm on the other.

## What she sees
1. **The canal is the picture.** Old poured slabs with tar joints, rust under the drain mouths, a chipped steel edge. Two big carved murals on its sides (a yawning crow, a grinning fish skeleton). Its floor stays calm: pale worn skate lines only, so she can read where to ride.
2. **City bank (west and south).** Crooked narrow houses, shops below, warm windows, one mural wall, a wire with flags and shoes across the canal.
3. **Country bank (north-east, up the hill).** The red shed with a tin roof, the water tower with a painted eye, a greenhouse that glows green, a leaning fence, dry grass. The change from town to farm happens on the bridge.
4. **The end of the view.** Dark city outlines in three layers with a few lit windows, in violet haze, in place of the flat fog wall and the mountains.
5. **The street.** Plain dark asphalt, lane marks, kerbs, a zebra where a way into the park leaves the street. The loud chevrons go.
6. **What can be ridden is told by its edge:** worn bright steel = grind it; mustard plate = it throws you; everything else is matt. This replaces the bright test colours.

## What it is made of
| part | from | new |
|---|---|---|
| houses | `hshHouse` (12za_shapes) and the downtown fronts | none, only placed |
| murals | a small sheet of its own, 2048 x 1024 (the city's mural sheet is full, and need not load here) | crow, fish and one house wall, 3 paintings |
| street art, floor marks | the DECAL kit, 47 carved pictures | none |
| bins, lamps, bench, barrier, fan | `STREET` things, at most 6 kinds | none |
| canal, ramps, street, shed, fence, tin | one painted sheet, 1024, 4 x 4 | 1 painting |
| rails and posts | the ones that stand | worn top, a foot and a clamp (docs/SHAPE_PASS.md) |
| city outlines | drawn as flat shapes, one mesh | windows from the same sheet |

## What it may cost (phone upright, LOW)
| | now | the look adds | then | limit |
|---|---|---|---|---|
| draws | 72 | about 45 | about 117 | 160 |
| triangles | 187k | about 40k, minus about 14k | about 213k | 220k |
| textures | 118 MB | about 10 MB | about 128 MB | 135 MB |

"Now" is measured in the test browser; what the look adds is an estimate. Triangles and textures are both tight. Triangles come back from the mountains behind (11k, the outlines cost about 1k) and simpler long rails (9k, about 4k less). Textures: murals 2.8, decals 5.6, own sheet 1.4 (compressed). The street things' own sheet is not in that sum. If either runs over, houses in the second row go first, then street things.

## Order
Each step ends with pictures and a count; stop after any of them and it still looks finished to that point.
1. Canal, street, ramps, rails: the surfaces she rides. 2. City outlines and light. 3. The country bank. 4. The houses. 5. Street art and street things.

## Open
- **Time of day.** Tuned for dusk (agreed Dec 24). It must hold in day, evening, night and dream; dream is the default, so check that one first.
- **The name.** CANAL STREET is a real place. Ideas: DRAIN STREET, THE DITCH, LOW WATER. Colin picks.
- Waits for Colin: he skates the grey build first.
