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

## 2. PUZZLE PARTS (`src/13c_puzzle.js`)
**A wire is a name.** Whatever has `sig` says yes or no on it, whatever has `on` listens:
```js
asPlace('lever', x, y, z, turn, { sig: 'gate' });                    // gives 'gate'
asPlace('plate', x, y, z, turn, { sig: 'weight', time: 3 });         // stays down 3 s after she steps off
asPlace('bigdoor', x, y, z, turn, { on: ['gate', 'weight'] });       // needs both, one lamp each. any: true = one is enough, not: true = the other way round
asWire('gate', on => { ... }); asSig('gate'); asSig('gate', true);   // your own code: told, asks, sets
```
| id | size | tris | what it does |
|---|---|---|---|
| `lever` | 1.5 x 2 | 1.8k / .4k | USE or a kick throws it over; lamps show the side. `start: true`, `time: s` |
| `bigbutton` | 1.5 x 1.3 | 1.8k / .5k | USE, a shot on the cap, a kick, or jump on it; eight lamps go out one by one, then it pops up. `time` (4; 0 = stays) |
| `valve` | 1.6 x 1.85 | 2.6k / .9k | leaks steam; three turns of USE shut it; the needle goes from red to green |
| `fusebox` | 2 x 2.1 | 3.8k / .9k | the third fuse lies at its foot: USE fits it. `need: true`: she must find a `loosefuse` first |
| `gearwall` | 3.3 x 3.1 | 6.1k / 2.4k | three gears tremble; the pink fourth leans beside it: USE fits it and all run. `need: true` with `loosegear` |
| `turntable` | 4.3 across, .5 high | 2.8k / .7k | a quarter turn at its pedal, or each time its wire goes on; carries her |
| `plate` | 1.9 x 1.75 x 2.3 | 1.7k / .4k | sinks under her or under a small asset; the dial swings. `w: 2` = needs two, `time` |
| `bigdoor` | 4.7 x 3.8, opening 2.4 x 2.75 | 5.7k / .9k | slides into its posts, solid until it is open; shut, it answers TRY (docs/DOORS.md) |
| `loosefuse`, `loosegear` | .4, 1.1 | .4k, 1k | hover and turn; USE takes one: `ASW.bag.fuse`, `.gear` |

Lever, button, turntable, plate and door never break; the valve, fuse box and gear wall do (`tough: true` stops that). Contact sheet: `images/feedback/bigpush/assets/puzzle.webp`.

## 3. MOVEMENT TOYS (`src/13d_toys.js`)
Ways for a level to move her. None of them can be destroyed (a route must not vanish); all shake and spark when hit. `on: 'wire'` makes the zipline and the cannon wait for a signal.
```js
asPlace('spring', x, y, z, turn, { high: 9 });                       // throws her 9 m up; push: [x, z] adds a sideways throw
asPlace('fan', x, y, z, turn, { high: 7, tilt: .3 });                // holds her about 7 m up; tilt blows her forward
asPlace('zipline', x, y, z, turn, { to: { x, y, z } });              // world foot of the far post
asPlace('cannon', x, y, z, turn, { to: { x, y, z }, apex: 8 });      // where she lands, how high she flies
asPlace('rails', x, y, z, turn); asPlace('railup', x, y, z, turn);   // she grinds them like every other rail
```
| id | size | tris | what it does |
|---|---|---|---|
| `spring` | 2.4 across, 1.65 high | 2.4k / 1k | the pad squashes under her, the coil throws. Default 6 m |
| `fan` | 3.3 across, 1.9 high | 5.2k / 2.2k | lifts her while she is over it; USE stops and starts it |
| `zipline` | posts 4.8 and 3.6 high | 3.5k / 1.5k | USE at the foot: she hangs from the bar with both hands and drops off before the far post; jump lets go. The bar comes back |
| `hook` | 4.2 x 5.3 | 4.4k / 1.9k | USE grabs the hook, she swings; jump throws her the way she is going |
| `cannon` | 3.1 x 3.9 x 4.4 | 5.5k / 2.3k | USE: she climbs in, it winds up and fires her to `to` |
| `rails`, `railup` | 12 m S, 10 m climb to 3 m | 3.4k, 2.3k / 1.7k, 1.2k | grind rails on hazard posts |

