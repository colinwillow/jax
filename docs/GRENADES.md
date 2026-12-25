# THE GRENADES: tiny robot bombs that unfold

Colin: "The old grenade was fine and now it kinda doesn't match. We could do much cooler ones where you hold it and maybe it folds out in your hand, like a robotic little bomb thing... closer to one of the full robots but much, much smaller."

Only the LOOK lives here. Speed, arc, fuse, damage, bounce and the ball blast are still 05_props / 09c_throw and were not touched. A tap-throw never waits for the fold: the machine finishes unfolding in the air.

| file | what |
|---|---|
| `src/16x_nades.js` | the kit (`NdKit` on the hive kit), the plain grenade, the crowd mesh, hand / pouch / flight / ground / online |
| `src/16y_nadekinds.js` | the other kinds, the styles of the plain one, the bench, the button pictures, the showroom rows |
| `src/16z_nadebots.js` | the two that go for the enemy by themselves: BUZZ BOMB and RUN BOMB |
| `images/nades/nades.webp` | the ONE sheet of all of them, 512 x 512. `tools/nades/atlas.py` puts it together from a painted 4 x 4 sheet |
| `images/nades/icons.webp` | the machines on the buttons, 96 px each: `node tools/nades/view.mjs tools/nades/icons.json images/nades/icons.webp` |
| `tools/nades/view.mjs` | any machine in any pose without the game, 2 seconds |

## The kinds (silhouette first, the kind always wins over the style)

| kind | what you see | its move = what it does |
|---|---|---|
| plain | a closed chunk; four corner posts swing out into spider legs, a jaw drops, one eye | all plates clap open on a furnace, faster and faster |
| plasma | wide, two heavy drums | a press: the drums slide off a hot coil and slam home |
| cluster | a bouquet of five cans under a hat | the cans lean out and shake; each bomblet that flies off is one of these cans |
| vortex | a wheel of six blocks round an eye | every block rolls over, its claws come out: it turns inside out, then spins up |
| plant pod | a bud on root claws | six painted petals open round the eye |
| EMP | a can with a coil | the prongs along its sides swing up into a crown, the coil rises and turns |

## The two that hunt (16z)

Colin: "throw them up in the air, they unfold in the air and then they have like a little propeller and they float towards the enemy, or ones that you throw on the ground and they grow little legs... run towards the enemy."

| | BUZZ BOMB (`flyer`) | RUN BOMB (`runner`) |
|---|---|---|
| looks like | a lantern under three blades that fold out twice | an alarm clock with two bells on six jointed legs |
| what it does | unfolds just before the top of the throw, wobbles as it catches itself, looks left and right, drifts over bobbing, faster at the end, shuts its lids and drops | tumbles, legs out, shakes itself, runs, jumps the last bit; near the end the bells ring |
| no enemy | hovers, goes off after 6 s | runs a short way ahead, sits down, ticks out |
| time | 6 s | 8 s after it lands |
| battle price | 3 chips | 2 chips |

Numbers: the table `NB.K` (T seconds, range, chips, k size, hp). At most `NB.max` = 4 of each player's kind out (a fifth sets off the oldest); 5 of each outside matches (`NB.ammo`).

- The blast and the damage are the plain grenade's. Chases what the game's own target list has (`aimCands`): robots, hives, rival players, never her side.
- The run bomb's way: straight as long as 6 m ahead are free; else a small path search on its own ground (`nbPlan`, squares of .6 m, 8 a frame, `NBWY`). Steps up to .5 m. It walks on whatever `gravUp` and `solidAt` say, so gravity cubes and their edges too. No way in (a Mother with her walls shut): it jumps at the wall, like a plain grenade thrown there.
- They can be shot: `hp` 5 (buzz) and 4 (run); a rival machine's bolt takes 1.5. A small pop, no blast. In battles the rival machines get them as targets through `MOM.targets`.
- Paying in a match: `nbPay`. A guest asks the owner of the match with the `pay` wish of 16n, like any thing that is paid for but is no robot. Sold in the battleground and in the two-Mother arena.
- Online: the thrower's phone steers. The grenade message is not longer: its style digit carries the state (0 thrown, 1 unfolding, 2 looking, 3 going, 4 last jump, 5 sitting), its fuse digit the time. Two small events: `xk` { to, n } a rival's shot hit it, `xp` { p } it popped.
- Test: `JAX.nadebots`, `ndThrow('runner')`, `ndThrow('flyer')`; pictures in `docs/grenades/`.

## The styles of the plain one

CLAW, WING NUT (a beetle), BIG HEAD (a skull bomb, the eye is in the mouth), SLURP HOT (a noodle tin), PRICKLE (uncurls). Other bodies on the same numbers. Which hero carries which: the table `NDSTY.hero`. Debug panel: GRENADE STYLE.

