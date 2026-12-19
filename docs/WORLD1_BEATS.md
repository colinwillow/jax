# WORLD 1 -- beat chart (draft for Colin to mark up)

Colin, Dec 19 2026: the game is "a dial tone" -- one steady beat of fighting, enemies that feel infinite, no downtime, no
goal. The fix is structure: contained, hand-built worlds (Mario Galaxy), each a chain of varied BEATS, built one at a time
and refined until fun, then the next one built to be completely different. The procedural city stays as free roam and
multiplayer; it is not the main loop. Nothing here is built until he marks it up.

## The shape of the game
- HUB: the Construct. Pick a world from there.
- A WORLD: one contained, hand-built level, ~8-12 min, ONE goal: reach the world's CORE and pull it out.
- REWARD: pulling a core brings that piece of the city BACK TO NATURE (it turns green, trees grow, sunlight breaks
  through the clouds -- the 12m_nature look), and the next world unlocks. Progress you can see.
- Story stays light (first five minutes are play): the machines run the city as a simulation; she jacks in to pull the
  cores out, one world at a time.

## Beat types (all from systems we have)
| beat | what it is | built from |
|---|---|---|
| FIGHT | a set group of enemies with a clear END: quiet, music drops, a chime, a reward. No respawns. | ENC (encounter system, 04e) |
| TRAVERSE | getting somewhere: wall runs, grapple, skate lines, jumps, chevron walls | movement kit, tiles |
| PUZZLE | hack a terminal, follow cables and shoot junctions, grow a plant bridge, move blocks | hives' cables, plant bomb, blocks |
| RIDE | a bike chase, the truck, an XO mech rampage | vehicles |
| CALM | a view, a secret, an NPC bubble, a pickup | composition, loot |
| BOSS | a set-piece enemy with a trick | octo, boss robot |

