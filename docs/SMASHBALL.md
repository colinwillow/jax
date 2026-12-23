# SMASHBALL: the goal moment, the celebrations, the arena

Code: `src/14a_goalkit.js` (the models: asset-kit defs `smGoal`, `smSnake`, `smSeg`, `smVolc`, `smJ*`, `smHead`), `src/14b_goalshow.js` (the show). Both wrap functions of 05y / 05yg; no edit in those files.
The picture the look follows: `images/reference/bigpush/smashball/arena_concept.webp`. Frames: `images/feedback/bigpush/smashball/`.

## A goal, second by second (GSHO)
- 0 s CHOMP: the machine's teeth slam on the ball, .09 s hit pause, lids open, lamps, it chews under the goal sound's swell.
- .52 s BANG (real time, so it meets the boom of `goal_boom`): jaws open, scrap, horns, boards + light lines flash, glass ripples, everybody within 34 m of the goal thrown (their own knock-down flight), short slow motion.
- 2.6 s the scorer's CELEBRATION; the camera swings to the goal and steps back. Set last in the frame (`update` wrap): the normal camera layers would pull the view back to her.
- 2.6 s the scorer DANCES (camera at the face; a tap after .6 s cuts it short), then the old fade + 3-2-1.

## A celebration = a row
`GCEL.id = { n, build(), start(S), tick(S, u, dt), end(S), look(S, u), all: [meshes], tong }`. `S.at(u, l, y)`: u metres out of the goal, l along the line. `all` is drawn once under the floor while loading, so nothing compiles in a goal.
Bits: `gshSpike`, `gshLump`, `gshFan`, `gshRocket` (two pooled meshes, flown on the graphics card, 1 draw each).

## Who scored
The last one of the scoring side to touch the ball in the last 14 s (`gshTouch`, from `arnKick`); else OWN GOAL.

## Switches
Perf ARENA: GOAL SHOW NEW / OLD (reloads), GOAL CELEBRATION (tap = next + play). Debug: `JAX.gshow.fire('volcano', 0)`.

## Pictures fast
`node tools/arnlive.mjs 9560 &` boots the arena once and keeps it; see its header.
