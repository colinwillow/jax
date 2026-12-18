# THE BOARD (src/12q_board.js, ?sb=board)

This is a playing board for the domination / takeover / ivy / robot-and-hive building loop. Colin's brief: the cube's "giant grid and just primitive
lines ... looks kind of cheap and low quality"; think of a fun-looking TOWER DEFENSE game with a random landscape.

## What it is

- **The land** is one seeded terrain (`?seed=N`). Perf MISC **BOARD: NEW BOARD** rolls the next seed.
  - A paved **plaza** with a focal point: **THE SPIRE**, a tapering tower with a turning neon ring and a beacon.
  - Paved **paths** with neon edges, and **rough ground** between them.
  - Two **rises**, at 0.5 m and 1 m: the step-up walks them.
  - A 2.5 m **ledge** (a cliff) with a ramp.
  - A **canal** across the south: fake-reflection water with kerb walls and two fords.
  - **Cover props**: barriers, crates, neon-capped pillars, rocks.
  - Composed in three depths: the props up close, the board, then the horizon cards (00c) and 12m's clouds overhead. Readable at night.
- **Build spots** are **hexagonal plates** set into the ground, in clusters: the plaza ring, the rises, the ledge, the rough ground, by the canal and by
  the spawn. Each glows faintly in its owner's colour (neutral cyan / yours / the enemy's), with a soft light pool around it.
- **Takeover:** an owned plate paints the ground around it with 12n NATURE vs MACHINE's organic ground (`nvmGroundMat`), driven by a 2 m weight grid
  easing toward the plate's side. NGRASS blades grow where nature holds. You are NATURE unless 12n's TERRITORY SIDES switch says MACHINE.
- **Enemies:** none by default. Perf **BOARD: +ENEMY** spawns a golem 14 m ahead; **CLAIM THE NEAREST PLATE** cycles a plate's owner.

## The plate API (for the helper robot's build balls)

```js
boardPlates()            // every plate: { id, x, y, z, center: Vector3, owner: -1 | 0 (you) | 1 (enemy) }
boardPlateAt(x, z)       // the plate under a world point (within 1.7 m of its centre), else null -> { id, center: Vector3 (its top), owner }
boardClaim(id, team)     // set the owner (-1 = free); paints the ground round it, sparks + a sound -> { id, center, owner }
```

The debug object `JAX.board` exposes the same three, plus `h(x, z)` (the terrain height), `stat()` and `build(row)`.

## As a piece of the hex-plot world (docs/HEX_WORLD.md)

The builder reads one **row**, and everything it makes comes from that row:

```js
{ kind: 'board', seed: 7, center: [x, z] /* world m */, half: 64 /* m: the square it fills */ }
```

`?sb=board` builds one row at its default spot. Not done yet:
- a hex footprint with edges blended into the neighbouring plots (today it fills a square, and the terrain fades out past `half`);
- running two boards at once, because the state is still one `BRD` object.

Both are next steps, to agree with the city worker's registry.