Holding her is one system, `ASH` (`asGrab`, `asLet`, `asHung`): it moves her and puts her hands on a point; use it for your own rides. Contact sheet: `images/feedback/bigpush/assets/toys.webp`.

## 4. STRANGE PLANTS (`src/13e_plants.js`)
All of them sway in one wind, bend away from her and whip when hit. One with `asPlace`, a bed of them with `asMany` (one skeleton per kind, the same picture, cheaper):
```js
asPlace('snapper', x, y, z, turn);
asMany('bush', [[x, y, z, turn, scale], ...]);     // scale 0.6 to 1.4 looks right
```
| id | size | tris | what it does |
|---|---|---|---|
| `bush`, `bushpink` | 2.2 across, 1.75 high | 1.6k / 1.2k | dark leaves with a lit cyan or pink edge; rustles |
| `tubevine` | 1.7 across, 4.4 high | 2.6k / 1.1k | a hose grown up an old post, four flowers; solid post |
| `lampshroom` | 2.9 across, 2.9 high | 2.9k / 1.6k | four lamps with metal rims; duck and flicker when touched |
| `pottree` | 3.4 across, 3.7 high | 4k / 2.3k | roots have split the pot; drops leaves when shaken |
| `snapper` | 1.9 across, 3 high | 2k / .9k | turns to her, snaps when she is nearer than 1.9 m: a shove, no harm |
| `reeds` | 1 across, 1.45 high | 1.3k / .6k | pipes with lit tips, the filler |

Fourteen close together add 14k (reeds) to 48k (pot trees) triangles on LOW with their shadows: use the big ones in twos and threes. Contact sheet: `images/feedback/bigpush/assets/plants.webp`.

## 5. GIANT JUNK (`src/13f_junk.js`)
Things far too big for her, lying about. The first four break (110 to 160 strength; `tough: true` stops that), the phone does not.

| id | size | tris | what it does |
|---|---|---|---|
| `dollhead` | 6.2 x 4.8 x 5.4 | 8.4k / 2.5k | one eye is gone, the other follows her and blinks; a hit startles it |
| `burger` | 7.6 x 4.6 x 4.6 | 5.3k / 2.1k | fallen off its foot, thumb still up; the bun claps, the glasses slide down |
| `robothand` | 5.8 x 5 x 9, palm 1.4 up | 7.5k / 2.6k | she can stand in the palm: the fingers close a little; twitches when hit |
| `rockettank` | 10.4 x 5.8 x 4.2 | 5k / 1.9k | leaks where it was shot (four holes, 5 s each); USE opens the tap |
| `bigphone` | 3.6 x 6.6, 5.5 high | 11.6k / 6.5k | flipped open, its screen lit; 12 keys that sink and beep under her; `dial: (key, count, A) => ...`, `sig` says yes after 12 |

Contact sheet: `images/feedback/bigpush/assets/junk.webp`.

## 6. LANDMARKS (`src/13g_landmarks.js`)
Eleven to fourteen metres, each a shape to steer by. They answer when hit and never break; their far version keeps the outline.

| id | size | tris | what it does |
|---|---|---|---|
| `bigfork` | 5.4 wide, 12.4 high | 7.3k / 3.3k | noodles sway; a hit makes it ring like a tuning fork |
| `washtower` | 5.2 wide, 12.6 high | 7.9k / 3.3k | five machines, all turning; a hit starts the spin cycle and the suds |
| `totem` | 7 wide, 13.2 high | 6.7k / 2.7k | the cones pump to a beat, the horns look about; louder when hit |
| `lighttree` | 9.6 wide, 13.2 high | 9.2k / 5k | ten traffic lights; `on: 'wire'` = red until the wire says yes, then green |
| `rabbit` | 5.4 wide, 14.2 high | 6.2k / 2.1k | the head follows her with a creak; a hit spins it round |

