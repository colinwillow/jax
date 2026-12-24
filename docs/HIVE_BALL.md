# THE HIVE BALL -- she throws a ball, it unfolds into her own small hive

Reference: `images/reference/hives_robots/hive_unfold_steps.webp`. Code: `src/12zzx_hivekit.js` (the kit, the model, the fold, the paint) and
`src/12zzx_hiveball.js` (throw, landing, flyers, damage, online, sandbox). Try it: DEV list > MECHANICS > HIVE BALL (`?sb=hiveball`), or pick HIVE in her throwables.

**Orders and brains** (attack, defend, follow, retreat) are in docs/SWARM.md; without an order everything on this page holds.
See also docs/ROBOTS.md (the gunner, the scout: robots made with this kit).

## What it does (nothing new: docs/HIVES.md)
- The HIVE of her throwables picker (05zm). It bounces, rolls to a clear spot (off walls), rights itself, builds in 3.15 s.
- It keeps 3 flyers out. A lost one is made again in 2 to 3.5 s behind its closed lid; endless while the hive stands, never again once it is broken.
- Flyers use the thrown drone's targets, bolts and damage. Range 22 m from the hive. No target: they circle it.
- On the board: it goes onto the nearest free hex plate and claims it, with the same refusals and refund as the old hive.
- 30 hit points. Blasts, bots and other players hurt it. Her own bullets only rock it (they count in the sandbox). At most 3 at a time; the oldest is put away.
- DEBUG > DEPLOY: `HIVE BALL: ON / OFF` (OFF = the hex pad with builder robots, as before) and its SIZE.

## How it folds (sizes in ball radii; one radius = `HVU.S` = 27 cm)
No scale, nothing appears: every part is inside the ball at its real size from the first frame.
- 4 shells, each an armour half + a lid half with a hinge between; 4 legs folded in a V in the seams; a 3-stage tower in the core; 3 flyers standing in bays behind the back, left + right shells.
- The look: flat thick slabs with chamfered rims (`HVKit.slab`, `hvArmour`), not curved shells. The FRONT stays shut: painted plate + shut door = the broad chest that carries the crown and X. Thrown, that front looks back at her.
- Marks: one painted front, one X on a side door, one shoulder plate in the second colour. Not one on every plate.
- .1 shells open | .56 feet plant one by one | 1.14 it lifts | 1.52 tower stage 1, 2.0 stage 2, 2.3 antennas | 1.9 shells come up as the body's armour | 1.7 shoulder plates come down over the hips | 2.34 the side + back doors lift on two arms: frame, works and light bar inside | 2.9 it wakes, lights last.
- Legs are two-bone IK onto real ground: each foot has its own height, pulled in before a wall or an edge. The body leans half of the slope.
- Idle: the head turns slowly. Nothing else moves by itself.
- Broken: the same bones let go, bounce, lie, sink. No separate debris model.

## THE WASP TOWER (`src/12zzx_hivetower.js`; `hive_four_kinds.webp`, top left)
WASP TOWER in her throwables (`wasptower`); in the sandbox: KIND. Same throw, landing, damage, paint, online and break as the hive ball.
- It keeps 4 wasps out (the roster number of docs/HIVES.md), one from the middle tube of each battery; the battery kicks back. A lost one comes forward in its tube after 2 to 3.5 s. They fight like the hive's flyers (same bolts), they do not sting.
- The look: three bands of 8 flat thick slabs (`HVTB`), every second one lying deeper so they overlap like roof tiles, slanted lower edges, each tier narrower at its top. One main colour, three slabs + one blade in the second; two marks (skirt front, skirt back). Clasps + straps stand proud.
- The slabs of the ball ARE the tower: .1 the low band flares into the skirt | .5 legs from under it | 1.06 it lifts, 1.3 the striped core comes down out of the skirt with its hoses, a steel brace from it to each shin | 1.5 + 1.92 the two storeys rise | 1.88 + 2.32 the batteries (3 fat round barrels each) slide out sideways and swing to the front corners | 2.62 blades | 3.05 it wakes.
- Folded, the batteries lie sideways, two per storey: four per storey do not fit in the ball. So the back shows slabs, no barrels.
- Idle: the top storey turns slowly from side to side. Near ~11,400 triangles, far ~2,900 (`far = 2` in the model = a plain stand-in only the far version draws, for the barrels + the wasps).
- The model of a new kind = one file like this + a row in `HBKIND` (12zzx_hiveball).

