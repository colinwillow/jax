# The two boards: hoverboard and skateboard

(Not `docs/BOARD.md`: that is a playing board.) A third way to ride, next to the skates. Colin: "a fold-out hover board that just folds out, you jump on it, and then it folds away when you get off, or a skateboard, same thing, a futuristic skateboard that actually rolls."

Design sheet: `images/reference/bigpush/boards/boards.webp`. See each alone: `?sb=showroom&piece=board-hover`, `?sb=showroom&piece=board-skate`.

## Choosing
- Touch: a tap on the blades button puts the ride on, and the three rides spring out beside it as pictures for 3.6 s (`rideFan`, `src/12zzzzzz_hoverjets.js`), the worn one lit. A tap on one swaps; it stays on the button for next time. A hold opens the same three.
- Gamepad: on the quick bar's blades tile, UP as before; UP HELD opens the same three, LEFT / RIGHT picks and puts it on.
- Debug panel, PLAYER & MOVES: RIDE, BOARD WORN FOLDED ON HER BACK, BOARD: LEAN IN A TURN, HOVERBOARD: PULL.
- Kept in `jax.ride` (`skates` by default, so nothing changes for anyone who never picks a board).

## Riding (the skates' physics, other numbers)
| | |
|---|---|
| Skateboard | slower, bigger pushes, wider carve, a small pull of its own; above 15 m/s she only tucks |
| Hoverboard | no pushes: it pulls while the stick is held, the loosest carve, springy, banks with her |
| Brake | a powerslide: the board across her travel, her weight behind it. The skateboard comes out of it in a new direction (below) |
| Jump | an ollie off the tail; the double jump is the skates' |
| Left stick flicked / held in the air | a trick / a grab (below) |
| Rail | along it = on the trucks; come at it across (over 24 degrees) = a boardslide |
| Shooting | she faces the shot, the board goes on along her travel, whichever end suits |

## What the sticks do on a board
Skateboard and hoverboard. The skates keep their own flips. Code: `05zwb_tricks`. Switch: perf BOARD TRICKS (OLD = the left / right flick that turns the board over).

| | touch | gamepad | keys |
|---|---|---|---|
| ride, carve | left thumb, held | left stick, held | WASD |
| look, aim | right thumb | right stick | mouse |
| shoot / melee | right side, as on foot | RT / X | as on foot |
| ollie | JUMP | A | Space |
| **a trick** | left thumb: **flick and let go** | left stick: **flick and let it spring back** | Shift + a direction |
| **a grab** | in the air: push the left thumb and **hold** | in the air: left stick **held** | a direction held |
| onto a rail | a trick beside it, or the right-side swipe down | the same trick, or R3 | |
| off a rail | JUMP, or a trick | A, or a trick | |
| boost | as on the skates | L3 held | |

**The six flicks** (screen directions; the camera and the way she faces do not matter)

| flick | trick | the board |
|---|---|---|
| left | kickflip | once round its long axis, the toe edge comes up at her |
| right | heelflip | once round, the other way |
| down | pop shove-it | half round flat, the tail scooped behind her |
| up | 360 flip | all the way round flat and a kickflip in one |
| down-left | varial kickflip | shove-it and kickflip |
| down-right | varial heelflip | the other shove-it and heelflip |

On the ground the board pops into it; in the air it happens there; another flick in the air is the next one. Grabs: up = nose, left = melon, down = tail, right = indy; with a gun in her hand it is the free front hand, so down = japan, right = mute; her body turns slowly while it is held (a 180 or 360 is named when she lands it).