Contact sheet: `images/feedback/bigpush/assets/landmarks.webp` (last row: the far versions).

## 7. HAZARDS (`src/13h_hazards.js`)
They hurt **everybody**: her, enemies, robots, fighters, cars (they dent and blow up), powder barrels (they light). Same reach for all, each target at most every .9 s; jammed or switched off = harmless. `o.mob: 0` = only her, `o.mob: 8` = that much damage to others (default 3 to 6). Lure a crowd under the ball.
Each warns before it hurts and has one red lamp. A shot jams it for 4 s (lamp out, sparks, harmless), more shots break it. They hurt only her, not enemies.
```js
asPlace('flamevent', x, y, z, turn, { time: 4, off: .5 });   // time = the length of its round in s, off = where in it it starts (0..1): two vents with 0 and .5 take turns
asPlace('zapgate', x, y, z, turn, { on: 'power' });          // runs only while the wire says yes; add not: true for the other way round
asPlace('sawtrack', x, y, z, turn, { dmg: 0 });              // only throws her. dmg 2 of her 10 is the default; jam: s
```
| id | size | tris | what it does |
|---|---|---|---|
| `wreckball` | 4.2 wide, 5.6 high | 4.2k / 2k | the ball swings along z, `time` 3.4 there and back; throws her far |
| `sawtrack` | 7 m along x, blade 1.3 high | 2.8k / 1.3k | runs to and fro; jump it. `time` 3.6 |
| `flamevent` | 1.8 across, flame 3.6 | 1.9k / 1k | hiss and a small flame .9 s, then fire 1.3 s. `tilt: 1.57` = out of a wall along +z |
| `zapgate` | 4.4 wide, 3.3 high, gap 2.9 | 4.5k / 2.1k | sparks .7 s, then bolts 1.7 s |
| `spikeplate` | 2.5 square | 1.4k / .7k | clicks under her, .45 s later the spikes; `time: s` = also by itself |
| `fistbox` | 1.9 x 2.1 x 1.7 | 3.7k / 1.6k | the lid rattles .6 s, then a glove 3.4 m along +z. `see: true` = also when she stands in front |

Contact sheet: `images/feedback/bigpush/assets/hazards.webp`.

## 8. MOVING PLATFORMS (`src/13i_platforms.js`)
They carry her, listen to a wire (`on`), and cannot be destroyed. `time` = one whole round in s, `off` = where in it it starts (0..1).
```js
asPlace('scissorlift', x, y, z, turn, { high: 5, wait: 2 });       // goes up when she steps on it; with on: 'wire' only the wire moves it
asPlace('shuttle', x, y, z, turn, { time: 6 });                    // 7 m to and fro along x
asPlace('crumbler', x, y, z, turn, { hold: .8, back2: 4 });        // shakes, falls, comes back after 4 s (never into her)
asPlace('rollerlog', x, y, z, turn, { speed: 1.6 });               // carries her along z at that speed; minus = the other way
```
| id | size | tris | what it does |
|---|---|---|---|
| `scissorlift` | 3 square, deck 1.1 to 6.1 up | 4.4k / 2.1k | see above |
| `shuttle` | 11 m rail, deck 2.6 x 2.2, 1.1 up | 3.6k / 1.5k | see above |
| `crumbler` | 2.6 square, 1.6 up | 1.3k / .3k | see above |
| `rollerlog` | 6.4 long, 1.5 up | 2.2k / 1k | see above |
| `pistonsteps` | three decks 1.4 square along z | 2.7k / 1.1k | up and down one after the other, .8 to `high` 2.6 |
| `flipplate` | 3 x 2.2, 1.2 up | 1.7k / .7k | lies still `time` 3 s, buzzes .7 s, turns over |

Contact sheet: `images/feedback/bigpush/assets/platforms.webp`.

