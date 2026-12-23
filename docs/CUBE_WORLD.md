# THE CUBE WORLD: one edge, two worlds

`?sb=cubetrack` · `src/12zzu_cubeworld.js` (own file; it wraps `12zzt_cubetrack.js`, it never edits it) · frames: `images/feedback/cubeworld/`

**What it is.** Every side of the cube is to be its own world on one thick, cracked shell round the black hole. Built: side 1 = the rainy neon CITY, side 2 = the red-leaved COUNTRY, and the edge between them. Sides 3 and 4 are only bare shell, broken pieces and the test's own road.

**The two reveals.**
- City to country: a wet street under one great ad screen, the road cracked and glowing at the crest, then red trees on both sides, the waterfall on the black cliff, the stone arch at the far end.
- Country to city: the BLINKLESS eye comes up over the edge between two leaning towers with a root grown over them; under it the street opens, with the SPIRE astride its far end.

**How it is drawn.** Everything is modelled flat, in the strip's own metres (`x` across, `y` up, `z` = `s` along), and bent onto the cube in the vertex shader (`cwPos` = `ctMap`). Light and fog are worked out in the flat frame, so each side has its own right light at all four hours. `cwRigid` turns something modelled straight (the gate, the spire) into strip metres which come out straight again. Leaves are rigid per plant: only the foot is bent.

| part | what | from |
|---|---|---|
| `cwCity` | 20 fronts (`STF.plan`), pavement things, wires, lanterns; plain lit blocks behind; the spire | 12zb_front, 12z_street |
| `cwGate` | two towers + a two-sided screen at s = 130 | 12zd_boards |
| `cwSpill` | pipes, cables, a lamp, a vending machine, crates over the edge into the country | street kit |
| `cwRoots`, `cwOldTree` | the 40 m tree at (-20, 154), its roots over the edge into the city, one up the gate | 12zr_trackassets |
| `cwHills`, `cwLeaves` | cliffs, waterfall, arch, pools; maples, grass, ferns | 12zr maples; own rock |
| `cwLandBuild`, `cwShellBuild` | ground cut along the cracks (`CWK`), walls down through the shell, underside, flanks | one material, `cwGMat` |
| `cwRoadBuild` | the road on these two sides: tarmac, paint, kerbs, wet reflections, the glowing cracks at the crest | `cwGMat` |

**Change a thing.** A crack: a line in `CWK` (`[x, s, half width]`). A tree: `T` / `up` in `cwLeaves`. A rock: a `cwRock` line in `cwHills`. The screen: `CWG`. How far the country eats into the city: `cwCo`.

**Solid.** Ground = `cwGround` (no ground in a crack: you fall into the hole). Fronts, blocks, gate legs = `CW.box`; trunks, lamps = `CW.cir`; cliffs = `CW.ell`; all pushed by `cwPen`. The pink barrier walls are gone on these two sides: the kerb can be crossed. The driving code and the line of the road are untouched.

**Cost.** One near and one cheap index range per piece of street; five near trees, the rest cheap; grass within 60 m.

**Switches** (perf panel, VEHICLES/ROADS): CUBE WORLD ON/OFF (reloads; OFF = the plain test), CUBE WORLD CRACK LIGHT.

**Check.** `node tools/cubeworld.mjs <dir>` (`PORT=1`, `TIMES=NIGHT,DAY,EVENING,DREAM`, `V=120:1,172:-1`, `WIDE=1`); laps: `node tools/cubetrack.mjs <dir> sim`.
