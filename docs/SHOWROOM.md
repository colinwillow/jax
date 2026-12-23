# THE SHOWROOM (`?sb=showroom`, DEV: MECHANICS)

A dark workshop with one round lift. Every new piece of the big push stands on it once, alone, beside a hero.
Files: `src/12zzzzz_showroom.js` (the room), `src/12zzzzz_showpieces.js` (rows for things the game already had), `tools/showroom.mjs` (looks at it for you).

## Put your piece in it
From your own file, anywhere at the top level. Nothing is built until somebody asks for it.
```js
(window.SHOWPIECES = window.SHOWPIECES || []).push({ id: 'short-id', name: 'THE NAME', kind: 'ROBOTS', size: 1.2 /* metres, tallest side */, r: .8 /* optional: metres of floor it needs round its middle, moves included */,
  make: async () => ({ root /* feet at y 0, facing +z */, moves: ['UNFOLD', 'FOLD', 'BREAK'], play(move) {}, tick(dt) {}, dispose() {}, far(on) {} /* optional: show your LOD */ }) });
```
- Kinds: ROBOTS, HIVES, VEHICLES, WEAPONS, ARMOR, OUTFITS, CRATES + PORTALS, LEVEL PIECES, CITY PIECES, MENUS, BOARDS.
- More optional things. On the row: `yaw` = the side it is first seen from (0 = its face, 1.57 = its left), `big: 1` = fill the frame (thin things), `her: true` = the hero stands on the lift as the piece (outfits, armour). On the piece: `also() {}` = a list of objects it keeps elsewhere in the scene, so they are measured too.
- City materials (`stfMat`, `stMat`) work here after `srmCity()`: see the tram's row.
- UNFOLD is played by itself when the lift has locked. So `make()` returns the piece FOLDED if it has that move.
- The lift picks its size (0.95 / 1.9 / 4 / 9 / 30 m round) from `r`, or else from what it measures.
- The size line is measured from what is drawn. A mesh with `userData.noSize` (smoke, sparks) does not count.
- The piece never turns: the room, the light and the camera go round it. So code that writes world positions works; `srmWorld()` in the showpieces file shows how.
- `dispose()` must take back everything you put in the scene, STATIC or a list. It is called for every "next".
- An error in `make`, `play` or `tick` is shown on the screen, and the room goes on.

## Look at it
`node tools/showroom.mjs <outdir> <ids|all> up,side,night,moves` : one boot (about 80 s), frames of each piece, its size, draws, triangles and page errors. `far`, `clean`, `day`, `evening`, `dream` too; the head of the file has the switches.
Links: `?sb=showroom&piece=<id>`, `&time=NIGHT`, `&clean`, `&table`.

## Keys
| | touch | keys | pad |
|---|---|---|---|
| piece | arrows | left / right | D-pad left / right, left stick |
| turn, tilt | drag | drag | right stick |
| zoom | pinch | wheel | LT / RT |
| kind | tabs | Q / E | LB / RB |
| moves | buttons | 1 to 9, or up / down and Enter | D-pad up / down, then A |
| time, turntable, near / far, clean | buttons | T, R, F, H | X, Y, stick click, B |

TURNTABLE plays piece after piece by itself; CLEAN takes the buttons away (a tap brings them back).

## The verdicts
Looked at upright at phone size, in the game's own DREAM light, frame by frame. GREAT = a stranger would stop and look. GOOD = fits the game. NOT YET = says why.

| piece (id) | verdict | why |
|---|---|---|
| HIVE BALL (hiveball) | GREAT | a readable shape with a real unfold: legs, petals, the mast rises out of it |
| WASP TOWER (wasptower) | GOOD | strong silhouette; folded and open look alike from the front |
| LITTLE WALKER (littlewalker) | GREAT | a crate that turns out to have a face; the fold is clear in six frames |
| BUILDER (builderbot) | GOOD | nice hands and tracks; small and busy, the face is lost at phone size |
| CYAN'S CAR (car_cyan) | GREAT | a 5 m car out of a 60 cm crate, every step is a part that moves |
| KURO'S CAR (car_kuro) | GOOD | same fold; black on a dark floor, the shape goes under in DREAM and NIGHT |
| MAMMOTH (car_mammoth) | not looked at yet | |
| BUGGY (buggy) | NOT YET | plain boxes and tubes beside the hero cars: no painted wear, no ink on the body; 27 draws |
| RAMBLER (rambler) | GOOD | painted and dented, has character; folds by panels that shrink at the crate's mouth |
| 4x4 (truck) | not looked at yet | runs, 20 draws |
| THE TRAM (tram) | GREAT | rust, neon and torn seats: it has a history. 3 draws |
| CYAN'S ARMOUR (armour_cyan) | not looked at yet | a new transform landed in build 2906 |
| SUPER CANNON (gun_mega) | GOOD | good length and layers; too dark to read its open parts |
| PISTOL, FLAMETHROWER, MACHINE GUN | GOOD | clear outlines; dark metal on a dark room, the pink is all one sees |
| the other nine guns | not looked at yet | |
| MECH (mech) | NOT YET | soft lumps with no ink or paint next to our kit; its limbs coming off are the best part |
| SPIDER WALKER (spider) | GOOD | clear shape, limps on five legs; the skin is soft. 19 draws for one |