**Changed in the repaint round:** the `fan` leans 30 degrees, its face to the front, and lies flat for whoever steps within 2.6 m, so the lift stays straight up (`o.tilt` fixes it at an angle). `bigphone` flips open: the keys lie flat, the standing screen says HUNGRY, and THANKS after twelve keys. `lampshroom` lays warm light on the floor (one more draw). `snapper` rears back and rattles for .65 s before it bites. A def's `yaw` turns its showroom row. The `flamevent` flame leans, breathes unevenly, and licks tear off its tips and curl away (how it hurts is unchanged).

## 9. SIGNS AND MARKERS (`src/13j_markers.js`)
Where to go, what is done, how many are left.
```js
asPlace('flagpost', x, y, z, turn, { sig: 'cp1', pass: A => { ... } });     // a checkpoint: goes up when she is within r (2.6) m. It does not move her respawn point: do that in pass
asPlace('goalgate', x, y, z, turn, { pass: A => { ... } });                 // on: 'wire' = closed for business until the wire says yes
asPlace('numberboard', x, y, z, turn, { on: ['a', 'b', 'c'], sig: 'all' }); // shows how many are still missing, says yes when none is
asPlace('numberboard', x, y, z, turn, { count: 30, sig: 'late' });          // 30 s down to 0, then yes. Or { n: 7 } and asNum(A, 6)
asPlace('pointhand', x, y, z, turn, { to: { x, y, z } });                   // points at a place in the world
```
| id | size | tris | what it does |
|---|---|---|---|
| `flagpost` | 2 wide, 3.6 high | 1.1k / .3k | the furled flag shoots up, red lamp to green, scraps fly |
| `pointhand` | 1.6 wide, 3.3 high | 2.3k / 1.2k | a glove on a coil jabs at its point; shakes its finger when hit; breaks |
| `arrowsign` | 3.3 wide, 3.4 high | 1.1k / .6k | points to its +x (`flip` = -x, `down`), three chevrons run; breaks |
| `goalgate` | 6.6 wide, 5.8 high, opening 4.4 x 4 | 4.7k / 2.5k | its eyes follow her; walk through: lamps run, the mouth chatters, scraps fly |
| `numberboard` | 2.8 wide, 3.3 high | 2k / 1.1k | two digits, 0 to 99 |
| `siren` | 1.2 wide, 2.8 high | 1.3k / .6k | quiet until its wire says yes, or 3 s after a hit; breaks |

Contact sheet: `images/feedback/bigpush/assets/markers.webp`.

## Making a new one
`asDef('id', {...})` with `build(M)`: `M.b(name, parent, [x, y, z])` = a moving part, `M.k(part, k => k.box(...))` = its shape in its own space. See the head of 13a. Then:
- `node tools/assets/studio.mjs <outdir> <id,id|all> [t=1,2 yaw=.5 night=1 far=1 move=NAME parts=1]`: beside a 1.7 m figure, in seconds.
- `node tools/assets/game.mjs <outdir> scale,four,hit,use,ride,cost,many <family|ids>`: in the real game as an iPhone on LOW, one boot.
- `python3 tools/assets/atlas.py` paints the sheet again; its cell table goes in `ASA`.

---
# STREETS + SHOPS (`src/12zzz_street.js` the door, `src/street/*.js` the things)
One line places one: `STREET.put('sludge', x, y, z, turn, { s: size, seed })`. Origin: the middle of its foot; the front looks along +z at turn 0. It loads its family by itself (nothing at boot), is solid, moves, reacts to her, is hit and breaks. Returns a handle: `h.remove()`, `h.S` (the thing), `await h.ready`.
- **Its light:** lit parts light the things of these families. A place's own lamps: `STREET.lights.push({ p: [x, y, z], c: [r, g, b], r: metres })` (the 8 nearest count). It follows the game's TIME.
- **Load early:** `await STREET.load('food')` while your place loads, so nothing pops in and nothing compiles in play.
- **Seeds:** another seed = other splashes, other timing.
- **Cost:** one draw per KIND in view (near and far apart), however many stand there, plus one draw for all the shade under them. One shader program for all families. Near under about 9.5 m.

