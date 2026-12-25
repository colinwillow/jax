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
- `node tools/street/partcost.mjs neon` : triangles a part; `FAR=1` the far version. Limits: near 9000 for SLURP and FIXED-ISH, 5000 for the others, far 300. Now: slurp 9250 / 305, dummy 5256 / 301, openp 5082 / 264, fixed 9354 / 422, bytes 5663 / 390, pull 4320 / 129, kicks 4704 / 193, flat 3852 / 324.
- `node tools/showroom.mjs <out> street-slurp,street-dummy up,night` : in the game.
- IN THE LIVE CITY: `node tools/placelive.mjs`, then `STREET.put('slurp', x, y, z, turn, {})`. With a fixed camera turn HER the same way too: what is drawn is chosen by her own camera, a sign seems to vanish otherwise.

## In the city (build 3, `src/12zzzz_neoncity.js`)
Eight signs, one great one to a view. Six hang flat on a wall that stands straight before her where the lap bends; two stand ACROSS the pavement on arms and face the traffic, closed behind. Switch: debug panel, CITY/LOOK > NEON SIGNS. `JAX.neonc` shows the list and any error.

| Sign | Where (plan metres, z south) | Size |
|---|---|---|
| SLURP | a quiet dark wall of its own, over the shop SLURP, the bend after Kilo's, 56.5, -185 | 1.2 |
| BYTES, on arms | the straight towards Kilo's, 0, -52 | 1.45 |
| FLAT, on arms | the eastern straight, 167.5, -58 | 2.0 |
| THIS WAY DUMMY | the first bend after downtown, over LOST KEYS, 131.6, 17 | 1.75 |
| PULL IT | over the shop TEETH TODAY, 79, -130 | 1.85 |
| FIXED-ISH | the corner house right beside Kilo's shop, 35.6, -122 | 1.0 |
| KICKS | the bend at -203, 34, over THREADS | 1.8 |
| OPEN PROBABLY | the far bend, -256, -143, over LOST KEYS | 1.7 |

- **On arms** (`{ arm: metres }`, the part `rear` in neon.js): only BYTES and FLAT have a back and arms. The wall must be on the left of those who read it.
- **A new place:** one line in `NSCT.at`: kind, a point in front of the wall, the way to the wall (N, S, E, W), height, size. The sign finds the wall itself and stops where its whole width would touch.
- **The wet ground:** one mesh, one draw, only the nearest sign within 95 m. ONE long soft smear from the foot of the wall over the kerb to her feet: the sign's main colour with a little of its second to one side, a bright heart, soft skirts. Broken by the road's own wet patches (`nscCov` = `stCov` of 12z_street read on the CPU). SCREEN blend, so painted road letters stay clean. 8 % by day. Burst tubes take their share away. About 0.2 ms a frame on the build machine; not measured on a phone. (Many thin streaks were tried first: they stood in the road like grass.)
- **Free words:** signs hang above lamp posts and masts; `{ out: metres }` takes one off the wall where the house has pipes (KICKS).
- **Broken signs** hang there again after 45 s, once she is 48 m away.
- **The street gate** (`tools/streetgate.mjs`): the signs cost 2 MB of textures and at most 2 draws in a view. The gate as a whole FAILS on textures, and it did so before them: main without the signs in the city +4.9 / +5.6 MB over build 3259, with them +6.9 / +7.7, allowed 3. The baseline was not changed.
- Found on the way: `STREET.put(...).remove()` did nothing for things with no solid body. Fixed in `12zzz_street.js`.

## Handover (Dec 25)
All eight signs are made and hang in the city. Picture: `images/feedback/bigpush/neon/04_city_beside_the_alley.webp`. Open, most useful first:
1. **Never seen on a real phone**, and nobody has listened to the sounds.
2. **The city round the signs is brighter and flatter than the alley.** The signs hold up beside it; the lit windows and pale road take the calm away. That is the walls' and road's work, not the signs'.
3. SLURP, FLAT and FIXED-ISH hang high: upright, close by, their tops leave the picture.
4. Models: SLURP's fingers are looser than the drawing, FIXED-ISH's far flames are angular. A frame's plates come from `beam`: one painted plate a piece, very uneven lengths; never paint a joint into the sheet's strips.
5. If Kilo's shop moves (`docs/CITY_HEART_PLAN.md`), FIXED-ISH should move with it: one line in `NSCT.at`.