## How it moves

`ndNums()` = the numbers of one grenade: `o` unfolded 0..1, `pu` the plates' beat, `st` the eye's face, `lx ly` where it looks, `gr` how wide it stands. A model's `pose(R)` puts them on hinges and slides. Never a scale: every part has its real size from the first frame.

- The eye is a drum with three painted faces: green, yellow, red = the three stages of the cooked fuse. It turns like a fruit machine.
- In her hand: it sits in the palm (the plane of wrist + knuckles, like NGRIP), the legs straddle the fingers. THE FACE: for the first second (`NDS.lb`) it looks back at the player, blinks, snaps its jaw, then turns to the target: the eye on the side nearest to it, never under the fingers. A tap has thrown it long before that.
- Its size in the hand is `NDS.hs` (.83) times the size on the ground, a little less for a hand smaller than `NDS.hl` (wrist to knuckles, .088 m). After the throw it is back at full size within half a second.
- In the air: 05's own spin on top of the way it left her hand, so there is no jump at the release.
- On the ground: it stands up on its claws and looks at her; the beat goes from 1.6 to 9 a second.
- No glow band, no ring, no glow ball: the old cook band is hidden while the new look is on.

## Cost

One draw a model, colour and distance: hers, the flying ones and the others' are slots of one skinned mesh (`ndCrowd`, near 6, far 12). 736 to 1,240 triangles near (bomblet 300), about a third far (beyond 11 m; 8 m on LOW). Same material recipe as the hive robots: no new shader program.

## Online

A grenade already sent three spare zeros; they are now kind, style and fuse (0..9), each one digit, so not one byte more. Others see the same machine in the thrower's home colour (`netTeamCol`; the sheet's pink is turned to that colour once), her own side's stay pink. An older build ignores the numbers.

The EMP flies on its own list (12zzx_empnade), so it has two small events a throw: `xg` { n, p, v } = thrown, the others fly their own copy from the same start; `xb` { n, p } = it burst here, the same burst on every phone (walkers stop, cameras sleep, missiles pop) minus the .5 damage, which only the thrower's phone deals. A copy never bursts by itself: without the word it is taken away after 9 s. (`eb` belongs to the end screen.) What it does to robots in the battles: the next section.

## The EMP and robots (`src/16zz_empfreeze.js`, table `EMF`)

In MOTHER MATCH (both maps), BATTLEGROUND, LONGWAVE and THE PIT the burst stops every enemy robot within 7 m (5 in the pit): it stands still, sags, its lamps go out, it crackles and spits sparks; in the last .4 s it shakes itself and goes on.

| | held |
|---|---|
| walkers, all small robots, flyers (they sink .55 m, never to the ground) | 3 s |
| BIG LUG, brutes; robots merged from three in the pit | 1.5 s |
| turrets, BIG GUN | 3 s |
| hives, the BIG HIVE, wasp towers themselves, walls, Mothers, what is built onto a hive, cars | not at all |

- After it the same robot is safe for 6 s (`again`). The thrower's own robots never mind it.
- A robot in the air comes down first. A team of robots lets go.
- Held = its frame is 1/10000 s long (`tiny`), so walk, aim and gun wait where they were.
- **Online:** every phone hears the burst (`xb`), only the match's owner decides, and tells the others robot by robot (`A` row, `emp`). In the pit the thrower's phone sends a wish, the owner answers with an event. The friend's phone shows it about half a second later. Tried with two browsers, both ways, in MOTHER MATCH and the pit.
- The machine heroes never throw an EMP today. If one ever does: put `side` on the thrown thing (`EMN.L`), the rest works.
- **Fair:** 24 matches of the Mother Match in which both sides burst one in the enemy's thickest crowd every 12 s: 13 : 11.
- Not tried: BATTLEGROUND and LONGWAVE with it, by hand; BIG GUN held, watched. Picture: `images/feedback/emp/emp_stops_robots.jpg` (held, near, 3 s later).
- Switch: EMP STOPS ROBOTS, debug panel, ENEMIES.

## Add one

A model: `NDM.<id> = { leg, bones, build(K, far), pose(R) }` in 16y. A style: the same, named `nade_<style>`, plus a line in `NDSTY`. Look at it with `view.mjs`, then add it to `NDIC` and `icons.json` at the same place in the list.

Debug panel, PLAYER & MOVES: GRENADES NEW / OLD, GRENADE STYLE, GRENADE BENCH (hold, throw, slow motion, all in a row; in the test menu of `?sb=dummy` by itself, anywhere with `&nadebench`).

## Test it

`HEROES=cyanb,kuro W=390 H=844 node tools/netplay.mjs <dir> 2 'sb=dummy'` = two phones in one room; `ev(0, "ndThrow('empnade')")` throws, `ndRow(true)` puts all of them in a row.
