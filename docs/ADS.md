# Ads on the night alley's screens

Colin's art. Player: `src/12z_alleyads.js`. Art, table and the packed texture: `images/ads/`.

## A new ad

1. Put its sheet in `images/ads/` (a .webp: frames of one size, read left to right, top to bottom, no gaps). 2:1 frames (512 x 256) for the billboard, square ones (256) for the small screens.
2. One line in `images/ads/ads.json`: `"name": { "sheet": "file without .webp", "cols": 4, "rows": 5, "from": first cell, "n": how many, "times": [seconds for each frame] }`. Hold the last frame about 2 s, so the punchline reads.
3. `cd tools && npm i`, then `node tools/adpack.mjs` (about 40 s). It packs every ad into `ads_atlas.ktx2` and works out each frame's main colour.
4. Its name in `ALSHOW` (`12z_alleyads.js`) for each screen that should play it: `['name', loops]`. `['', seconds]` is the billboard's own NEURO BLISS picture.

## What plays where

| screen | slot | plays |
|---|---|---|
| the billboard | 4 | DON'T SHOOT (first; made for the puzzle, Colin may replace the art), BLINK LESS, CHEW-FREE, THINK LITE (him), THINK LITE (her), with NEURO BLISS for 5 s between them |
| 'pillar', left wall, z 14.5 | 7 | SIT PRO MAX (orange) |
| 'big', left wall, z 3.6 | 8 | SIT PRO MAX (her) |
| vending machine | 9 | CHEW-FREE, the square one |
| 'last', over the plate | 10 | SIT PRO MAX (pink): "a chair you never have to leave" |

## How it works

- **Never stretched.** The billboard shows the whole 2:1 frame, as wide as the alley's mouth lets her see it, so a whole ad reads from her start; it grows as she walks up (`adBoardFit`). The upright vending screen trims the left edge (the type sits right).
- **Memory:** all 40 frames in one 2048 x 2048 compressed texture: 5.3 MB with mips. The same picture uncompressed would be 21.3 MB. If KTX2 fails to load, it uses `ads_atlas.webp` (uncompressed).
- **No work while playing:** the shader picks a rectangle; nothing is uploaded.
- **Light:** the board's light on the floor, the mist and the crowd takes the frame's main colour; so does the nearest small screen's.
- Perf DEBUG: ALLEY ADS ON / OFF. Debug: `JAX.ads.at(slot, item, frame)`.