- **What is left (Dec 23):** not tried on a real phone, sound never heard by me. The asset kit's own atlas (`13a_assetkit.js`, cells `crown` + `stick`) still has the old crown and sticker. The far city blocks (`12z_street.js`) have no street art yet. The tram and the shop signs keep their joke lettering. A picture on a street thing is the same on every copy of it.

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

### Family 3: shop fronts (`shop`; same picture, row 2)
**One origin for all: the FOOT OF THE WALL**, back at z 0, a bay 6 m wide. Stack them by calling several with the same x, y, z, turn: `shutter` + `awning` + `teeth` is a dentist who is closed. They need a wall behind them.
| id | what | size w x h x d (m) | what it does | hit | tris near / far |
|---|---|---|---|---|---|
| shutter | roller shutter, half open and crooked | 6 x 3.6 x .75 | somebody looks out from under it; it slams when she comes near | flies up: you see who lives there; slams again | 3.8k / .9k |
| heads | window with three robot heads for sale | 6 x 3.6 x .9 | all three follow her and mutter | heads jump and spin, panes fall out | 5.6k / 2.0k |
| slide | sliding door, a REAL opening (2.1 x 2.6 m) | 3.7 x 3.5 x .7 | an eye on a stalk sees her at 2.9 m and lets her in (its solid goes away) | leaves shudder, jams for half a second | 3.5k / .8k |
| awning | eight sagging cloths, one torn | 5.8 wide, from 2.4 to 3.35 m up, 1.6 out | cloth waves; she can land on it | a wave runs along from where it was hit | 3.3k / .9k |
| teeth | dentist sign with false teeth | 4.3 wide, from 3.55 to 5 m up | the teeth chatter | bites, a tooth flies | 3.9k / .9k |
| sock | sock shop sign, a sock as long as she is | 4 wide, from 2.9 to 4.8 m up | sways, turns | the sock kicks | 3.3k / 1.0k |
| puffer | a lamp that is a blowfish | 1.5 wide, hangs 2.5 to 3.5 m up, 1.6 out | breathes, looks after her | blows itself up, spins, spits water | 3.6k / .9k |

### Family 4: roof things (`roof`; same picture, row 3)
| id | what | size w x h x d (m) | what it does | hit | tris near / far |
|---|---|---|---|---|---|
| tank | wooden water tank on crooked legs | 3.0 x 5.3 x 3.0 | the tap drips | water runs out of the very hole you made (three at once, 5 s); broken: a flood | 4.1k / 1.6k |
| ac | air conditioner, one fan is ill | 2.3 x 1.55 x 1.0 | fans turn, one stalls | stops, coughs smoke, runs backwards; a grille flies | 3.4k / 1.1k |
| dish | satellite dish | 2.3 x 2.9 x 2.0 | turns after her within 14 m, else searches | spins round, hangs its head 2.6 s | 2.5k / .7k |
| aerial | aerials and a pigeon | 1.9 x 4.1 x 1.9 | the pigeon flies a round when she comes near and sits down again | the mast whips, the pigeon flies | 3.6k / .7k |
| duct | elbow duct with a face and a spinning hat | 1.5 x 2.9 x 1.7 | steams, blinks, looks after her | burps green, the hat takes off and lands | 3.9k / .8k |
| line | washing line, very big underpants | 4.7 x 2.7 x .8 | the wash moves in the wind | that piece turns over the line, a sock flies away | 3.9k / 1.4k |

