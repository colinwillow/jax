# THE CUBE WORLD: one edge, two worlds

`?sb=cubetrack` · `src/12zzu_cubeworld.js` (the place) + `src/12zzv_cubelife.js` (what moves in it) (own files; they wrap `12zzt_cubetrack.js`, never edit it) · frames: `images/feedback/cubeworld/`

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
| the opening under the spire | signals + a dead-end board on a wire; beyond them the next world's moon and a far skyline (in the sky, `CWSTORM`) | `cwCity`, `cwBuild` |
| the two arches | the high one at s = 153 stands in the gate's opening from far down the street, with a fall beside the road; the great one spans the road at s = 188 so the country fills the upper half from the crest; `cwRock` = flat faces + stepped layers | `cwHills` |
| side 3 | broken plates, `cwShellBuild` | no colliders: the test's walls still hold her on the road there |
| `cwRainMesh`, `cwLeafMesh`, `cwSteam` | rain over the city only (ends at the edge), leaves in the country's air that the car throws up, steam from five grates | 12zzv, all in shaders |
| `CWJ` | 18 slackjaws: six under the ad, five round the BLINKLESS side, the rest at the vending machines | 12z_martjaws' way |
| the sky | a storm over the city that clears toward the country (`CWSTORM`, added to the test's own sky); its far city is dimmed (`CWDIM`) | patched in `cwBuild` |
| `cwRoadBuild` | the road on these two sides: tarmac, paint, kerbs, wet reflections, the glowing cracks at the crest | `cwGMat` |

**Change a thing.** A crack: a line in `CWK` (`[x, s, half width]`). A tree: `T` / `up` in `cwLeaves`. A rock: a `cwRock` line in `cwHills`. The screen: `CWG`. How far the country eats into the city: `cwCo`.

**Slackjaws.** Spots: `CWJ.at`, what they stare at: `CWJT`. They stand at strip places and are moved one lap on when the car is (the strip is endless). Cars, shots and blasts throw them; `cwPen` keeps them out of my walls.

**The bend.** The test bends every ordinary shader by itself; mine are marked `CTFLAT` because they already do it. A new mesh with `cwPos` must be in the group before that mark is set in `cwBuild`.

**Solid.** Ground = `cwGround` (no ground in a crack: you fall into the hole). Fronts, blocks, gate legs = `CW.box`; trunks, lamps = `CW.cir`; cliffs = `CW.ell`; all pushed by `cwPen`. The pink barrier walls are gone on these two sides: the kerb can be crossed. The driving code and the line of the road are untouched.

**Cost.** One near and one cheap index range per piece of street; five near trees, the rest cheap; grass within 60 m.

**Switches** (perf panel, VEHICLES/ROADS): CUBE WORLD ON/OFF (reloads; OFF = the plain test), CUBE WORLD CRACK LIGHT, RAIN, LEAVES IN THE AIR, SLACKJAWS.

CUBE EDGE CAMERA SEES MORE (x1 by default, kept in `jax.cubeover`; OFF = the camera before 2814). `ctWhole` slides the eye back along its own line of sight until the whole car is in the picture.

**Check.** `node tools/cubeworld.mjs <dir>` (`PORT=1`, `TIMES=NIGHT,DAY,EVENING,DREAM`, `V=120:1,172:-1`, `WIDE=1`); laps: `node tools/cubetrack.mjs <dir> sim`.

**A fall.** The hole takes the car, then the shared teleporter (`carRescue`, 12zzz_teleport, only its second half) builds it at the last checkpoint with her in it (`ctFallTick`). The hero car's own "fell 40 m" rule rests meanwhile (`CT.park`).

Since BUILDNO a fall with her in the car blows it up in the air at once and it folds out at the last checkpoint (12zzz_selfdestruct wraps `ctFallStart`; docs/FUN_TRACK.md). The teleporter text above is the OLD HELPER switch and the empty car.
