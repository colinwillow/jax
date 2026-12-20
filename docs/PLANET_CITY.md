# PLANET CITY -- the plan (Colin's go, Dec 20 2026)

The city becomes real BALL PLANETS: walk all the way round, fly a ship high enough to see a whole one, fly to the next (each planet a district / zone
to conquer, plant or clear). Real, not faked. Built in stages, each in its own sandbox first; nothing here touches the story city or World 1.

## Stage 1 -- the TEST PLANET (`?sb=planet`, src/12u_planet.js)
One planet in empty space: a cube-sphere ball, radius **250 m** (perf MISC: PLANET RADIUS 150 / 250 / 400, reload), real gravity to its centre,
a street grid on every face, test buildings standing radially, made of breakable blocks; a far version; a FLY OUT button.

### The face / seam scheme
- **CUBE-SPHERE**: 6 faces of a cube, each an N x N grid, projected onto the ball with the EQUI-ANGULAR map (a face coordinate u in [-1, 1] -> tan(u * pi/4)
  before normalising), so grid cells are near-equal in size (the plain normalise squeezes the middle of a face 2x vs its corners).
- One GRID for the whole planet: face f, cell (i, j). The same N on every face, so grid lines MEET at every seam (cell i on one face's edge = cell i on its
  neighbour's); a street crossing a seam continues, with a bend where the faces turn (that bend is what we look at in stage 1).
- The 8 cube corners are where 3 faces meet (3 streets meet at a corner instead of 4): each corner gets a round plaza, not a crossing.
- Sizes at R 250: a face's edge is pi/2 x 250 = 393 m of arc; N = 48 cells of ~8.2 m. City blocks = 3 x 3 cells (~25 m) with 1-cell (~8 m) streets: 12 x 12 blocks
  a face. Once round the planet = 1571 m (~3.9 min running, 58 s on skates).

### Gravity, her moves, the camera
- The planet is ONE body of the existing orbit gravity (00b GF.orb: a rounded box with r = h = R IS a sphere): up = away from the centre everywhere, her frame
  turns with her (parallel transport -- momentum, heading, camera carried), so there are NO seams in the gravity at all: the faces are only a drawing scheme.
  Jump, double jump, slide, wall run, jetpack and grenades already run in her local frame on the cube / sphere worlds (World 1 proved 6 m and 40 m balls).
- Her floor = the ball (the body's own surface, analytic: no collision mesh for the ground). Buildings give their colliders in HER frame (00b GF.lcols).

### The city on it
- Streets / pavements / lots are the SKIN (one merged mesh per face, painted from the kit atlas: road, kerb, lot) + pink / cyan neon lane lines (one mesh per face).
- BUILDINGS (stage 1: a handful of test towers on a few faces + across one seam): blocks of 1 m in each building's OWN tangent frame (stood radially on its lot).
  The game's block systems (01 cells, 02b voxels) are world-axis grids: on a ball they only stand upright at the 6 face centres, so a planet's blocks need their
  own frames. All buildings' blocks = ONE instanced mesh (+ one lit-window mesh); only blocks with an exposed face are drawn; a hit / blast carves blocks out
  (the game's debris + sparks), the newly exposed ones appear. Colliders: per building, column runs of blocks -> boxes in her frame (only buildings near her).

### Streaming (stage 2+: what the city grid becomes)
- A planet's city is the face grid: a CHUNK = a block of cells on one face (e.g. 6 x 6 cells ~ 50 m). Chunks stream by great-circle distance from her (not x / z
  distance), each chunk's buildings built in its own tangent frame. Faces behind the planet are never drawn (the ball hides them: a dot-product cull).
- LOD rings: near chunks full blocks; mid = merged building shells; far side of the ball = the face skins only; from ~1 km out = the IMPOSTOR (a coarse ball +
  building boxes, ~5k tris, 2 draws).

### Stage 2 -- enemies and vehicles in local up (what it will take)
- Ground enemies (spiders, golems, walkers) step and steer on x / z with world +Y: each needs its own frame (position -> up = radial; steering in the tangent
  plane; its pose built from up + heading). One shared helper (planetFrame(p) -> up, tangent basis) + a pass over each enemy type's move code.
- Flyers / wasps: hover heights become radial altitudes; their nav targets project onto the tangent plane.
- Vehicles: the bike / truck / jet run on world +Y and a flat ground height: they need the same frame (the ground = the ball under them; their tilt from up).
- Projectiles / debris: gravity toward the centre (one call in each integrator: gravUp(p)).
- The SHIP (stage 3): leaves the planet's reach (the body's R), flies in space, the next planet captures it (the same orbit hand-off as the World 1 cube).

## Budget (stage 1 target): ~150 draws on the ground, 0 programs compiled in play (its block material warmed at load); reported on the ground, at a seam,
halfway up and from orbit: draws, tris, frame ms.
