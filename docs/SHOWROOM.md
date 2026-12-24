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
- A small thing (under about 1 m) is lifted to hip height by itself. A long name `FAMILY: THING` is split into title and small line.
- UNFOLD is played by itself when the lift has locked. So `make()` returns the piece FOLDED if it has that move.
- The lift picks its size (0.95 / 1.9 / 4 / 9 / 30 m round) from `r`, or else from what it measures.
- The size line is measured from what is drawn. A mesh with `userData.noSize` (smoke, sparks) does not count.
- The piece never turns: the room, the light and the camera go round it. So code that writes world positions works; `srmWorld()` in the showpieces file shows how.
- `dispose()` must take back everything you put in the scene, STATIC or a list. It is called for every "next".
- An error in `make`, `play` or `tick` is shown on the screen, and the room goes on.

## A place one walks into
No small model: a framed picture taken there, and GO THERE opens it. One line in `SRMPLACES` (`src/12zzzzz_showpieces.js`): `['<sandbox id>', 'THE NAME']`, and its picture: `node tools/placeshot.mjs <sandbox id>` (or `<id>:x,y,z,yaw`, or `<id>:@door` = a view of `tools/inside_views.mjs`). It goes to `images/showroom/<id>.webp` (480 x 512, about 45 KB) and is loaded only while its row is on show. An `op-<id>` or `inside-<id>` row gives way to it.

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
All rows were looked at, upright at phone size, in the game's own DREAM light, mostly standing still after its first move, not every move. GREAT = a stranger would stop and look. GOOD = fits the game. NOT YET = says why.