**Rhythm rules:** never two FIGHTs back to back; a CALM after every FIGHT; fights grow through the level; one new idea per
world (World 1's is the cables).

## World 1: "First jack-in" (~10 min)
| # | beat | min | what happens | done when |
|---|---|---|---|---|
| 0 | DROP IN | 0:30 | Skydive out of the hub portal through clouds (conSkyDive), land in a quiet plaza. One voice line from the operator (not her name). A SIGNAL marker appears on the HUD. | she lands, the marker shows |
| 1 | CALM | 1:00 | Walk toward the signal. The path teaches by doing: a gap to jump, a chevron wall to run up. No enemies. | she reaches the plaza edge |
| 2 | FIGHT (small) | 1:00 | 6 spiders come out of a drain. When the last dies: silence, a chime, a crate pops (grenades). | ENC cleared |
| 3 | TRAVERSE | 1:30 | A broken tower: wall-run, grapple point, a ledge line up. From the top she SEES the signal: a sealed door across the rooftops. | she reaches the top |
| 4 | PUZZLE | 1:30 | The door has 3 power cables running to it across walls and rooftops. Follow each cable, shoot its junction box (one is behind glass, one needs the grapple, one under a ramp). | 3 boxes dead, door opens |
| 5 | FIGHT (bigger) | 1:30 | Behind the door a yard with a HIVE: flyers + spiders. Kill the hive and its swarm dies with it. | hive dead, ENC cleared |
| 6 | RIDE | 1:30 | A flyer grabs the core and runs. A bike is parked in the yard: chase it across rooftops and kit jumps; shoot it down at the end. | the flyer drops the core onto a floating platform |
| 7 | CALM | 0:45 | A view of the next world on the horizon; a secret plant-bomb spot (an optional tree). | she walks on |
| 8 | BOSS | 1:30 | The OCTOPUS on floating platforms guards the core: it throws barrels; shoot the holding tentacle, drop barrels on it, tear off all 6. | the octo crashes |
| 9 | OUT | 0:30 | Grab the core (held up + the jingle), beam out to the hub. The world turns green; World 2 unlocks. | back in the hub |

## His concept (Dec 19): images/reference/world1/world1_concept_colin.jpg
- SIZES (his, Dec 19): the concept's 100 m is a sketch, probably far too small for a jetpack + wall runs; the game should feel
  LARGE (mini planets). Every size and distance is set from OUR measured move table (docs/MOVE_TABLE.md), not the image.
- MODULE SECTOR 01: one floating city block slab in space (voxel asteroids, a purple nebula, a grid below).
  Contained: the edges are the level's edge.
- START / ENTRY: a lit hex landing pad off one corner (the drop-in lands here).
- The block: 4-6 storey voxel buildings (purple stone, cyan windows, pink neon trim), streets with a crosswalk, a raised
  broken bridge, breakable orange BRICK WALLS that block routes (blast through), barrels, small fires, a spider robot on a roof.
- PUZZLE CORE: a stepped tower at the centre with glowing panels. BEAMS link it to two floating sub-worlds above the block:
  a GRAVITY CUBE (pink, rings) and a GRAVITY SPHERE (voxel ball with buildings and plants on it).
- EXIT: a floating launch pad with a cyan beam: "launch to sector 02".

### How the beats map onto it (revised)
- 0 DROP IN -> the START pad. 1 CALM -> the first street off the pad. 2 SMALL FIGHT -> the first crossroads.
- 3 TRAVERSE -> up a building, across the broken bridge, through a brick wall.
- 4 PUZZLE -> the PUZZLE CORE is dead; its 2 beams are off. Light each beam by reaching its sub-world:
  the GRAVITY CUBE (walk all its faces, find its power node) and the GRAVITY SPHERE (run around it, find its node).
  Getting up there = a launch pad / grapple off the tower. Each node lit = its beam reconnects to the core.
- 5 BIGGER FIGHT -> both beams on, the core's base opens: the hive defends it.
- 6-8 -> the core is the CORE: it lifts free; the octo boss takes it to the EXIT pad's platform; beat it there.
- 9 OUT -> carry the core onto the EXIT launch pad -> launch to sector 02.
- The RIDE beat: a short chase round the slab's outer ring road, or a later sector (at 24 m/s the bike crosses even the 480 m slab in ~20 s; see the sizes below).

## World 1 sizes -- from the move table (docs/MOVE_TABLE.md), for Colin to approve before the blockout
Each number names the move it is sized against and how far it is past the easier moves. (Measured: run 6.8 m/s, sprint 10.2, jump 5.7 m
long / 2.2 m high, sprint double jump 10.6 m long / 5.1 m high, wall run up 9.6 m (run) / 11 m (sprint) / 14.7 m (jump + double jump into
it), roof reach 10-12 m, jetpack 46 m up / 59 m across, skates 27 m/s, bike 24 m/s. No grapple exists.)

| what | size | sized against | margin over the easier moves |
|---|---|---|---|
| THE SLAB | **480 m x 480 m** (the concept's 100 m x 4.8) | edge to edge on foot: **71 s running, 47 s sprinting** (the 45-90 s goal) | skates 20 s, bike 21 s: wheels are the shortcut, not the norm |
| city blocks | ~95 m, 4 x 4 of them | a block's face on foot: 14 s running | big enough to hold several buildings + alleys |
| STREETS | **18 m** (12 m road + 3 m walks) | wider than a sprint double jump (10.6 m): roof to roof across a street needs the jetpack (59 m) or a ramp | +7.4 m past the double jump; the jetpack clears it 3x |
| the BOULEVARD (the first street + the crossroads) | **24 m** | room for a 6-spider fight: the ENC area r 20 m fits the crossroads | |
| ALLEY, a jump | **5 m** | a running jump (5.7 m) | standing jump (4.1 m) fails by 0.9 m: teaches "run at it" |
| ALLEY, a double jump | **9 m** | a run double jump (10.0 m) | a sprint single jump (6.3 m) fails by 2.7 m |
| GAP, the jetpack | **25-35 m** | the jetpack (59 m across) | the best jump (sprint double jump 10.6 m) fails by 14+ m; a skate double jump (42 m) clears it only with a run-up street |
| LOW buildings | **8-9 m** | one wall run from a run (9.6 m, roof reach 10 m) | a walk-in run (3.8 m) and a double jump (5.1 m) fail |
| MID buildings | **12 m** | a sprint wall run + the jump tap at the lip (roof reach 12 m) | a plain run's wall run reaches 10 m: fails by 2 m |
| TALL buildings | **20-24 m**, a setback ledge at ~10 m | a CHAIN: wall run to the ledge, a second wall run to the roof | 6-9 m past the best single climb (14.7 m); the jetpack (46 m) also does it |
| the PUZZLE CORE tower | **60 m**, ledges every ~10 m | a chain of 5-6 wall runs up its faces (the traversal beat) | 14 m above a jetpack hop from the street (46 m); from a 24 m roof the jetpack reaches 70 m: the top is still the designed climb |
| GRAVITY CUBE | **48 m** a side, its underside **95 m** above the slab | reached by a LAUNCH PAD on the tower top (the skate park's pad, 12l: it throws her onto a target top) | 49 m above the jetpack from the street, 25 m above the jetpack from the tallest roof; 35 m above the tower's own top, so the pad is the way |
| GRAVITY SPHERE | **radius 40 m** (once round: 251 m, 37 s running), its underside **120 m** above the slab | a second launch pad (from the cube, or the tower) | 50 m above anything the jetpack reaches; the jetpack from the tower top (60 + 46 = 106 m) still falls 14 m short |
| cube <-> sphere | **~110 m** apart, both ~150 m in from the tower | too far for the jetpack (59 m): the beams / a pad link them | |
| START PAD | a 30 m hex pad off one corner, a 20 m bridge to the slab | the drop-in lands here (a skydive) | |
| the calm first street (beat 1) | **120 m** to the crossroads | 18 s running, ~45 s walking: the calm beat's minute with the 5 m jump-alley and a 9 m wall to run up on the way | |
| EXIT PAD | at the far corner, **30 m** off the slab's edge (or 3 floating steps 9 m apart) | the jetpack (59 m) -- or the steps, each a double jump (10.0 m) | a sprint single jump (6.3 m) fails each step by 2.7 m |
| SECTOR 02 above it (the stack) | its underside **~220 m** above Sector 01's slab | only the EXIT pad's launch gets there | 114 m past the highest anything reaches (the tower top + a full jetpack, 106 m), and above the sphere's top (200 m), so the sphere never touches it |
| start -> exit | ~680 m straight, ~800 m by the streets | ~2 min sprinting with nothing in the way: the whole level is ~10 min with the beats | |

Notes for Colin:
- **No grapple** exists in the game. The plan above routes round it (launch pads, wall-run chains, the jetpack). A grapple would be its own build.
- The RIDE beat: at 24 m/s the bike crosses the slab in ~20 s -- a short chase round the outer ring road, or (as drafted) a later sector.
- Gravity on the cube / sphere: the game has it (the orbit sandbox's local gravity, GF.local); not tried at these sizes yet.

## LEVEL STRUCTURE (his, Dec 19): 3 SECTORS + a BOSS sector
- A SECTOR = one floating slab (like his Sector 01 concept), ~8-12 min, with several beats of its own
  (calm / fight / traversal / puzzle). Its exit launch pad SAVES progress: one sector = one phone sitting.
- A LEVEL (world) = 3 sectors + a boss sector, ~30-40 min, built on ONE new idea (kishotenketsu):
  1. SECTOR 1 teaches the idea safely (World 1: the beams + the gravity cube / sphere, one of each).
  2. SECTOR 2 twists it (harder or turned around: beams bounced off mirrors, a gravity world hanging under the slab...).
  3. SECTOR 3 combines it with something known (a beam puzzle mid-fight, or on skates).
  4. BOSS SECTOR tests it all (the boss fight uses the idea: e.g. the octopus fights her across a gravity cube).
- SECTORS STACK UPWARD (his, Dec 19): Sector 02 floats ABOVE Sector 01 (and 03 above 02, the boss on top). The EXIT pad
  is a LAUNCH PAD that shoots her up to the next sector -- higher than any move could take her (above jump + wall run +
  a full jetpack), so the launch is the only way up. The climb itself is the level's spine: you can look up and see where
  you're going.
- EVERY SECTOR'S GOAL = POWER THE LAUNCH PAD (his, Dec 19). The exit pad is dead when she arrives. Each beat she
  finishes (a fight cleared, the cube node lit, the sphere node lit, the core opened...) sends power to it; when every
  beat is done it comes alive and launches her up. The pad shows it: one power segment per beat, lighting up one by one,
  with a beam / cable running from each finished beat to the pad, so from anywhere she can see what's done and what's
  left. (This also gives the HUD its "go here": the next unpowered segment.)
- The game: aim for 6-8 levels, each with its own new idea.
- Build order: Sector 01 first, refined until fun, then Sector 02, then 03, then the boss.
- The beat chart above is now SECTOR 01 (its boss beat becomes a mini-boss or moves to the boss sector).

## WHO BUILDS WHAT (his, Dec 19 -- the KORAJIN way)
- ONE LAYOUT worker (the World 1 worker): the slab, the move table, the street plan, piece placement, the beats, the ENC
  fights, the whole reading together. It writes a PIECE SPEC per piece (footprint, height, where it sits, how she reaches
  it, its events, its budget).
- FOUR PIECE workers, started once Colin OKs the sizes, each refining ONE piece in isolation (frames every pass), then the
  layout worker slots it in: 1 PUZZLE CORE tower + beams, 2 GRAVITY CUBE world + node, 3 GRAVITY SPHERE world + node,
  4 START pad + EXIT launch pad.

## Build plan (one beat at a time, his slice rule)
1. ENC (encounter system) -- needed by every FIGHT. (Started Dec 19.)
2. World 1 blockout: one contained space (tiles kit, city2 pieces), beats 0-2 first. Play, passes, then 3-5, then 6-9.
3. Look passes once it plays well (reveal path, sky, mountains, night).
4. World 2: a different place and a different new idea (sewers? a sphere world? a skate world?), his pick.

## Questions for Colin
- The operator's voice for beat 0: who talks to her (Seven? a hacker? the helper bot)?
- The core: a glowing object she carries, or a data shard pulled out of a machine?
- World 1's setting: the city's rooftops (as drafted), or something else?
