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
| 'pillar', left wall, z 14.5 | 7 | SIT PRO MAX (orange), SIT PRO MAX (pink) |
| 'big', left wall, z 3.6 | 8 | SIT PRO MAX (her) |
| vending machine | 9 | CHEW-FREE, the square one |
| the BIG SCREEN, over the plate (3.8 x 2.14 m, 16:9) | 10 | MORE ("LOSING WEIGHT? THERE'S A CURE."), then one WEIGH TO WIN! card; live while somebody is on the plate (below) |

## The big screen over the plate: MORE and WEIGH TO WIN! (`src/12z_alleyweigh.js`)

- **Nobody on the plate:** Colin's whole ad 3 s, his four close-ups in his order (top left, top right, bottom left, bottom right) 1.5 s each, the whole ad 3 s, the WEIGH TO WIN! HIGHEST SCORE WINS! card 3.2 s, and round again. Hard cuts with a short dip.
- **Live, off the plate's real load** (the same number the scale rolls): only her: her 120 LB, then "TOO HEALTHY. PLEASE EAT." and a sad buzzer; slackjaws, too few: "SO CLOSE! ADD A FRIEND!" and the bar to the JACKPOT line; enough: "JACKPOT! NEW HIGH SCORE!"; when the door opens: "YOUR PRIZE: A DOOR." The JACKPOT line is `ALP.need`, so it is always the door's real threshold.
- **The art:** `images/ads/more.webp` (1664 x 932), an `"own": true` line in `ads.json`: its own texture, `more.ktx2` (2.0 MB with mips), not in the atlas. The close-ups are crops of it (`views`: x, y, w, h from the top left as parts of the picture, then seconds), so they cost nothing.
- **To swap it:** a new 16:9 picture as `images/ads/more.webp` (sizes a multiple of 4), its `views`, `node tools/adpack.mjs`.
- **The seams:** the ad came as four quarters that were a few pixels off where they meet. Only an 18 px band each side of the two joins was bent into line; the rest is untouched. The original: `images/reference/ads/more_full.webp`.
- **The show's cards** are drawn on one 768 x 432 canvas (1.3 MB), in `fonts/anton.woff2` (free licence beside it), only when something changes, 12 times a second at most.
- Debug: `JAX.weigh.card(k)` (0-5 the ad, 6 the card), `JAX.weigh.WTW.hold = 'her' | 'short' | 'jack' | 'prize'` pins a state (null: off).

## How it works

- **Never stretched.** The billboard shows the whole 2:1 frame, as wide as the alley's mouth lets her see it, so a whole ad reads from her start; it grows as she walks up (`adBoardFit`). The upright vending screen trims the left edge (the type sits right).
- **Memory:** all 40 frames in one 2048 x 2048 compressed texture: 5.3 MB with mips. The same picture uncompressed would be 21.3 MB. If KTX2 fails to load, it uses `ads_atlas.webp` (uncompressed).
- **No work while playing:** the shader picks a rectangle; nothing is uploaded.
- **Light:** the board's light on the floor, the mist and the crowd takes the frame's main colour; so does the nearest small screen's.
- Perf DEBUG: ALLEY ADS ON / OFF. Debug: `JAX.ads.at(slot, item, frame)`.

## The drive's billboards (`src/12zd_boards.js`)

- 15 boards, one tower wrapped round its corner (MORE), one neon bowl on a roof, cloths + lanterns over the street; one mesh, one draw. `ADB.plan` is the list: `i` the road sample where the bend begins, `w` x `h` metres, `y` its foot over the road, `a` the shader's ad slot (`ADBA`: 4-7 playing, 9-10 one still frame, 8 the MORE close-ups, 11 MORE whole), `st` 1 half dead, 2 torn, 3 painted on bricks, 4 turning slats, 5 paper under lamps, 6 a good screen.
- A board finds its own place: past the bend, clear of every road, and the plain blocks in front of it step aside (`adbZones`).
- Same textures as the alley (atlas + `more.ktx2`), nothing uploaded while playing. Perf panel: VEHICLES/ROADS > DRIVE BILLBOARDS.

## The city's painted ads (Colin, Dec 24: every generic board drawn by code gets a painting)

**State: ready to paint, nothing painted yet.** The painting account ran out of credits (Dec 24, 00:35 UTC). Until there are paintings the game shows the old boards.

- **What is drawn by code today:** `images/feedback/bigpush/ads/inventory_before.webp` (the nine open-air places, then the construct's posters, the first nap yard, the slackjaws' test screen). `node tools/ads/dump.mjs <outdir>` takes it again: every place's sheet with its cells numbered.
- **The list:** `images/reference/ads_city/ads.json`, 33 ads. One entry: `px` its size in the game, `at` which cells it covers (`place:cell`), `words` (the first is the biggest), `colours`, `what` the scene, `who` the characters that go along as pictures (`jaw`, `jaws`, `robots`, `fuse`).
- **Paint:** `python3 tools/ads/paint.py outside park nosoap swim` (four at a time; `N=2` two of each; `AGAIN="..."` what to fix). It always sends real pictures: the girl in the shop for the render style, a sheet of Colin's own ads for humour and layout, then the characters. Masters land beside `ads.json`, the tokens of every picture in `cost.csv`. **Read the lettering by eye** before using one.
- **Into the game:** `python3 tools/ads/pack.py` cuts each master to its size (`images/ads/city/`) and writes the table in `src/12zzzz_cityads.js`. No master: the old board stays.
- **Cost in the game:** none in texture memory, draws or programs. The painting is drawn into the place's own sheet, on the spot the old board had; only a small file is fetched when the place is built. No place's layout changes. Off: `localStorage jax.cityads = OFF`.
- **To do:** 1. the four pilots (`outside park nosoap swim`), 2. the rest, 3. the plain signs (VALET, EXIT CLOSED, NAP YARD, MONEY LAUNDERING...) as hand-painted plates, 4. the construct's eight posters + `12zq_napyard`'s sheet from the same paintings, 5. four to six of the best animated: those need frames in the compressed atlas (`A.ad`, `A.plays` in the open-air kit already play it).
- Left alone: Colin's ads, shop names, the carved prints on the shop fronts, the tram, the cube race.