### Family 5: wires, pipes, lamps, neon (`wire`; same picture, row 4)
`jbox`, `wink`, `pipes`, `bulb` hang on a wall (origin: foot of the wall, back at z 0). `lamp` and `cable` stand free; `cable` runs along x.
| id | what | size w x h x d (m) | what it does | hit | tris near / far |
|---|---|---|---|---|---|
| jbox | junction box, too many cables | 1.9 wide, from .4 to 2.5 m up | sparks now and then, its door swings | the door flies open, sparks | 5.7k / .7k |
| wink | neon face, ten tubes | 2.3 wide, from 1.4 to 3.9 m up | changes its face, winks at her | one tube bursts for good; it goes on with the rest | 6.0k / .6k |
(the bent-tube signs SLURP, THIS WAY DUMMY, OPEN PROBABLY: family `neon`, `docs/NEON_SIGNS.md`)
| pipes | pipes, a gauge, a wheel | 3.2 x 3.3 x .7 | drips | steam from the hole you made, the wheel spins | 5.1k / .7k |
| lamp | tired street lamp | 2.0 x 5.2 x 1.5 | turns after her, bends down to look; its light comes along | wags its neck, stutters | 3.5k / 1.0k |
| cable | cables across a street, shoes on them | 8.4 x 4.8 x .9 | all of it sways | swings, a shoe comes down | 3.6k / .9k |
| bulb | wall lamp with a frightened bulb | .8 wide, from 2.4 to 3.05 m up | looks after her, trembles | swings, stutters | 1.3k / .2k |

### Family 6: the market (`market`; same picture, row 4)
| id | what | size w x h x d (m) | what it does | hit | tris near / far |
|---|---|---|---|---|---|
| stall | fruit stall under a tarp | 3.6 x 3.05 x 2.2 | the square melons follow her with their faces, bulbs swing | fruit rolls down, the tarp jumps | 7.0k / 2.0k |
| grill | kettle grill with skewers | 1.7 x 2.3 x 1.2 | glows, smokes | the skewers turn over in the air, fire | 6.1k / 1.6k |
| crates | four crates of melons and spikes | 2.1 x 2.0 x 1.0 | the melons wake up when she is near | fruit hops out | 4.5k / 1.5k |
| lantern | heart, star and round lantern on a branch | 2.8 x 3.6 x .9 | they sway and turn | they swing about; broken: they burn | 3.4k / .7k |
| fishbox | a fish on ice that is not dead | 1.9 x 1.35 x 1.1 | opens an eye and flops when she is near | jumps out, turns over, falls back | 3.2k / .6k |
| stools | a barrel, a bowl, three stools | 2.6 x 1.35 x 2.3 | | the stools gallop, the soup jumps | 3.5k / 1.0k |

### Family 7: robot trash cans (`trash`; `images/reference/bigpush/downtown/trash.webp`, docs/DOWNTOWN.md)
All duck shut when an enemy is within 7 m. `seed % 4` = body colour (bone, teal, mustard, violet lead). `ns: 1` = no solid boxes of its own, `cut` = metres it is drawn to, `range` = how far STARE rolls, `still: 1` = SHUFFLE does not step aside.
| id | what | size w x h x d (m) | what it does | hit | tris near / far |
|---|---|---|---|---|---|
| chomp | the hungry bin | 1.3 x 1.45 x 1.35 | opens wide when she walks past, snaps shut | snaps, spits junk | 2.5k / .7k |
| shuffle | a bin on two legs | 1.0 x 1.55 x .9 | steps out of her way | jumps, spits | 1.7k / .4k |
| hats | lifts its lid with two arms | 1.3 x 1.6 x 1.0 | greets | the lid flies up | 2.3k / .6k |
| crusher | presses a cube | 1.2 x 2.3 x 1.0 | a cube slides out; she kicks it by walking into it | drops one at once | 2.1k / .6k |
| dangle | a bin on a crane arm | 1.4 x 2.4 x 1.1 | swings | swings hard | 2.1k / .7k |
| starer | the dumpster on tracks | 2.3 x 1.95 x 1.75 | rolls out and back, both eyes follow her | the lid jumps | 3.5k / .5k |
| trio | three on a rail | 1.75 x 1.75 x .85 | the flaps clap a round | the one you hit throws its top | 2.2k / .5k |
| flop | it fell over | 1.75 x 1.25 x 1.75 | tries to get up, does not | spits | 1.7k / .5k |

