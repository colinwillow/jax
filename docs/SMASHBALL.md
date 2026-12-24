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

## The arena's look (`src/14c_arenalook.js`)

Look only: the walls, the curves, the goals and the breaking pitch play as before. Switch: perf ARENA > ARENA PAINT NEW / OLD (`jax.arenapaint`, reloads).

- **The pitch** is ONE painted plane (`textures/arena/pitch`), 2 triangles; the 24,265 cube tops (48.5k triangles, the speckle) are not drawn. Where a crater is open the plane is cut by a small texture (`arlHoles`), the pooled cubes stand in the hole as before. Close by the shader chips the paint; far away it only reads the picture, so nothing sparkles.
- **The ramp**: `textures/arena/ramp`, three bands (0 pink + hazard, 1 teal + skull, 2 dark + grin), a stretch of about 66 m each; which band goes where: `row` in `arlRamp`.
- **The slackjaws**: `textures/arena/crowd`, 6 people x 3 rows (on the phone / staring / gone mad), one quad each, 1 draw. A goal runs through the stands outwards from that goal; a save or a near miss makes a good half look up for a moment.
- **The boards** (`ARLB`: x, z, foot, width, height, facing, lean): the alley's ads (docs/ADS.md) mixed with twelve painted ones (`textures/arena/react`, 3 x 4 cells). `arlSay('goal' | 'own' | 'save' | 'near')` turns them all; saves and near misses are read off the ball (`arlWatch`).
- **Behind the glass**: a painted skyline, two trams on a viaduct right round, the hot-dog blimp, and behind each goal a fridge and a washing machine in a fist fight who stop and cheer at a goal.
- **The colour of a goal**: `ARLWASH`, one entry per celebration (two colours + how they move); it lands on the pitch at half strength so the ball still reads.
- **The ball** is lit from inside with a cyan outline and lights the paint under it.
- The wall grid only shows within 15 m of the camera and where something hits it.
- New pictures: a 1536-wide .png -> .webp + .ktx2 (`ktx2-encoder`, ETC1S, quality 230, mips), as `tools/adpack.mjs` does it.
- A material patch on something that is already patched must keep the names `prev` and `pk` (00_core FPO), else it replaces the others.

**The camera of a goal** stands on the pitch, just behind her, never further than 43 m from the goal (`S.cu`, `S.cl`); `S.on(u, y, off)` is a point on the line from the mouth to the lens. Celebrations are staged from there, so they fill the picture wherever she stood.

Counted (container, LOW, first goals after a boot): at most 108 draws, 199k triangles, one new shader program, longest frame of game code 22 ms.

## Choosing your goal (`src/14e_goalpick.js`) and the two later celebrations (`src/14d_goalmore.js`)

- **Where**: the garage's foot row has a seventh stop, GOAL. It opens `?sb=arena&go=1&kind=goal`: the arena with nobody in it, the goal going off again and again with what you tap. DONE goes back to the menu. Pad and keys drive it like the other rooms.
- **Two slots**: `COS.eq.goal` and `COS.eq.gdance` (`goal_any` = SURPRISE ME, a different one each time). Saved in `jax.cos`, owned by everybody (rarity stock), sent by `cosNetOut`. They are NOT in `COS.accSlots`: the server does not know their ids, and one unknown id fails the whole loadout save. Before they are sold or saved to an account: add the items on the server first, then the slots there.
- **Whose goal plays**: `gshPick(W)` / `gshDancePick(W)`. W.eq (a loadout from `cosNetIn`) = that player's, W.B = a bot (always the same one for its name), else mine. The arena has no online play yet; whoever adds it passes `eq` in W.
- **A new celebration**: `GCEL.x` (14b's header has the rules), a row in `GPCEL`, a cell in `images/ui/goalthumbs.webp` (3 x 2 cells, 360 x 172). **A new dance**: a row in `GPDANCE` + `models/characters/dance_x.json` (and its key in the line below, which adds it to DANCES).
- **THE BIG LICK**: 30 slabs on a curve (1 draw) + the tip; `path` = where the tip is, second by second. **THE FIST**: one prop, finger bones; the hand turns a quarter about its own fingers to make the thumb.
- **Dances** load only when they come next. `gpkFloor` puts whatever hangs lowest (head, hands, skates) on the floor, through `player.danceY` (read where 10_update places her, so the skates follow); the camera follows her hips.
- **No cars**: the vehicle system and the bike are off in the arena, so nothing there can be thrown yet. `gshThrow` has the lines for it, never run.
- Memory on LOW: the ads and the crowd drop their largest picture (`arlLoad`), and the city's three painted rings are hidden and freed (`arlTrim`, 15 MB, under a quarter percent of the picture from inside; the mech stays). About 124 MB after five goals, target 130.
- Upright she stands left of centre in a celebration (`S.cl` in `gshStart`), because the buttons are on the right.
- At night the pitch gets lighter with distance (`uN` in the pitch's shader), so the far half reads.