**When is it a flick, and not steering?**
- Touch: the last .14 s before the thumb leaves the glass must cover 46 px, nearly straight (path no more than 1.4 x the distance). A thumb that steers and is then lifted has stopped moving, or moves slowly: no trick. One that was already on its way there before that (the end of a carve's swing) does not count either.
- Pad: from the middle to past .8 in under .12 s and back below half within .26 s. Coming off a held direction, or straight after another flick, the stick must also REST in the middle for 90 ms, so sweeping from left to right in a carve never counts. The pad's first flick after the glass was touched counts too.
- What the flick steered before it was known (up to 7 degrees on the hoverboard) is undone: her path at once, her nose over a tenth of a second.
- Checked with `node tools/trickpaths.mjs` (a second, no browser): 2400 made-up flicks each for thumb and stick, 7200 made-up bits of steering. Nobody's real thumb has been recorded yet; the numbers above are rows in the debug panel (TRICK FLICK: HOW FAR).

**Nothing else moved.** Checked against `06_input`, `docs/GAMEPAD.md` and the quick bar: the left stick's flick was the DODGE on foot and the old board flip on a board; on a board it is only tricks now (there is no dodge on wheels). L3 tap = the trick of the way the stick points (nothing held = kickflip), L3 held = boost. The right stick, the triggers, X and the D-pad are untouched.

**Not finished in time = a stumble**: board down before it has come round = 40 % of the speed gone, arms flying, the chain is lost, no fall.

## The carve (skateboard, on the ground): `src/05zwa_carve.js`
The skates' ground step still moves her; this decides the steering just before it. Off: debug panel, SKATEBOARD CARVE: OLD.
- **The edge** (`CRV.e`, -1 to 1): the stick asks, she rolls onto it on a spring, about .2 s from side to side. How deep the edge is = how fast she turns. Her line turns with the board, so a turn costs no speed.
- **The link**: from one edge onto the other = a push out of her legs, more with each one of the chain. Her foot stays on the board on an edge.
- **The powerslide**: thumb pulled back past 136 degrees off her nose and staying there = the board across, 11 m/s2 off, her line bends to the thumb's side; straight back = a plain stop. Thumb sideways or forward again = she comes out that way.
- **The pump**: a hollow pressed through with the stick held = speed (8 m/s into the yard's pipe: up to 10.3 at its foot; at 12 m/s she flies 4.9 m high, 3.0 without).
- **Pushing** fades out at 18 to 20 m/s. Faster = carve, pump, a slope, the boost.
- **Her body** (`brdStand`): lean up to 53 degrees, hips low and inside, the rear hand down to the ground, the front one up and out (with a gun: low, muzzle down); she rises between two edges.

| measured (thumb 60 degrees left, right, left) | before | now |
|---|---|---|
| speed at each change, from 12 m/s | 14, .7, 8.9, 6.7, .7, 13, .3 | 16.7, 17.1, 17.8, 18.5, 19, 19.4, 20 |
| slowest | 0 | 12 |
| turn radius at 3 / 6 / 10 / 15 / 20 m/s | 1.2 / 1.3 / 1.4 / 2.8 / 4.7 m, ending at 0 to 3 m/s | 1.2 / 1.9 / 3.4 / 6 / 9 m, speed kept |

Why it stopped her before: the brake began 110 degrees off her nose, and a thumb going left to right passes that. The hoverboard has the new rule too (now 9 to 12 m/s through the same chain, wide and sliding); the skates are as they were.

## Her legs (Colin, Dec 24: "she could never physically be like that; it'd hurt her knees")
`brdLegs` in `05zw_boards.js` sets both legs, every frame on a board. The knee is a hinge: thigh and shin share one axis, in the upright plane through the toes, so the shin can't twist or fold backwards. When a foot can't be reached inside the limits (`LEGL`), her HIPS move (up, back over the heels), in the air then the foot; never the joint.

| | limit | in a grab |
|---|---|---|
| knee | 122 | 138 |
| thigh out from straight ahead | about 35 | same |
| knee off its foot, sideways | 11 from the foot's own line | same |
| ankle | 29, planted 32 | 37 |

- **A trick**: her body follows a real jump, measured joint by joint off Mixamo's "Box Jump" (`TRXB`: knee, back, hands over the trick). There is no flip-trick take in the library (only the skateboard idle and kick push, both in use). Her feet are level under her hips; the board turns free below them; the front foot flicks out past the edge.
- **A gun in her hand**: on a deep edge that arm stays low and out behind her, muzzle down; without a gun it goes up and out for balance.
- **A grab**: down on her heels; the shoulder blade, then the back give what the arm is short of (`LEGL.fold`, `.blade`).
- Her pelvis faces between her two feet (it stood at -20 degrees over feet at -50 and -80: that was the frog).
- Test: `node tools/boards.mjs --only=legs --char=all` = the worst angle of each joint per trick, grab, landing, carve, slide, push; `--shots` = 8 frames each from the side and from behind.

## One board, two forms; hover blades (`src/05zwc_forms.js`)
Skateboard = the car on wheels, hoverboard = the hover car. She changes form while riding, half a second, her speed kept.

| | hover | wheels |
|---|---|---|
| gamepad (quick bar tucked) | D-pad UP | D-pad DOWN |
| touch | the round HOVER button the cars have (shown while she rides, not while a pad is in use) | the same button |
| keys | V | V |

- **The fold**: the wheel arms turn flat into the deck's underside; shut, the other board's mesh takes its place; the pods come down and light. The ride height moves with it (.19 to .33 m). A press during a trick waits for its end (up to .9 s). The other board is built and painted .4 s after she gets on; pressed sooner, the fold waits shut for the paint (at most 1.5 s).
- **Hover blades**: the same press on the skates. Each wheel tips flat on its own fork and glows. Their own numbers (`BFM.par`): grip 2.6 (wheels 7), a steady pull instead of strides, 38 cm higher (`BFM.up`; the hoverboard's deck rides at .52 m). She stands in them and glides. No skid marks, no rolling sound.
- **How they differ**: in a carve a hover form's nose leads and the slide follows. Most speed the slide costs comes back (`BFM.keep`), so a chain of carves gains speed; on wheels it holds it. The slide's cost comes back while the stick is held and not pulled back, also as it swings across: the hoverboard gets all of it back (`BFM.keepB`) and holds 13.5 m/s through a deep chain (it fell to 9).
- **Deep water** (road worlds and their lakes; `?sb=roads`): she folds to hover by herself just before the shore and rides on the surface, with a wake and spray. Wheels again .3 s after the shore, only if the water had switched her. Asking for wheels out there = wheels at the shore.
- Perf panel, PLAYER & MOVES: `BOARDS + BLADES CHANGE FORM` on / off, fold seconds, hover blades' slide and pull.
- Tests: `tools/boards.mjs --only=forms` and `--sb=roads --only=water`.

## The hover, seen (`src/12zzzzzz_hoverjets.js`)
Colin: "It doesn't look like there's any jet hover going on, it looks like I'm sliding around."
- **Jets**: two under each skate, two under each pod of the board. One shell made in the vertex shader: down to the ground, then out along it, raked back by her speed; in the air a tongue that ends by itself. Pink; over water the spread turns white. One draw. Dust, leaves (off the road) and spray fly outward from where they land.
- **What wheels can't**: off an edge she floats 1.15 s (`HOJ.float`): at 17 m/s she comes down 19 m on, wheels after 9. Hardly any rolling loss. Small bumps never reach her, a slow bob does.
- **The HOVER button** shows what she rides on now: a skate (or board) on wheels, or over jets.
- Debug `JAX.hoverJets`, perf: heights, how long she floats.

## The code
- `src/05zv_boardkit.js`: the things. One skinned mesh a board (1 draw, 4.2k / 4.5k triangles, one picture), a bone per moving part, each built round its own hinge. `brdPose(S, M, q)` sets all of it from one matrix and `q.k` (0 folded, 1 open). True size all the way: no part is scaled or faded. Her paint, print and stickers are laid under the ink of `textures/boards/plates.webp` (`styMine()` if she has a style, else `BDLOOK` by hero).
- `src/05zw_boards.js`: the riding. `rideSet(kind)` swaps the numbers in `BLADES` and puts the old ones back. Every hook wraps a function of the skates and hands straight on while no board is chosen.
- `brdStand(dt)` runs right after the clips (in `grIK`'s place), so the aim layers go over a body that already stands right: hips over the deck, lean from the real change of speed, both soles solved onto the deck, knees take the rest. The clips (`dance_bd_idle`, `dance_bd_push`, out of Colin's library) only give her arms, back and head.
- On a slope or a pipe `brdFit` turns the deck onto the surface's own normal (her body's tilt is a few degrees late) and seats both trucks on it. 07f's stair easing is taken out there: it pushed her up to .6 m into a pipe. The skates went through the same easing and are fixed the same way (debug panel: SKATES ON A CURVE). Their lower sole against where it should be, on the yard's pipe at 11 m/s: straight 59 cm in before, 3 after; aslant 56 before, 5 after (`--only=curve`).
- The hop onto a board has no jet-boot puffs (`bootFx`, `src/04_enemies.js`, unchanged for the normal jump); it throws the hero's own drawn dust (`brdDust`). The thin ring under her in the air is the game's landing marker (`LANDM`), which Colin asked for: it stays on a board too.
- The hero's round ground glow stands down while she rides. The hoverboard's two side strips light the ground right under them instead (`BRDL`); the skateboard has no light.
- The pushing foot follows the skates' own push clock (`S.pushT`), so the foot is down when the speed comes.

## The skate yard (`src/12la_skateyard.js`)
A strip behind the skate park's block (`?sb=skatepark`, the side away from the city hub), the same for every seed. One line through it: run at THE BROKEN ESCALATOR (road plates over half of its steps, its dead motor jerks every few seconds), up 3 m onto its landing, over a 1.5 m gap onto THE CUT PIPE's deck, down in, and back by THE KICKER. Its handrails are rails; the right one is torn off half way. 14 m/s at the first arrow is enough without a push or a jump.
- Where it starts: a lit gate with a painted board, three bolted plates to the first step. A wide painted lane comes in from the park, goes through the gate, and runs on behind the pipe, round, over the kicker and home.
- The floor (`sydFloor`): concrete; one 1024 canvas says where paint lies, the concrete's grain cuts its edges. The art is the carved decal sheet (`DECAL`, place `skateyard`), the props are the street kit's (`STREET`): bench, bin, crates, two lamps. All of it is off the line and goes with NEW SEED.
- Colliders are the park's own (`skpQP`, `skpRamp`, `JK.ramps`, `STATIC`), so skates, boards and feet all use it, and NEW SEED takes it away and builds it again. Looks: two meshes, one material, the boards' painted plates; the floor is a third.
- Each alone: `?sb=showroom&piece=yard-escalator`, `yard-pipe`, `yard-kicker`. Off: `SYD.on = false`.

## Check
`node tools/boards.mjs [--kind=skate|hover] [--char=<id>|all] [--only=push,carve,...] [--shots --out=dir] [--day=NIGHT]`, and `--sb=skatepark --only=park`, `curve` (the skates) or `yard` for a quarter pipe and the yard's line: sole to deck, wheels to ground, lean, off-the-shot angle, rails, the chooser. Boot about 80 s, then a few seconds a scene. All 18 heroes: soles within .4 cm, wheels within .2 cm. On a quarter pipe at 11 m/s: soles 0, wheels within 5 cm for a few frames where the curve starts (mostly 1 to 2); on the yard's pipe, aslant, 7 cm for two frames right under the lip. Run `yard` on its own: after `park` in the same boot she drifts off the line (left over from that scene).

## Where it stands (Dec 24)
Carve = build 3080, tricks = 3098, legs + forms + hover blades = 3134, gun low in a carve + hoverboard keeps its speed + the pad's first flick = 3148. Work stopped here until Colin has tried it.
- Never tried: a real phone or pad, frame time on one, the sounds by ear, a finger on the HOVER button, key V. Looked at in pictures: mostly Cyan, Kuro, Kilo; the gun arm in a carve only with Cyan's pistol at night.
- `tools/boards.mjs` failures that are known: `grabs` on Kuro and Kilo (hand up to 6 cm outside the .17 m limit; Cyan's tail grab sits on it), `legs` on Bunny's nose grab (thigh just over 36 degrees). Anything else is new.
- `water` needs `--sb=roads` and is not in the default set.
- Pictures: `images/feedback/bigpush/boards/` (`legs_fixed_*`, `grabs_fixed`, `forms_*`, `carve_gun_low`).
- Only if Colin asks: a deeper tuck in the flips (`TRXB` is the body's curve, `TRXF` how far the feet come up).

## Not done
- A trick score.
- Other players online see a board rider on skates.
- Grabs: on Kuro, Kilo and a few others the hand stops up to 6 cm short of the board in some grabs (it never bends a joint further to get there). The boots of the ultra suit are not measured on a board.

## Sizes for whoever builds something to ride
Measured in the test browser on flat ground with Cyan, unless it says code or guess.

| | skateboard | hoverboard | blades |
|---|---|---|---|
| speed after 8 s of stick (code cap 42) | 19 m/s | 25.5 | 25.4 |
| turn radius at 10 / 16 m/s, thumb 80 degrees off | 3.4 / 6.5 m | 1.7 / 6.3 m | .4 / 1 m |
| JUMP at that speed: high / long / in the air | 3.9 m / 24 m / 1.2 s | 4.4 / 34 / 1.3 | 3.9 / 32 / 1.2 |

- A trick's own pop at 9 m/s: 1.1 m high, 6 m long (skateboard). Tricks take .42 to .6 s, a grab about .5 s: 1 s in the air = a flip and a grab.
- Pipes: tested on the yard's (radius 2 m, 2.6 m high, 9 m wide). A truly vertical wall only as a `qpSDF` wall (05z `QPV.list`). Flat between two walls: 8 m or more (guess). Flat after a landing: about 10 m (guess).
- Rails: `grRail(points, loop)` (07c), needs `grOn()` (a sandbox sets `GRIND.park`). Caught by a trick or the right-side swipe within 3.2 m sideways, from 3 m below to 2.5 m above her feet; from the ground a trick hops onto one within 2.4 m. Riding by does not catch it. On it 7 to 26 m/s (code). Over 3.5 m between parallel rails (guess).
- Ground: the step reads `skSDF`, its normal is `skGrad`; outside the arena that is `floorBelow` plus the `qpSDF` walls. The pump wants a smooth curve. `brdSlope` (05zw) turns the deck onto a slope only by such a wall, with `JK.ramps`, in the arena or once her body has tilted. CANAL STREET has not been ridden with the boards by this worker.