### Family 8: street machines (`machines`; `images/reference/bigpush/downtown/machines.webp`)
| id | what | size w x h x d (m) | what it does | hit | tris near / far |
|---|---|---|---|---|---|
| bigfan | an AC with a big fan (hangs on a wall) | 1.85 x 1.95 x 1.0 | the fan turns, faster near her | the fan races | 1.4k / .2k |
| twinac | an AC with two fans (hangs on a wall) | 1.55 x 2.05 x .95 | both turn, one nearly stalls now and then | the upper box hops, both fans race | 1.3k / .2k |
| genny | the generator with a face | 1.75 x 1.8 x 1.1 | shakes, coughs, smokes | coughs at once, its light flickers | 2.0k / .6k |
| trafo | the transformer | 1.6 x 2.3 x 1.1 | its lamp blinks | sparks; the street lamps within 38 m of her go dark for 7 s and come back | 2.2k / .7k |
| gusher | the hydrant | 1.15 x 1.45 x .95 | stands | glossy water from both caps; broken: a fountain for 14 s | 3.0k / .7k (with the hidden water) |
| whale | the steam cap | 1.05 x 1.95 x 1.2 | the cap flaps and blows; standing on it = a small hop (`W.lift`) | blows at once | .9k / .4k |
| charger | the charging post | 1.15 x 2.0 x .8 | both plugs rise and turn to her | the plugs whip, sparks | 1.5k / .4k |
| pump | the pump with a wheel | 1.75 x 1.75 x 1.15 | the needle climbs, then it lets off steam | the wheel races, the needle jumps | 1.7k / .8k |

### Family 9: poles (`poles`; `images/reference/bigpush/downtown/poles.webp`)
| id | what | size w x h x d (m) | what it does | hit |
|---|---|---|---|---|
| telly | telephone pole; `o.to` = the next pole's foot from here (world axes), `o.next()` = that pole | 1.9 x 7.1 x 1.1 | its cables sag, swing, a pair of shoes hangs in them | whips, sparks; gone: the cables drop |
| catlamp | the cat lamp | 1.5 x 4.6 x 1.2 | the head turns to her, bows when she is close, blinks | flickers |
| tri | traffic light on an elbow | 1.4 x 4.7 x 1.0 | changes, nods at green, shakes its head at red | all three run round |
| signs | five signs | 1.7 x 4.3 x 1.0 | both arrows turn and point at her | they spin |
| loud | four horns | 1.7 x 4.8 x 1.3 | they talk | they shout |
| mast | mast with a nest | 1.6 x 5.4 x 1.1 | a tin bird peeps out, ducks when she comes | the bird hides |
| boom | mast with an arm | 2.3 x 5.4 x .9 | turns slowly, its weight swings | swings hard |
| meters | two meters | 1.0 x 3.0 x .9 | eyes follow her, they tick faster beside her | coins of light |

### Family 10: small things (`small`; `images/reference/bigpush/downtown/small.webp`)
| id | what | size w x h x d (m) | what it does | hit |
|---|---|---|---|---|
| racks | bike rack | 2.1 x .98 x .95 | a wave rings through the hoops | it rings |
| ladder | ladder on a motor (wall) | 1.15 x 3.35 x 1.0 | comes down when she stands under it, creeps up | comes down |
| seat | bench on a gear | 2.15 x 1.2 x .95 | sinks under her | the seat snaps up |
| bollards | three bollards | 1.3 x 1.55 x .95 | duck into the ground one after the other, peep out | duck |
| snacks | papers + snacks | 1.15 x 1.95 x .95 | slaps a paper out at her | spits snacks |
| letters | letter box | 1.05 x 1.95 x .95 | sleeps; wakes and looks when she comes | spits letters |
| shrooms | glow garden | 1.75 x 1.75 x 1.0 | leans to her, spores | shrinks, grows again |
| barrier | barrier | 1.95 x 1.5 x .95 | its lamps blink in turn | hops away |
| manhole | manhole | 1.7 x .75 x 1.6 | the lid breathes, a cable comes up and looks | the lid jumps |
| callbox | call box | 1.35 x 2.75 x 1.25 | rings when she comes near | rings |

