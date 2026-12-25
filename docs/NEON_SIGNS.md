# NEON SIGNS: physical signs of bent glass tube (Dec 25)
Colin: "a lot more physical neon signs ... not just images. They say stuff, but aren't just boring letters ... like walking through New York or Tokyo, but retro gothic cyberpunk." Pictures: `images/reference/neon/signs_02_neon.webp` (the look), `signs_01.webp` (the metal under the glow).

## What it is
One family of the street kit (`src/street/neon.js`, family `neon`, on the downtown sheet), same one shader, 1 draw a sign (near or far). Showroom: CITY PIECES > NEON SIGNS.
| id | says | what lives |
|---|---|---|
| slurp | SLURP | the hand lowers the noodles, light runs down them into the mouth |
| dummy | THIS WAY DUMMY | light runs from the snake's head round its body to the arrow's tip; the tongue |
| openp | OPEN PROBABLY | the lid falls shut and opens again; the small box points at the open or the closed eye |

## How a sign is written
- In the PICTURE'S PIXELS, 100 px = 1 m. `F = frame(cx, yb)` turns px into metres; y 0 = its lowest point, its back on the wall (z 0), it looks +z. Cut the sign out of the sheet with a pixel grid over it, read the points off.
- `tubes: { name: { c: colour, r, z, s: [strokes], on: 'the metal part that holds it', clips, run, dead, fs (not in the far version) } }`. A stroke = px points; `W(n, ...points)` winds through them, otherwise straight runs with bent corners. Each tube is a part: it is lit, buzzes and bursts alone. Its ends bend back into sockets.
- `metal: [{ n, g: swing group, keep: 1 = bolted to the wall, fn(K, far, F) }]` with `plate, bar, bx, post, hose, gels (fat glass), trafo`. At most 47 parts with the tubes.
- `order` = when each tube comes on (s), `cycle` = it all goes out and starts again after so long, `buzz` = the bad tubes, `move(S, dt)` and `light(S, tube, v)` = its own life. ONE mover a sign.

## The light (no halo sprites, no glow balls, no lamps)
- The tube: `M.tube` = white-hot middle, coloured edge, by how far the surface turns from the eye.
- On the metal: `bake()` works out ONE 512 x 384 map for all signs from the tubes' paths (four channels = pink, amber, cyan, lime; 60-140 ms at load). Every surface with material + 32 (`M.spill`) takes it, as bright as those tubes are at this moment. Each sign has a `cell` in the map.
- core.js: a part's quaternion LENGTH is its own brightness (1 = as before; over 8 = a light at `value - 10` along the tube's uv y; over 30 = one that comes round and round). Pose slot 47 of a sign carries the four colour levels and where its map lies. So: no new shader program, 1 texture more. Every other street thing has length 1 and is unchanged (WINK, BLEH, CHOMP compared before / after).

## Tests
- `node tools/street/neonside.mjs <out> front,angle,far,times,life,hit,break` : each sign beside the sheet, same size (5 s for the first ones). `IDS=slurp,dummy`.
- `node tools/street/partcost.mjs neon` : triangles a part; `FAR=1` the far version. Limits: near 5000 for the giant, 3-4000 for the others, far 300.
- `node tools/showroom.mjs <out> street-slurp,street-dummy up,night` : in the game.
