# WORLD 1 KIT -- building it like Lego (Colin, Dec 19 2026)

References: images/reference/world1/ -- IDEAS, not literal targets (Colin: "it wasn't supposed to be a literal representation, more of an idea"). Take the structure, the mechanics and the vibe; don't copy the picture's details or its added extras.
- sector01_module_colin.jpg -- Sector 01, the bottom face (purple neon city slab, cube, sphere, core, exit saucer)
- cube_level_two_faces_colin.jpg -- the level is a CUBE: Sector 01 = bottom face, Sector 02 = the side wall (gravity inward), joined by a 90 deg gravity seam
- sector02_side_wall_colin.jpg -- Sector 02, the orange side wall: gears, kinetic lift, ore barrier, wall-anchored sphere + cube, slingshot exit
- propeller_world_four_blades_colin.jpg -- a later world: 4 blades (purple / orange / green / gold) round a central interlocking hub
- world1_concept_colin.jpg -- the first concept

## His words
"We're building Legos." Pieces -> sub-assemblies -> structures -> sub-section -> section -> level -> (maybe) several levels.
Every piece gets the detail it needs to be BEAUTIFUL and DYNAMIC: buttons work, things transform, fold out, spin, morph.
Voxel-ish, but NOT box modelling: only what should break is breakable blocks; everything else gets real shapes.
Synthwave neon cyberpunk WITH detail. Mario Galaxy level design is the core principle. Everything is measured to her moves (docs/MOVE_TABLE.md).
The Steve Jobs rule: the inside of every piece is finished too -- undersides, backs, interiors, joints. Nothing is a hidden mess.
Priorities: (1) the visual, (2) the dynamics / logic: how everything moves, spins, transforms, opens.

## The hierarchy (every level is a pure builder of a placement table, ids stable, `lod` param, budget measured)
1. PART -- one small thing (a window unit, a neon strip, a gear, a railing, a vent, a lamp head).
2. SUB-ASSEMBLY -- parts snapped together (a facade bay, a balcony, a gear train, a rooftop unit).
3. STRUCTURE -- a whole thing (a building, the core tower, the cube, the exit saucer).
4. SUB-SECTION -- a city block / a face region with its structures + props + one beat.
5. SECTION -- a sector (Sector 01 = the bottom face).
6. LEVEL -- the sectors joined (the cube level: bottom face -> side wall -> ...).
7. WORLD -- levels joined (later: the propeller world).

Snap rules: a shared grid (2 m major / 0.5 m minor), sockets named on each piece (top, side, pin), quarter turns only (colliders are axis-aligned), one master material per family per sector palette (purple stone, neon pink, neon cyan, orange ore, gold, dark metal), variation inside a family.

## The quality bar for every piece (a piece is DONE only when all hold)
- Reads as the IDEA of the reference (frame pair shipped for comparison), not a literal copy.
- Silhouette breaks; no clean box edge (bevel minimum); big / medium / small detail.
- Hand-painted texture on every surface (shared atlases, no flat colour).
- Alive: at least one composed motion (spin, pulse, fold, flicker) -- motion placed, not sprayed.
- Reacts: hits / blasts reach it (spark, ring, light, sound); breakable only if it SHOULD break.
- Night: reads at night through its own glows (no glow balls / discs).
- Inside + underside + back finished (the Jobs rule).
- Sized from the move table; collision on its real shape; affordance tags.
- Budget: draws / tris / programs measured in its sandbox, inside its line in docs/BUDGET.md; shares materials (0 new programs in play); a far LOD.

## SECTOR 01 -- the 10-part plan (who owns it)
| # | Part | Owner (session) |
|---|---|---|
| 1 | Slab + street kit: roads, sidewalks, kerbs, crosswalks, neon lane lines, the slab edge + finished underside (struts, lights, thrusters) | layout worker |
| 2 | Building kit: purple voxel-stone buildings from parts (window bays lit cyan / pink, neon strips, balconies, fire escapes, rooftop units, antennas, signs, doors) -> 4-6 building types | NEW: building kit |
| 3 | Breakables: the orange brick barriers + blasted building corners as real breakable blocks, debris, fire, scorch | NEW: breakables + props |
| 4 | Street props: lamps, barrels, crates, holo panels, rubble, cables | NEW: breakables + props |
| 5 | Start pad: hex pad, holo panels, edge lights, thrusters underneath | pads worker |
| 6 | Gravity cube: carved panels, pink neon circuits, orbit rings, its node | cube worker |
| 7 | Gravity sphere: stepped voxel ball, cyan seams, buildings + greenery, docking ports, its node | sphere worker |
| 8 | Puzzle core tower: stepped tower, neon bands, screens, beams | core worker |
| 9 | Exit saucer: floating platform, thrusters, ring beam, launch | pads worker |
| 10 | ~~Backdrop~~ CUT by Colin: the nebula / asteroids were extras the image added | -- |

Order inside each: parts sheet first (sandbox shows every part on a shelf), then sub-assemblies, then the structure, then it goes into the sector. The layout worker composes the sector from them.

## Later (not now): Sector 02 the orange side wall (gears, kinetic lift, ore barrier, slingshot), the 90 deg gravity seam, the propeller world.
