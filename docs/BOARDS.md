# The two boards: hoverboard and skateboard

(Not `docs/BOARD.md`: that is a playing board.) A third way to ride, next to the skates. Colin: "a fold-out hover board that just folds out, you jump on it, and then it folds away when you get off, or a skateboard, same thing, a futuristic skateboard that actually rolls."

Design sheet: `images/reference/bigpush/boards/boards.webp`. See each alone: `?sb=showroom&piece=board-hover`, `?sb=showroom&piece=board-skate`.

## Choosing
- Touch: the blades button works as before. HELD (.4 s) it opens BLADES / HOVER / SKATE.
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
- Pad: from the middle to past .8 in under .12 s and back below half within .26 s. Coming off a held direction, or straight after another flick, the stick must also REST in the middle for 90 ms, so sweeping from left to right in a carve never counts.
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
- **Her body** (`brdStand`): lean up to 53 degrees, hips low and inside, the rear hand down to the ground, the front one (with its gun) up and out; she rises between two edges.

| measured (thumb 60 degrees left, right, left) | before | now |
|---|---|---|
| speed at each change, from 12 m/s | 14, .7, 8.9, 6.7, .7, 13, .3 | 16.7, 17.1, 17.8, 18.5, 19, 19.4, 20 |
| slowest | 0 | 12 |
| turn radius at 3 / 6 / 10 / 15 / 20 m/s | 1.2 / 1.3 / 1.4 / 2.8 / 4.7 m, ending at 0 to 3 m/s | 1.2 / 1.9 / 3.4 / 6 / 9 m, speed kept |

Why it stopped her before: the brake began 110 degrees off her nose, and a thumb going left to right passes that. The hoverboard has the new rule too (now 9 to 12 m/s through the same chain, wide and sliding); the skates are as they were.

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

## Not done
- A trick score.
- Other players online see a board rider on skates.
- Grabs are one grab. The boots of the ultra suit are not measured on a board.