| piece (id) | verdict | why |
|---|---|---|
| HIVE BALL (hiveball) | GREAT | a readable shape with a real unfold: legs, petals, the mast rises out of it |
| WASP TOWER (wasptower) | GOOD | strong silhouette; folded and open look alike from the front |
| LITTLE WALKER (littlewalker) | GREAT | a crate that turns out to have a face; the fold is clear in six frames |
| BUILDER (builderbot) | GOOD | nice hands and tracks; small and busy, the face is lost at phone size |
| CYAN'S CAR (car_cyan) | GREAT | a 5 m car out of a 60 cm crate, every step is a part that moves |
| KURO'S CAR (car_kuro) | GOOD | same fold; black on a dark floor, the shape goes under in DREAM and NIGHT |
| BUGGY (buggy) | NOT YET | plain boxes and tubes beside the hero cars: no painted wear, no ink on the body; 27 draws |
| RAMBLER (rambler) | GOOD | painted and dented, has character; folds by panels that shrink at the crate's mouth |
| THE TRAM (tram) | GREAT | rust, neon and torn seats: it has a history. 3 draws |
| MECH (mech) | NOT YET | soft lumps with no ink or paint next to our kit; its limbs coming off are the best part |
| SPIDER WALKER (spider) | GOOD | clear shape, limps on five legs; the skin is soft. 19 draws for one |
| MAMMOTH (car_mammoth) | GOOD | heavy and bright, reads at once |
| 4x4 (truck) | GOOD | big wheels, lively paint; many small bright bits, no calm surface. 20 draws |
| RODEO'S TRUCK (rodeo-truck) | GOOD | paint, cow-hide seat, skull door; the big horns and the load of the sheet don't show |
| GUN BUGGY (gun-buggy) | GOOD | right stance; the gun, its whole point, is small and black |
| THE GUNNER (robot-gunner) | GREAT | crown, star barrel, stance: one look |
| THE SCOUT (robot-scout) | GOOD | funny silhouette; flat drip flames, no face |
| SUPER CANNON (gun-mega) | GOOD | layered, chunky; hangs in the air without a stand |
| THE BRICK (gun-hammer) | GOOD | good idea; head and pole both black, so it doesn't feel heavy |
| THE HORNET (gun-uzi) | GOOD | clear curve; tiny in the frame |
| SCRAP BOX (drop-scrap) | NOT YET | open, it is a flat dark sheet with a spring |
| TOOL CASE, VAULT DRUM (drop-tool, drop-vault) | GOOD | rarity told by shape alone; the prize post is bare grey |
| BIG BITE (drop-bite) | GOOD, nearly GREAT | teeth and tongue; the eyes don't look at you |
| CLAW MACHINE, HOT DOG CART (street-claw, street-hotdog) | GREAT | you want to eat them |
| PHONE BOOTH (street-booth) | GREAT | the giant receiver says it all |
| THE RABBIT (as-rabbit) | GREAT | 14 m of menace in one draw; its eye should glow |
| STAMPING PRESS, SNAPPER (as-press, as-snapper) | GREAT | clear what they do before they do it |
| CRUSHER, CRANE, TURBINE, HERO CANNON, FUSE BOX, DOOR | GOOD | same strong paint; the crane's claw hides behind its arm |
| TOPPLED BURGER (as-burger) | GOOD | its face looks away |
| GIANT PHONE (as-bigphone) | NOT YET | a flat slab, only the aerial tells |
| SIX LOOKS: COURIER, MAD SCIENTIST, SNACK BAR MASCOT | GREAT, but the COURIER has a FAULT | known by outline alone; the Courier's legs vanish held sideways, one of them upright (build 2971) |
| RAIN CAPE, ROAD RACER, MECHANIC | GOOD | the cape is one flat blue; the red crate on the back breaks the outfit |
| STRETCH'S LIMOUSINE (stretch-car) | NOT YET | its length, the joke, isn't visible; stands off the middle |
| HOVERCRAFT | GOOD | skirt and hull read; no face, dark fan |
| THE EGG (egg) | NOT YET | upper half and a big slab plain black; fans don't show |
| BIG LUG (big-lug) | NOT YET as a row | the opened crate's flat frames make a 5.7 m walker look like a toy |
| EGG CLUSTER, BEACON (eggcluster, robotbeacon) | GREAT | clear new outlines, own rhythm of lime and pink |
| WALKER GARAGE, GUN CROWN, HEAVY TURRET, REPAIR ARM, FOLDING WALL | GOOD | the crown has no crown yet; the garage doesn't show it is one |
| SECOND BAY (secondbay) | GOOD | looks like a big-eyed pet: charming, but a stranger won't say "bay" |
| POWER GATE (podgate) | NOT YET | two posts with nothing between them |
| SHIELD CARRIER (robot-shielder) | GOOD | bulk and sign; the shield hides that it is carried |
| BORED ROBOT (bored-robot) | GREAT | a whole mood in 1200 triangles |
| ULTRA SUIT, LIGHT RUNNER, STREET (armour-one, -runner, -street) | GOOD | runner's fins and the street signs too small |
| HEAVY BRUISER (armour-bruiser) | GREAT | the outline alone says it |
| HOVERBOARD, SKATEBOARD (board-hover, board-skate) | GOOD | can't be mixed up; plain black decks |
| FX: SPRAY CAN, INK BRUSH | GOOD | flat, no glow balls; both have the same outline |
| CAR PARTS 1 (car-parts-1) | GOOD | flag, bar and wing sit well |
| WRECKING BALL, FIST BOX, SAW TRACK, DOLL'S HEAD | GOOD | clear danger; the saw lies low |
| SHELTER, SHUTTER, TEETH, BLOWFISH LAMP, SKATE BENCH | GREAT | every one has its own joke |
| THE TEN PLACES (op-..., inside-...) | GREAT as pictures | shown as a framed picture taken there; the small models are gone |
| CORKSCREW, HALF PIPE, THE TUBE | GOOD | a short stretch, shown larger: loop, pipe and tube read now; still small and busy underneath |
| THE MOTHER, THE OTHER MOTHER (mother, mother-foe) | GREAT | friend and foe by colour alone, big calm surfaces, a crown |
| THE STRAY, LONG LEGS, THE BIG ANIMAL (super-...) | GREAT | each outline is one nobody has seen before |
| BLACK SKY, SUPER CELL (super-havoc, super-cell) | GOOD | the first is a busy knot in the air at rest; the cell is a small pump on a big stand |
| MINE DOG (robot-minedog) | GOOD | dog at once; the mine, its point, doesn't show |
| GUNS: SLAB, ARC, INK, MANTIS, SNIPER, MG, SHOTGUN, ROCKETS, HEAT-SEEKERS, KETTLE, WATER | GOOD | one family, every outline differs; mostly black, so SLAB, SNIPER and SHOTGUN sink into the dark |
| LITTLE WASP, ARMOUR SKIRT | GOOD | the wasp reads by its wings; the skirt is a fence until she wears it |
| BEE WRANGLER, STREET BRAWLER, SUPER HERO (look-...) | GREAT | known by outline alone |
| CAR PARTS 2, 3 | GOOD | funny close by; on the dark buggy the smaller ones are lost at phone size |
| BIG BUTTON, FLOOR LEVER, WEIGHING PLATE, LOOSE GEAR, GEAR WALL, VALVE, LOOSE FUSE | GREAT | you know what to do with each |
| MUSHROOM LAMPS, PIPE REEDS, POT TREE, TUBE VINE, BUSHES | GOOD | odd in the right way; the cyan-edge bush is a dark lump |
| THE FORK, WASHER TOWER, SPEAKER TOTEM, TRAFFIC LIGHT TREE (landmarks) | GREAT | known from far away |
| ROCKET TANK, SIREN POST, ARROW, NUMBER BOARD, GOAL GATE, POINTING HAND | GREAT | bold, one idea each |
| FLAG, CONVEYOR, HOOK, FAN, SPRING PAD, FLIP PLATE, SCISSOR LIFT, PISTON STEPS, CRUMBLING SLAB, ROLLER LOG, SPIKES, FLAME VENT, ZAP GATE | GOOD | clear and in one style |
| TURNTABLE, SHUTTLE DECK, GRIND RAILS, ZIPLINE, ROBOT HAND | GOOD | thin or low: small in this room, not a fault of the thing; the hand reads as rubble |
| STREET: BIN, HYDRANT, POST BOX, METER, EGG, EYE CANDY, SLUDGE, NOODL, FRIES, DUCT, DISH, AC, CRATES, FISH, GRILL, SOCKS, JUNCTION BOX | GREAT | a face or a joke on each, painted wear, no two alike |
| STREET: AWNING, SHOP WINDOW, SLIDING DOOR, PIPES, STALL, TANK, LANTERNS, STOOLS, LAMPS, WASHING LINE, AERIALS, NEON FACE | GOOD | same paint, calmer |
| FUSE'S VAN, ROACH'S FLAT ONE, SEVEN'S NEEDLE (robot-car, roach-car, peaches-car) | GREAT | three outlines nobody mixes up, worn paint |
| SPRING LEGS (super-bunny) | GREAT look, COST to check | 111,528 triangles for one piece, half the phone's budget; its size line says 60 m tall |
| THE STONE (super-pink) | GREAT | a rolling ball with a heart; one draw |
| THE ARENA'S PARTS (arena-river, -bridge, -jump, -pipe, -court, -woods, -house, -base) | NOT YET as rows | dark blocks of earth, 20 to 58 m long, tiny on the lift; only the red woods read. The arena itself not judged. A framed picture each would show them |
| SHOES, cables across the street (street-cable) | FAULT | nothing is drawn at the room's 38 m; from 14 m it is. See the open notes |
| ESCALATOR, KICKER, CUT PIPE (yard-...) | GOOD | the pipe looks flat and far off, 19 m long |
| FX: CHROME, GLITCH, SAW TEETH, EMBERS, JUNK FOOD, TORN PAPER | not judged | they come and go; only SAW TEETH was caught in the frame: orange teeth, no glow ball, good |

## Open notes
- `street-cable`: near geometry, pose and lights are right, its two meshes just stay switched off when the camera is about 38 m away (`W.tick` in `src/street/core.js` decides who is drawn). Cause not found; look whether the cables also pop in late in the city.
- The Courier's legs (`look-express`), seen from the side in build 2971. In the last sweep, upright, they were there.
- The title's `compileAsync` never finishes at desktop quality in the headless browser. It does on Colin's desktop.

## What's left
1. **Moves.** The last sweep (201 rows, no page error, at most 27 draws; 58k triangles a piece, but SPRING LEGS 111k) saw each piece standing. Only the hero car, rambler, mech, spider, Kuro's car and two hives were watched move by move: `MV="FOLD,BREAK" FR=3 node tools/showroom.mjs <out> <ids> moves`.
2. **Never tested**: TURNTABLE, gamepad, mouse and pinch, the lift's sounds, a real phone, the room at desktop quality.
3. **The room**: a roof or a taller wall behind the big pieces; the sky shows above it.
