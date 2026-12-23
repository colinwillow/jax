# BIG LUG, the walker

A 4.7 m walker with an open tub on top. She rides it. `?sb=mech` = a pad with things to smash; the showroom has it under VEHICLES.
The old suit (`12p_mech`) is untouched: perf MISC, **MECH WALKER: BIG LUG / THE OLD SUIT** (`jax.walker`) picks which one is placed next (city start, workshop, the SPAWN row).

## Why this shape
Three design sheets, `images/reference/bigpush/mech/`. Each was turned into a black shape seen from behind at 130 px, the size it has on the phone:
- **A, the gorilla (built).** A wide wedge on short legs, two exhaust stacks like horns with her head between them, one fat gun arm and one clawed arm. It still reads in black: which arm is which, which way it goes.
- **B, the bird.** Thin legs with backward knees. The body is good, but the legs become two-pixel sticks. Kept for a fast scout walker.
- **C, the bouncer.** A round-shouldered boxer. Friendly, but in black it could be any toy robot. Kept for a rival or a shop guard.

## The files
| file | what |
|---|---|
| `src/12zzx_lugkit.js` | the model (71 bones, one skinned mesh), its paint, the crate, the fold, the pose. Also runs in the viewer |
| `src/12zzx_lugwalk.js` | the walk: feet, hips, weight, jump, stomp. Knows only a floor. No input, no sound |
| `src/12zzx_lug.js` | the game: boarding, controls, fight, damage, camera, sandbox, showroom |

The marks on our own paint: a carved skull (`images/lug/skull.webp`, cut from `style_guide/sheets/carved_icons.webp`) on the gun shoulder and the crate. No crowns.

## Controls
What she does on foot, in the big version.
| | touch | pad |
|---|---|---|
| walk / heavy run | left stick / held at its edge | left stick / L3 held |
| rotary gun | push the right side, FIRE | RT |
| claw: grab, then throw. Nothing in reach = it tears up a slab. Something its own size = a haymaker | flick | X |
| stomp (in the air: comes down hard) | swipe down | R3 |
| shoulder charge, through walls | dodge flick on the left | L3 tap |
| jump, held = jets | tap, hold | A |
| in / out | hold at it / EXIT | Y |

## The walk
- **A planted foot is a place in the world.** Nothing moves it until it lifts, so it cannot slide. The hips ride over it.
- One clock runs both legs. Time down against time up makes it a walk (2.5 m/s, 1.75 steps a second) or a run (5.8 m/s, 2.6 steps, both feet off the ground 15 % of the time).
- The hips are a weight on a spring: each landing pushes them down. Body, arms and head hang behind on their own springs.
- Each foot looks at five to seven points of ground: a slope tilts it, a step lifts it, an edge leaves it level.
- A foot that would stand on an edge only looks a little further on or back for more ground under its sole.
- A leg that would come up short pulls the hips down first, then makes the other leg hurry.

`node tools/mech/walk.mjs` drives 20 cases through the real skeleton and reads the bones (2 s, no browser): slip, leg length, how deep a sole goes in, and it fails on each. Dec 23: slip at most 0.9 cm (walking backwards), 0 in most cases; soles 2 to 4 cm in (that is the ground giving); an overhang of up to 21 cm is left on rubble and going down stairs. `node tools/mech.mjs <dir> slip` does it in the game on the sandbox's own stairs and rubble.

## Damage
900 points; what was meant for her costs 22 for one. From 88 % plates fly off (18 of them, each its own bone). 50 % the claw arm hangs dead. 30 % it limps, the lights flicker. 0 = it goes down on its knees, throws her clear, burns. In the city and the sandbox a new crate stands there 15 s later.

## For the supers
```js
const Q = JAX.lug.call({ at, yaw, style, foe, ride: true, secs: 20, onReady: Q => {}, onEnd: why => {} });
```
The crate falls out of the sky, bursts, the walker unfolds (1.5 x speed) and picks her up. `onReady` = she has the sticks. After `secs` it lets her out, folds up and leaves on its jets; `onEnd('home')` or `onEnd('wreck')`. Everything is optional; `style` is a player style (`{ a, b, p, st }`), left out = hers.

## Tools
- `node tools/mech/view.mjs shots.json out.png [cols]`: pictures without the game, 8 s. `walk: [[seconds, wish]]` drives the gait first.
- `node tools/mech.mjs <dir> unfold,ride,slip,fight,break,looks,cost,real`: one boot, all of it. `repl` = one boot, many questions (cmd.js in, ans.txt out).

## Cost (LOW, headless, 390 x 664)
2 draws and about 42,000 triangles more in the frame (shadow pass included), .2 ms of our own code a frame. Near model 20,300 triangles, far 6,700 (from 20 m). Nothing loads at boot; the crate is light, the body is made when she comes within 22 m (about 115 ms once, headless).

## Critique, round by round
1. Viewer: sway too small from behind; landing too soft; she sat too low. Sway raised, the rest checked in the game.
2. Game: **the body was missing during the whole unfold** (bones NaN before the first tick); a barrel stopped a charge dead; the slab was a grey lump. All fixed.
3. Game: soles 34 cm inside blocks when running over rubble, and the test did not see it because it skipped uneven ground; cars offered GET IN while she was in the walker; R3 only worked as a very short tap. All fixed.

## Open
- Never felt on a phone or with a real pad: the numbers (speeds, camera distance, damage) are starting values. Perf MISC has steps for them.
- LB still throws her own grenade from the seat.
- Robots go for her as before; none of them has a move of its own against the walker, and bots do not ride it.
- Online, other players do not see the walker.
- The paint shop has no page for it: it wears her saved style. The sandbox's STYLE button shows six looks.
- The body could be built over several frames if the one hitch shows on the phone.
