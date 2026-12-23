# ASSETS: things to put in a level

One list for every asset the workers build. **Machines and strange things** (this half) live in `src/13a_assetkit.js` (the kit) and one file per family. All of them share one painted sheet (`textures/assets/works.webp`), one material (the hives' shader: no new program) and one skinned mesh each: **1 draw per asset**, whatever moves in it (+ its shadow). Nothing loads until the first one is made.

```js
const A = asPlace('crane', x, y, z, turn, {});        // alive in the world: solid, shot, kicked, blown up, used, ridden. The front looks along +z at turn 0
asGone(A);                                            // take it away
asMany('id', [[x, y, z, turn, size], ...]);           // many of one kind, instanced; not solid; sway + recoil (only where the list says "many")
const B = asMake('press'); scene.add(B.root); B.tick(dt); B.play('BANG'); B.hit(null, dir); B.dispose();   // on its own (a showroom, a menu)
```

`o.hp`, `o.tough: true` (never breaks), `o.back: seconds` (comes back after it broke). Showroom: `?sb=showroom&piece=as-crusher` (every id with `as-` in front). In the console: `JAX.assets.place('press', x, y, z, 0)`, `JAX.assets.ids()`.

## 1. BIG WORKING MACHINES (`src/13b_works.js`)
Sizes: width x height x depth, metres. Triangles near / far (far = no ink, no small parts).

| id | size | tris | what it does |
|---|---|---|---|
| `crusher` | 3.7 x 5 x 3.7 | 11.1k / 4.4k | two toothed rollers; every 7 s a fridge falls in, jams, sparks, and a pressed cube slides down the chute. Move FEED |
| `conveyor` | 5.6 x 2 x 1.8 | 8.6k / 3.0k | junk rolls between two hoods; carries her; USE its lever turns it round. REVERSE, STOP / GO |
| `crane` | 2.8 x 5.8, reaches 5 | 6.7k / 2.4k | takes the block, turns, puts it down; she can stand on its palm. GRAB |
| `turbine` | 5.8 x 6.4 x 2.6 | 8.4k / 3.7k | six steps hang level on the wheel and carry her over the top; USE makes it faster for 9 s; shots push it. FAST, SLOW |
| `press` | 3.1 x 5.9 x 2.6 | 5.7k / 1.8k | red lamp, holds, BANGS every 5 s: she hops when near, is thrown off when under it; USE bangs it now. BANG |

All: rock when hit, break into their own parts, which bounce, lie and sink away.

Picture they are built from: `images/reference/bigpush/assets/machines.webp`. Contact sheet: `images/feedback/bigpush/assets/works.webp`.

## Making a new one
`asDef('id', {...})` with `build(M)`: `M.b(name, parent, [x, y, z])` = a moving part, `M.k(part, k => k.box(...))` = its shape in its own space. See the head of 13a. Then:
- `node tools/assets/studio.mjs <outdir> <id,id|all> [t=1,2 yaw=.5 night=1 far=1 move=NAME parts=1]`: beside a 1.7 m figure, in seconds.
- `node tools/assets/game.mjs <outdir> scale,four,hit,use,ride,cost,many <family|ids>`: in the real game as an iPhone on LOW, one boot.
- `python3 tools/assets/atlas.py` paints the sheet again; its cell table goes in `ASA`.
