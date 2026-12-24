# Chamber arms + floor iris (src/05r_arms.js)

Colin's ASSEMBLY CHAMBER sheet (`images/reference/assembly_chamber/sheet_01.webp`): the "ROBOTIC ARMS (VARIATIONS)" row and the platform's
porthole. The chamber's structure, cables, consoles and holograms are the chamber kit (docs/ASSEMBLY_CHAMBER.md, `?sb=chamber`); this part is the
arms and the iris the kit mounts. Test bench: `?sb=armlab` (the SANDBOX list: ARM LAB), `?sb=armlab&row=1` = all six tools in a row.

## Arms
- `RARM.make(kind, { at, yaw, parent, home, cables })` -> arm. kinds: `claw`, `grip3`, `hand`, `drill`, `laser`, `ring` (the sheet's row, left to right).
  `at` = the mount point (under the ceiling ring), the arm hangs down (-Y of the mount); `home` = its rest tip, in the mount's frame.
- One rig per arm: mount > swivel (yaw) > shoulder > elbow > wrist (pitch) > tool (roll) > fingers / bit / beam / ring. Two skinned meshes (body + light
  strips) on one skeleton = 2 draws an arm; every cable of every arm = 1 draw (beziers in the vertex shader).
- IK: analytic (swivel to the target, two-bone solve, the elbow OUT away from the work, the wrist sets the approach). Joints are servos (spring-damper).
- `arm.play([...steps])`, steps: `{ go: 'reach', p, t?, up?, arc?, app? }`, `{ go: 'grip', v }`, `{ go: 'grab', obj }` (parents obj to the tool),
  `{ go: 'place', p, into? }` (reach + let go into `into`), `{ go: 'weld', t, floor? }` (sparks + crackle), `{ go: 'retract' }`, `{ go: 'wait', t }`,
  `{ go: 'call', f }`. `arm.stop()`. No queue = IDLE (scan + small servo twitches). `RARM.reachNow(arm, p)` poses at once.
- Lights: strips breathe; while an arm works a pulse runs down it toward the tool.
- Sound (06 audio): one synth servo whirr for all arms (level = joint speed), a clunk when a move lands, the weld crackle.

## Iris
- `IRIS.make({ at, r, depth, parent })` -> iris (`at` = the floor centre). `iris.drop('crate' | 'barrel', done)`, `iris.open()`, `iris.close()`.
- The floor it sits in needs a HOLE of radius r + .1 and `depth` (2.6 m) of room under it (the shaft, the lift).
- The drop: the rim chase races -> blades swing open -> the lift brings the crate up into the light spill -> blades close round the piston -> the piston
  drops away -> the crate lands on the shut blades -> it becomes a real 05g loot crate (breakable, rolls the crate table) / a live 01 red barrel.

## Perf panel (MISC)
ARMS, ARM STRIPS, ARM CABLES, ARM IDLE, ARM SOUND, ARM SPARKS, ARM SHADOWS, ARM LAB. Debug: `window.JAX.arms`.
Frames: `node tools/armshot.mjs <outdir> <times...>` (env ARMQ, ARMCAM, ARMW / ARMH).

## The arms never go through her (Dec 24, `src/05r2_armclear.js`)
Colin: "The arms sometimes collide through the character's body. It'd be nice to make them go in front of her body."
- **Why they did**: only the arm's target was pushed away (a .62 m cylinder + hand spheres), never its limbs; and it was taken before her gun arm, free arm and feet were posed, so it dodged a pose nobody saw.
- **Now**: capsules measured from her own skin (one per body part, clothes included, three along each weapon) against the arm's own measured widths. `agdSolve` bends the four joints until there is air (5 cm; a working
  tool 1.5 cm), leaning toward her front. It runs on the wanted pose, on the servo's pose, and once more after she is posed (`agdSafe`, end of the pose chain in `titleRender` / `heroTitlePose`).
- **Switch**: debug panel, MISC: `ARMS CLEAR OF HER` (`jax.armclear`). Not covered: the ride on the CHOOSE YOUR RIDE page, the arms against each other, the hanging cables.
- **Check**: `tools/armhero.mjs` steps 60 s per hero and counts the frames with a point of her real skin or weapon inside a real part of an arm.
  Before: every one of the 18 heroes had some, 1 to 89 of 900 (Mammoth 89, Fuse 55). After: 0 of 900 for all 18.