## THE LITTLE WALKER (`src/12zzx_hivewalker.js`; `helper_robots_and_cubes.webp`, second row)
LITTLE WALKER in her throwables (`littlewalker`); in the sandbox: KIND, or `?sb=hiveball&kind=walker`. Same throw, landing, damage (30), paint and break as the hives. At most 3, counted apart from the hives.
- It does what the thrown two-legged WALKER does (05zn `WKX`: follows her, same targets, range 16, a bolt every .85 s, same pace) and hops with the same jet (05zm `SPJ`) when it cannot walk there. It claims no hex and is not solid.
- The cube: its four corner columns ARE the shins (knees = the top corners), the bunny plate in front is the hatch over its face, the side plates are its cheeks, the disc at the back is its dish.
- .16 legs step out one by one | 1.02 it lifts, the cheeks close in | 1.36 the hatch swings up and slides back onto its head | 1.6 the dish swings over | 2.02 antenna | 2.4 the two bars of its face. 2.6 s.
- Walk (`hvwLive`): a planted foot stays exactly where it is; diagonal pairs step, .12 s, to where their place will be. It stops at walls and edges. The body leans half of what the feet say.
- Idle: only the dish turns. A style's sticker replaces the bunny.
- 23 bones. Near ~5,500 triangles, far ~2,200. Measured on LOW: near +12 draws / +11k, far +2 / +6k (rough, as below).
- Online: `hvm` = where it is, every .4 s while it moves; the other phones walk it there. Its shots are not shown to them.
- Not like the sheet: legs are fatter + squarer (they have to be the cube's corners), the bunny lies on the hatch instead of on a smooth dome, the eyes are our lime, not yellow.
- Idea, not built: the sheet's icon hints at a finder (its dish points at loot or enemies).

## THE BUILDER ROBOT (`src/12zzx_hivebuilder.js`; `helper_robots_and_cubes.webp`, last row)
BUILDER in her throwables (`builderbot`); in the sandbox: KIND, or `?sb=hiveball&kind=builder`, and HURT to give it something to mend. DEBUG > DEPLOY: `BUILDER: NEW / OLD`, `BUILDER: REPAIR`.
- The sheet cuts it off below the body: the two tracks are ours. Clamp right, driver left, lamp, X plate, a rack of six blocks behind. A style's sticker replaces the X.
- The cube: tracks = its lower sides, arms folded in a V on the upper sides (the clamp is a front top corner), lamp on its back in the roof, rack = the back. .1 tracks out | .46 it lifts | .8 shoulder plates | 1.0 + 1.24 arms swing over | 1.5 rack rises | 1.84 lamp up, 2.02 it tips forward. 2.7 s.
- **It takes over every `bldJob` with `robot: true`** (05zl): the cube base's hives, BUILD HIVE in the deploy workshop, the hex pad. A free builder within 30 m takes the job; else one comes out of her hand (or the pad) as a cube, builds, folds up and leaps back. Lost twice: the pieces finish by themselves.
- The work (`bdJobTick`): the clamp takes a block off the rack and sets it as the KEY where the next piece goes; the piece leaps from the kit pile and slams down over it. The 16 biggest pieces get a key each, the thin ones follow alone. Now and then the driver runs a seam in. At the end it looks up at the result, the clamp snaps twice.
- **Thrown by itself it puts up a NEW hive** (`src/12zzx_podbuild.js`): HIVE, WASP TOWER, GARAGE, EGGS or BEACON. Choose: pick BUILDER again in the throwables (pad: the open press on it in the quick bar); the small picture on its icon shows which. DEBUG > DEPLOY: `BUILDER BUILDS: THE NEW HIVES / OLD (the grey block hive)`.
  The pod's own parts come down as a kit beside the site, one key each, 9 to 14 s; then it wakes and makes its robots inside. Broken half way, the parts it has fall apart. The other phones see it unfold from a ball.
  The cube base (its own mode, on the cube's faces) still has its block hives.
- Why keys: the pieces are up to 3 m long, they cannot come out of a rack on a robot 60 cm high.
- Any face of the cube: everything is in the job's own `up`. The board's block hive (41 pieces) takes ~14 s.
- OLD: thrown by itself it builds the hex pad's block hive once (board: nearest free plate, claimed; elsewhere: beside where it lands, if there is room), then follows her. The finished hive is merged to one mesh per colour.
- Repair: her own hurt hive, tower or robot within 14 m; one block pressed in + driven home = 3 hit points, ~1 s each. It does not mend the cube base's hives, nor itself.
- Arms: `bdAim` (two real links + the slide, sprung joints), posed in `R.onPose` by `bdPose`. The tracks hang on the root, so the body rocks over them.
- 58 bones. Near ~5,800 triangles, far ~2,650. Measured on LOW: near +3 draws / +2.4k, far +0 / +2.6k (rough). Not solid, no weapon, 30 hit points, at most 3.
- Online: the others see it thrown, unfolding and driving; its arms at work and the building going up are not sent.

## THE PODS: garage, egg cluster, beacon (`src/12zzx_podlife.js` = what they share; `hive_four_kinds.webp`)
WALKER GARAGE, EGG CLUSTER and BEACON in her throwables (`walkergarage`, `eggcluster`, `robotbeacon`); sandbox `?sb=hiveball&kind=garage|eggs|beacon`; showroom `?sb=showroom&piece=walkergarage|eggcluster|robotbeacon`. Throw, landing, paint, online and break as the hive ball; they count in its 3 at a time.
- **A new kind** = a model file + one `podKind(k, {...})`: `bird` (one frame of a robot of it), `live`, `hurt`, `shed`, `need` (free floor), `ev` (sounds of the unfolding), `size` (showroom row).
- **Broken in stages** (`shed: [[share, R => nodes]]`): under that share of its health the real parts fall off and lie there, thin smoke comes out; mended 12 % above it they go back.
- Ground robots (`podWalk`): the swarm's order first, then a target near the house, then home or round the house. The feet never slide (`podFoot`).
- Four new marks (crown, X, arrow, burst); a style's sticker replaces them.

### WALKER GARAGE (`12zzx_hivegarage.js`)
- 4 little walkers: 2 patrol, 2 stand in the lit bay behind the ramp. An enemy or an order brings all 4 out. A lost one is built behind the shut ramp, then walks down it.
- The ball: the dome's slabs are its upper half, the ramp its front, the walkers sit folded in the bay from the first frame.
- Near ~14,400 triangles, far ~4,900. 93 bones.

### EGG CLUSTER (`12zzx_hiveeggs.js`)
- 5 glass pods, 3 crawlers out, 5 with an enemy near. They bite, they do not shoot. A pod swells, shakes, opens, refills.
- Shoot a pod: it bursts, the crawler in it is lost, the cluster loses 5 of its 30.
- The glass is an opaque painted skin (`goo` cell) with a pale rim shell and an ink shell; highlights are real little plates, bubbles are bones. No transparency, no glow. The pods swell out of their cups: the one place where something grows.
- Near ~20,600 triangles (the heaviest), far ~7,200. 95 bones.

### BEACON (`12zzx_hivebeacon.js`)
- Robots of the same side within `HVNB.r` (14 m) of it run on a faster clock (`fast` 1.4: they move, shoot and are rebuilt faster) and see, guard and follow farther (`far` 1.45). Two beacons do not add up. It works on hive flyers, wasps, garage walkers, crawlers and little walkers.
- It shows: their lights breathe brighter, and the frames turn faster the more robots it carries.
- The frames of the ball are the two ring frames: they lie crossed round it, then level out and rise on the mast. Three blades stand in the core.
- Near ~13,100 triangles, far ~5,600. 42 bones.

## UPGRADES that build themselves onto a pod (`src/12zzx_podup.js`; design sheet `images/reference/bigpush/pods/upgrades_defences.webp`)
Each is a machine of its own (an `HBKIND` row with `up: 1`): it leaps out of her hand as a ball, lands at its place beside the pod and unfolds there. It lives as long as its pod. Paint, damage in stages, far version and online come from the kit.
- **For a mode that sells them:** `podUpCan(B, kind)` gives `''` or the reason why not; `podUp(B, kind, from)` starts it; `B.ups = { gun: 1, ... }` is what stands; `PODUPS[kind] = { n, ic, t, cost }`. No price is taken here. In the sandbox: the button UPGRADE (one more on the nearest hive); `JAX.podUp`.
- **`gun` GUN CROWN** (`12zzx_podgun.js`), behind the pod: a mast on four legs reaches over it and closes a ring round its upper half. The ring is two chains of five beams that lie zigzag in the ball. Three guns, one target, 20 m (farther near a beacon). ~10,000 triangles near, 3,500 far.
- **`armour` ARMOUR SKIRT** (`12zzx_podscreen.js`), before the pod's front: the ball is a barrel of five staves that unrolls. It takes 70 % of what hits the pod (`PDG.soak`) and stops shots and bodies. 5,300 / 1,100.
- **`repair` REPAIR ARM** (`12zzx_podarm.js`), at its left: reaches to the broken spot, welds, mends ~2.6 health a second; also the other upgrades and itself. 7,200 / 3,100.
- **`bay` SECOND BAY** (`12zzx_podarm.js`), at its right: two launch tubes, two wasps more; the swarm commands them. 7,200 / 2,800.

## DEFENCES, thrown (`src/12zzx_podguard.js`, `src/12zzx_podturret.js`; same sheet)
- **`wall` FOLDING WALL**: unrolls across the throw, 2.2 m wide, 1.15 m high, three plates deep. `K.seg` = its solid as a row of small boxes (also what a shot hits).
- **`gate` POWER GATE**: the ball splits into two towers on a sliding rail; the doors are leaves folded in a zigzag. Shut for everyone; it folds open for her, her friends' view of its owner, and her ground robots, and shuts a second later.
- **`turret` HEAVY TURRET**: two domes become its shoulder shields; twin cannon, slow, 7 damage a shell, 24 m.
- At most six walls, four gates, four turrets at a time (`max`). They do not count as hives.

## Dust
`hvbDust`: small inked clouds that hug the ground, roll out and sink back, plus chips. One instanced pool (36), one draw, only while there are any.

## Paint
`hvTex(style, foe)` paints one atlas per PLAYER STYLE (colours, print, stickers; 512 on LOW, 1024 else; the last 4 are kept). No style: our pink + lime. An enemy without a style: cyan. An enemy player WITH a style keeps their own.

## Cost
One SkinnedMesh + one mesh for the lights: 2 draws, plus its shadow. Near ~12,500 triangles, far (from 26 m) ~3,400 and no lights mesh. Measured on LOW in the sandbox (rain and other effects running, so rough): near +0 to +6 draws, +9k to +13k triangles; far +2 to +3 draws, +4k to +12k (other effects come and go between the two readings). `node tools/hiveball.mjs out cost`.

## Online
`hv` thrown (with the style) | `hvs` where it settles | `hvx` gone | `hvh` your hive was hit. Someone who joins later is told what stands. The other phones show the hive and its flyers circling; its fights run on the owner's phone only, so they don't see it aim or lose flyers.

## Tools
`tools/hive/view.mjs` the model alone, seconds. `tools/hiveball.mjs <out> strip,scale,place,real,net,fight,break,cost [ball | tower | walker | builder]` (walker also: `walk`, and `foe` instead of `fight`; builder also: `build`, `raise` with a pod's name, `fix`, `jobs`; `up <pod> <upgrade>`; `guard` for wall, gate, turret) in the game, one boot (~100 s).

## Weak / open
- Cannot be folded up and taken back. Enemies don't choose it as a target (their stray shots and blasts do hurt it).
- Ideas, not built: pick it up again with a hold; enemies go for it; flyers bring loot; a second throw on it = a repair or an upgrade.

The wasps themselves, theirs and the tower's: docs/WASPS.md

The marks on machines without a style are carved pictures (03e CARVED: horned skull, dizzy skull on the gunner); a drawn skull (`hvPic`) until they are loaded. No crowns.
