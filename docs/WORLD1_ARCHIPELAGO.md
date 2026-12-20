# WORLD 1, SECTOR 01 -- the ARCHIPELAGO re-layout (plan for Colin, Dec 20)

His note on 2327: the slab reads as one big flat platform. World 1 should feel HIGH IN THE SKY ("a 100-mile drop below you"). "It needs to be spaced
apart ... platform, bigger platform, smaller platforms, moving platforms, up and down platforms ... but it's all platforms."

Sketches: images/world1/archi/archi_topdown.png (the plan, 2 px = 1 m), images/world1/archi/archi_elevation.png (the route unrolled, heights to scale).
The data + the checker: tools/kit/w1_archi.py (every link is classified against docs/MOVE_TABLE.md; all 22 links pass).

## The shape
- No slab. About 20 floating pieces in ~500 x 600 m of sky, with heights from -45 m (the secrets) to +26 m, plus the cube (95-143 m) and the sphere (120-200 m) above.
- Nothing is walkable continuously. Every link needs a move: a jump (4.5-5 m), a double jump (8-10 m), a wall run (the 9 m face), a mover, the jetpack (30 m) or a launcher.
- The ANCHORS stay where they are, with the same pieces and events:
  - the START pad + its bridge gap;
  - the TOWER (now on its own 80 x 80 m plaza; the hive in its base);
  - the CUBE and the SPHERE (launchers off the tower top);
  - the EXIT saucer + its steps.
  - The beats and the power loop don't change.
- The STREET KIT + the BUILDINGS become the TOPS of the big platforms. Each hub is a floating city block: a street, its kerbs and sidewalks, buildings on its rim.
  - Its slab EDGE and its UNDERSIDE (tiers, struts, belly lights, thrusters) show on every platform, because she sees each one from beside and below.
  - So the kit work so far carries straight over.

## The route (beats in order)
| beat | pieces | the moves |
|---|---|---|
| 0 drop-in | START | the skydive onto the pad |
| 1 calm | START -> bridge (5 m gap) -> P1 landing street (36 x 60, a street block) -> S1, S2 (8 m stones, 4.5 m gaps, a 1.5 m step up) -> S3 | run-jump, jump, double (9 m) |
| (teach) | S3 -> P2 | the 9 m face of the hub: a wall run (9.6 m from a run) |
| 2 fight1 | P2 CROSSROADS hub, 70 x 70 at +9 m | the 6 spiders, the crate |
| 3 traverse | P2 -> M1 SLIDER (7 s) -> I1 (6 m down) -> R1 ROTATOR (24 m bar, 12 s a turn) -> S4 -> P3 TOWER PLAZA | jump on/off the slider, walk onto the rotator when it lines up, jump, double down |
| 3b climb | the tower's ledges (or the street launcher, the placeholder) | wall-run chain |
| 4 puzzle | tower top -> cube -> sphere -> tower roof | launchers (pieces 1-4) |
| 5 hive | the tower's base room | ENC |
| out | P3 -> P4 east block (+6 m, 30 m: the JETPACK, a pickup on P3) -> L2 LIFT (6 -> 26 m, 9 s) -> P5 high island (a view back) -> P6 street block (a LAUNCHER, 37 m) -> M3 SLIDER (12 s) -> P7 (15 m down) -> 3 floating steps -> EXIT | jet, ride, double, launch, ride, drop, doubles |

- SECRETS below the route, where a fall can land:
  - SEC1 at -30 m under the hub's SE corner (a crate, a lift back up);
  - SEC2 at -45 m between the plaza and P4 (a launcher back up).
- More of these can make falling a choice, not only a death.

## The DROP must read (no space backdrop: only composed far layers)
- BELOW, in layers:
  - far platforms 150-400 m down: fogged silhouettes with lit window strips, slowly drifting;
  - a MIST band about 250 m down;
  - a CLOUD DECK about 900 m down: one big soft plane fading into the fog;
  - the fog's colour darkens with depth.
- ABOVE: Sector 02 (220 m up, offset), and a few high far islands.
- From any edge she sees the layers fall away under her. Platforms throw no shadow on anything below them: the gap is the point.
- Cost: the far layers are a few instanced low-poly draws. Far islands are silhouettes, with no collision.

## FALLING (perf WORLD 1: FALL)
- DEATH (the default):
  - Off any edge, she falls for real for about 2.5 s; the camera stays at the edge and watches her shrink into the layers, with wind and speed streaks.
  - Then she respawns at the LAST CHECKPOINT: the start pad, P2, P3, P5, P7; each is a checkpoint once she stands on it.
  - A secret platform under the edge catches her instead.
- WRAP ("a reverse of itself"):
  - v1: she falls through the cloud deck, comes back in from the sky ABOVE the sector, and lands back on top, close to where she fell (a loop, no death).
  - v2 (later, bigger): the sector's mirror is its underside. She falls past the cloud deck, gravity flips, and she lands on the UNDERSIDE of the same platforms, with the bays, struts and thrusters as the ground.
    - That needs the undersides walkable: real colliders on the tiers, routes down there. It's a world of its own; build it only if v1 plays well.

## The build after his OK (one slice at a time)
1. The BLOCKOUT archipelago from this table (the same pieces, the movers as real moving STATIC boxes that carry her), the checkpoints, FALL: DEATH, and tools/w1route.mjs re-run. Frames: the plan view, the edge drop, each mover.
2. The far layers (the drop reads).
3. The street kit + buildings onto the hub tops (the kit workers' builders, per platform), and the edges + undersides on every platform.
4. FALL: WRAP v1.
