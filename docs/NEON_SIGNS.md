# NEON SIGNS: physical signs of bent glass tube (Dec 25)
Colin: "a lot more physical neon signs ... not just images. They say stuff, but aren't just boring letters ... like walking through New York or Tokyo, but retro gothic cyberpunk." Pictures: `images/reference/neon/signs_02_neon.webp` (the look), `signs_01.webp` (the metal under the glow).

## What it is
One family of the street kit (`src/street/neon.js`, family `neon`, on its own metal sheet), same one shader, 1 draw a sign (near or far). Showroom: CITY PIECES > NEON SIGNS.
| id | says | what lives |
|---|---|---|
| slurp | SLURP | the hand lowers the noodles, light runs down them into the mouth |
| dummy | THIS WAY DUMMY | light runs from the snake's head round its body to the arrow's tip; the tongue |
| openp | OPEN PROBABLY | the lid falls shut and opens again; the small box points at the open or the closed eye |
| fixed | FIXED-ISH | three flames burn, the spanner nods now and then |
| bytes | BYTES | a film of three dogs, lit one after the other; the third wags (the arc) |
| pull | PULL IT | the drill leans into the tooth, sparks, lets go |
| kicks | KICKS | four boots light one after the other, the last one kicks |
| flat | FLAT | the fist squeezes, the can gives, two drops fly |

## How a sign is written
- In the PICTURE'S PIXELS, 100 px = 1 m. `F = frame(cx, yb)` turns px into metres; y 0 = its lowest point, its back on the wall (z 0), it looks +z. Cut the sign out of the sheet with a pixel grid over it, read the points off.
- `tubes: { name: { c: colour, r, z, s: [strokes], on: 'the metal part that holds it', clips, run, dead, fs (not in the far version) } }`. A stroke = px points; `W(n, ...points)` winds through them, otherwise straight runs with bent corners. Each tube is a part: it is lit, buzzes and bursts alone. Its ends bend back into sockets.
- `metal: [{ n, g: swing group, keep: 1 = bolted to the wall, fn(K, far, F) }]`. At most 47 parts with the tubes. The kit (second pass):
  - `plate(K, F, [points], z0, z1, art)` a bevelled plate from an outline (CONVEX only, a hollow one turns inside out); `slab` a box of it; `beam(K, F, x0, y0, x1, y1, width, z0, z1, '0230')` a frame bar cut in short blocks, each figure one paint (0 rust, 1 pink, 2 mustard, 3 pale); `field` a flat tiled board behind letters; `ring` / `post` / `pipe` / `hose` / `trafo`; `gels` fat glass (lips, fingers, snake).
  - Curves: `W(...)` is sampled finely, then `thin()` keeps only the points the eye needs. So a curve is smooth and cheap; the far version uses the same strokes, thinned harder, so the letters match when it swaps.
- THE METAL is a sheet of its own, `images/street/neonmetal.ktx2` (1024, about 0.7 MB on the card), made by `tools/street/neonsheet.py` from paintings we own: plates, rust, chipped pink and mustard, beams, tiles, pipes, bone, hazard, ventilator, shingles. Paint detail there, model only what makes the outline. `dkit.js` lets a family bring its own table of cells (`own`).
- Traps: a tint over 1 does nothing (colours are cut at 1), so make the sheet's cell lighter instead; a part and a group must not share a name (`move` would push it twice).
- What made the first try look cheap: bent tubes with few steps, parts hanging in the air, bare flat metal in bright pink. Rule: dark rusty metal first, pink only as chipped leftovers, the tubes are the brightest thing, everything touches what holds it.
- `order` = when each tube comes on (s), `cycle` = it all goes out and starts again after so long, `buzz` = the bad tubes, `move(S, dt)` and `light(S, tube, v)` = its own life. ONE mover a sign.

## The light (no halo sprites, no glow balls, no lamps)
- The tube: `M.tube` = white-hot middle, coloured edge, by how far the surface turns from the eye.
- On the metal: `bake()` works out ONE 512 x 384 map for all signs from the tubes' paths (four channels = pink, amber, cyan, lime; 60-140 ms at load). Every surface with material + 32 (`M.spill`) takes it, as bright as those tubes are at this moment. Each sign has a `cell` in the map. A tube with `nb: 1` (arrows, sparks: mostly off) throws no light.
- core.js: a part's quaternion LENGTH is its own brightness (1 = as before; over 8 = a light at `value - 10` along the tube's uv y; over 30 = one that comes round and round). Pose slot 47 of a sign carries the four colour levels and where its map lies. So: no new shader program, 1 texture more. Every other street thing has length 1 and is unchanged (WINK, BLEH, CHOMP compared before / after).

## Tests
- `node tools/street/neonside.mjs <out> front,angle,far,times,life,hit,break` : each sign beside the sheet, same size (5 s for the first ones). `IDS=slurp,dummy`.
- `node tools/street/partcost.mjs neon` : triangles a part; `FAR=1` the far version. Limits: near 9000 for SLURP and FIXED-ISH, 5000 for the others, far 300. Now: slurp 9250 / 305, dummy 5256 / 301, openp 5082 / 264, fixed 9354 / 422, bytes 5609 / 330, pull 4212 / 129, kicks 4704 / 193, flat 3458 / 290.
- `node tools/showroom.mjs <out> street-slurp,street-dummy up,night` : in the game.
- IN THE LIVE CITY: `node tools/placelive.mjs`, then `STREET.put('slurp', x, y, z, turn, {})`. With a fixed camera turn HER the same way too: what is drawn is chosen by her own camera, a sign seems to vanish otherwise.
