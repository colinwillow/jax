# ASSETS: props for the city pieces (shared table of asset makers A and B)

## A: STREETS + SHOPS (`src/12zzz_street.js` the door, `src/street/*.js` the things)
One line places one: `STREET.put('sludge', x, y, z, turn, { s: size, seed })`. Origin: the middle of its foot; the front looks along +z at turn 0. It loads its family by itself (nothing at boot), is solid, moves, reacts to her, is hit and breaks. Returns a handle: `h.remove()`, `h.S` (the thing), `await h.ready`.
- **Its light:** lit parts light the things of these families. A place's own lamps: `STREET.lights.push({ p: [x, y, z], c: [r, g, b], r: metres })` (the 8 nearest count). It follows the game's TIME.
- **Load early:** `await STREET.load('food')` while your place loads, so nothing pops in and nothing compiles in play.
- **Seeds:** another seed = other splashes, other timing.
- **Cost:** one draw per KIND in view (near and far apart), however many stand there, plus one draw for all the shade under them. One shader program for all families. Near under about 9.5 m.

### Family 1: vending + food carts (`food`; picture `images/reference/bigpush/street/01_vending_carts.webp`)
| id | what | size w x h x d (m) | what it does | hit | tris near / far |
|---|---|---|---|---|---|
| sludge | can machine, a giant can on the roof | 1.3 x 2.6 x 1.0 | lights stutter | a can falls behind the glass, the slot spits it; blast: three | 7.2k / 2.0k |
| noodl | bored soup robot, noodles in its belly | 1.5 x 2.8 x 1.2 | turns its head after her, blinks, steams | eyes wide, arms up, shoots a cup of soup | 10.6k / 3.1k |
| eyecandy | a ball of eyeballs on one leg | .8 x 1.95 x .8 | every eye follows her | crank turns, an eye bounces out | 8.7k / 2.1k |
| hotdog | a cart that is a hot dog | 2.3 x 2.55 x 1.5 | lamp swings, grill steams | the umbrella claps shut + opens, sausages jump | 9.5k / 3.1k |
| fries | deep fry cart, a cup of giant fries | 1.9 x 2.9 x 1.1 | basket bobs, oil spits | fries jump out; broken: fire | 8.3k / 3.3k |
| egg | coffee machine that would rather sleep | 1.5 x 1.95 x 1.4 | lids lift when she comes near, its nose drips | wide awake, squirts, the cups fall over | 7.4k / 2.3k |
| claw | claw machine full of plush burgers | 1.3 x 2.35 x 1.2 | the claw picks one up and always drops it | a burger comes out after all | 9.7k / 2.3k |

All break (9 to 16 hits; a blast takes 9) into the very parts you saw; the parts lie about 12 s and shrink away.

### Family 2: street furniture (`kerb`; picture `images/reference/bigpush/street/02_street_shops.webp`, rows 1 + 2)
| id | what | size w x h x d (m) | what it does | hit | tris near / far |
|---|---|---|---|---|---|
| shelter | bus shelter; the board says LATE | 4.3 x 3.05 x 1.75 | the sleepy bus sign swings, the poster is lit | the board turns over: NOPE; the panes fall out one by one | 5.1k / 1.7k |
| booth | phone booth, a handset as big as she is on the roof | 1.25 x 3.3 x 1.2 | rings when she comes near | the handset jumps, the door swings, coins | 6.0k / 1.8k |
| bin | a hungry bin with eyes | 1.1 x 1.5 x .95 | opens when she comes near, then SNAPS; looks at her | chokes on tins, fish bones, paper | 6.8k / 2.7k |
| mail | post box in four boots | .9 x 1.6 x .8 | flag goes up when she is near | stamps its feet, spits letters | 1.8k / .7k |
| hydrant | small angry hydrant | 1.0 x 1.2 x .7 | drips, glares after her | 2nd hit: a cap flies, a water jet for 6 s; broken: a fountain for 9 s | 5.2k / 1.6k |
| meter | two-headed parking meter | .95 x 1.8 x .5 | bored, looks after her | heads spin, coins, red flags pop up | 6.5k / 1.4k |
| bench | four skateboards on a pipe frame | 2.15 x 1.05 x .85 | | a board does a kickflip | 5.0k / 1.9k |

The shelter's solid leaves its floor open: she can stand in it. The jet leaves the hydrant on its right (+x).

### Making more (for whoever goes on)
- A type = `parts`, each modelled round its own pivot with the alley's `naaKit` + the helpers in `core.js` (`K.b` box, `K.t` turned, `K.hose`, `K.decal`, `K.vent`, `K.wheel`). Then `init / tick / hit / broke` move parts with `S.pose(part, dx, dy, dz, rx, ry, rz)`, `S.size`, `S.eject(part, velocity)`. At most 48 parts.
- Decals: `python3 tools/street/sheet.py sheet<N> <4x4 picture.png> 16 names`. Wear: `images/street/wear.webp`.
- See it without the game (3 s): `node tools/street/shots.mjs <family> <outdir> line,each,far,hit,break,times`. In the game: `node tools/street/ingame.mjs <outdir> <ids>`.