### Family 11: billboards (`boards`; `images/reference/bigpush/downtown/boards.webp`)
The ads: `images/street/boardads` (one sheet, `python3 tools/street/adsheet.py`, the places in `AD`), material `M.ad` in `core.js`: a branch of the one shader. Never stretched: keep a picture's own shape.
| id | what | ad | size w x h x d (m) | what it does | hit |
|---|---|---|---|---|---|
| hoard | the hoarding, walkway, ladder, three lamps | OUTSIDE | 7.6 x 7.2 x 2.2 | one lamp hangs loose | shakes, its light flickers |
| disc | the round one on two arms | NOW WITHOUT SOAP / SWIM SCHOOL | 3.2 x 4.6 x 1.8 | turns to her, nods | spins |
| slats | the folding board | SWIM SCHOOL / NOW WITHOUT SOAP | 4.0 x 4.4 x 1.0 | every 9 s the slats fold over to the other ad | folds faster |
| tvwall | a wall of old sets (hangs on a wall) | Colin's square ones | 3.0 x 3.0 x 1.0 | sets lose the picture and find it again | all flicker, sparks |
| blade | the hanging blade, two faces | WHY WALK + a square one | 2.6 x 5.4 x 1.0 | swings in the wind | swings hard |
| walker | an A-board on four legs; `o.path` = metres to each side, `o.walked(S)` after a step | SWIM SCHOOL / NOW WITHOUT SOAP | 2.3 x 2.75 x 1.7 | walks up and down, rests, stops for her and taps a foot | runs away |

### Making more (for whoever goes on)
- A type = `parts`, each modelled round its own pivot with the alley's `naaKit` + the helpers in `core.js` (`K.b` box, `K.t` turned, `K.hose`, `K.decal`, `K.vent`, `K.wheel`). Then `init / tick / hit / broke` move parts with `S.pose(part, dx, dy, dz, rx, ry, rz)`, `S.size`, `S.eject(part, velocity)`. At most 48 parts.
- Decals: `python3 tools/street/sheet.py sheet<N> <4x4 picture.png> 16 names`. Wear: `images/street/wear.webp`.
- See it without the game (3 s): `node tools/street/shots.mjs <family> <outdir> line,each,far,hit,break,times`. In the game: `node tools/street/ingame.mjs <outdir> <ids>`.

## Handover: machines and strange things (families 1 to 9)
- **Files:** kit `src/13a_assetkit.js`, families `13b` to `13j`, one sheet `textures/assets/works.webp` (packed by `tools/assets/atlas.py` from paintings only: `images/reference/bigpush/assets/works_painted.webp`, the shared `surfaces_painted.webp`, seven carved emblems: cells `skull grin eyes frog cat wave bolt`). 57 assets. Nothing in the game places them yet: they are for level builders.
- **Look at one:** `node tools/assets/studio.mjs <outdir> <ids> [t=1,2 move=NAME yaw= night=1 far=1]` (seconds). In the game: `node tools/assets/game.mjs <outdir> <modes> <family or ids>` (about 60 s to boot). Modes: scale, hit, use, cost, many, ride, eve, and per family wire, toys, rails, harm, mobs, plat, opts, marks, fanlift, burn. Run `mobs` last: its golems stay in the picture and in the cost count. The headless game runs slower than the clock: measure in the asset's own time (`A.t`).
- **New parts and merges:** `python3 tools/assets/mergeparts.py` repairs the parts lists after a merge conflict.
- **Known weak spots:** collision is plain boxes; a bed of big plants is heavy; the light tree is the heaviest landmark; the big doll and phone cost 11k to 14k triangles near.
- **Never checked:** a real iPhone, sound by ear, a gamepad, a level with many of them at once, online play (each player would see their own copy move).
