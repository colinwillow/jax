# PUZZLES — a design study for CYANIDE (Dec 1 2026)

His ask: "I'm a mechanics developer (run up walls, flip, shoot)... puzzle games I admire but it never occurs to me how you'd create them.
Zelda-style puzzles, push this over here, drop this down there, the Mario games' simple puzzles... a cubic world seems like a lot of
opportunity. Research how we could implement something like that."

The game he remembered is almost certainly **Jonathan Blow's**: *The Witness* (2016, ~7 years) is the one where you climb a hill and
realise the landscape itself is a puzzle; his new giant puzzle game, *Order of the Sinking Star*, has been in development about nine years.

## 0. CYANIDE's flavour: METROID, not Zelda (his correction, Dec 1 2026)
*"KORAJIN is much more Zelda-inspired and a lot of this applies to that very well, so none of this is lost. This game is more
shooting and action... cyberpunk, blow them up, shoot them up. I want a puzzle aspect, but I shouldn't have said Zelda -- think
METROID, Metroidvania. A 3D version of that: a big open cyber dystopia, trying to get out of this apocalyptic stuff, save the world
from the crazy large AI robot."*
So in CYANIDE, puzzles are LIGHT and FAST and live inside traversal and combat (Metroid / Super Metroid / Metroid Prime / Hollow Knight):
- **Ability gates:** a door, wall or gap you see early but can only pass once you own the right upgrade (a bullet type, the grapple, a
  double jump, a gravity boot). The world map itself is the puzzle; backtracking with new powers opens shortcuts.
- **Weapon-keyed locks:** a door only an EXPLOSIVE round opens, a switch only PIERCE reaches through a wall, a shield only a charged
  shot breaks (Metroid's coloured doors). Ties straight into the loot / bullet power-ups.
- **Hidden breakables:** cracked blocks that hide rooms and upgrades (shoot / bomb everything -- the destructible world IS the secret system).
- **Environmental traversal beats:** the edge launch, gravity faces, moving cranes / platforms -- "how do I get up there" more than "how do
  I solve this".
- **Boss + arena puzzles:** the tactic IS the puzzle (the hive: kill the hubs in the right order; the centipede: shoot it into a bridge).
- Keep every puzzle seconds long and shot-first; never stop the action for a sit-and-think room. The Zelda / Witness material below is
  still the craft (how insights are found) -- and the slower, deeper versions belong to KORAJIN.

## 1. How puzzles are actually made (the part that never "occurs" to you)
A puzzle is not invented as a riddle. It is DISCOVERED from a mechanic, in this order:
1. **Pick one rule** the world obeys (gravity points at the face you stand on; a shot segment leaves a block; a box can be pushed).
2. **Play with the rule until it surprises you** -- an interaction you didn't plan ("if I push the box off the edge, it falls onto the
   NEXT face"). That surprise is the puzzle's *insight*. Blow's rule: keep only puzzles whose solution teaches something true about the
   rule; cut the ones that are just busywork.
3. **Build the smallest room that forces that insight** -- remove every other way through. The puzzle is the *constraint*, not the content.
4. **Order the rooms as a lesson** (Nintendo's *kishōtenketsu*, used in every Mario level): introduce it safely -> develop it ->
   TWIST it (combine with a second rule or flip an assumption) -> conclude with a flourish. 4 beats, one mechanic per level.
5. **Playtest for the "aha", not difficulty.** If players brute-force it, there's a missing constraint; if nobody sees it, add a hint in
   the geometry (a sightline, a lit path), never text.

So for you: you already make the verbs. Puzzle design is just asking of each verb "what's the most interesting situation this creates?"

## 2. What to steal from whom
- **Zelda dungeons:** a KEY + LOCK structure; one new item per dungeon that opens new verbs; the dungeon map as a single big puzzle
  (you see the locked door early, find the means later). Rooms loop back on themselves.
- **Mario Galaxy / Odyssey / Sunshine:** puzzles are tiny, physical and 10-30 s long, built into movement: ground-pound a switch,
  flip gravity with a panel, carry a thing across a planet, a star appears. Never stop the flow for long.
- **Captain Toad:** a whole level is a small diorama you rotate and read; every block placement matters.
- **The Witness:** one rule system, hundreds of panels; the environment itself hides solutions (shadows, reflections, a view from one
  spot lines things up). The cliff moment = a puzzle you only notice from far away.
- **FEZ:** rotating a 3D world changes what connects in 2D -- perspective as the mechanic. Cube faces are this.
- **Manifold Garden:** walk onto any wall and it becomes the floor; colour-coded cubes only work in the matching gravity; the world
  repeats infinitely. The closest existing game to our cube worlds -- study it first.
- **Portal / Q.U.B.E.:** test chambers that introduce one surface or tool each, then combine two.
- **Sokoban / Stephen's Sausage Roll / Snakebird / Baba Is You:** pure push-block design. Tiny grids, few objects, very deep. Snakebird
  is literally a snake with gravity -- relevant to the centipede.
- **Monument Valley / Echochrome:** impossible-geometry paths that connect only from a viewpoint.

## 3. Our verbs (what CYANIDE can already do -> the puzzle each one wants)
| Verb we have | The puzzle it creates |
|---|---|
| Gravity = the face you stand on; edges turn it 90° | A box pushed off an edge FALLS onto the next face -> pushing on one face delivers to another. Lasers / water / balls "fall" to different faces too. |
| The ROBITS edge launch | Reach a high ledge on the next face only by running off the right edge at speed. |
| Gravity flip panels / inverted worlds | Switch on the ceiling: stand under it, flip, now it's the floor. A room solved once each way up. |
| Shooting switches (cube switches) | Switches hidden behind something / only visible from another face; a sightline puzzle (The Witness). Timed chains: shoot A, the door at B is open 4 s. |
| Destructible + regrowing blocks | Carve a path now -- it regrows in N s; a block you destroy is the one you needed to stand on. Regrow as a TIMER. |
| The centipede leaves blocks where segments die | Kill segments at chosen spots to BUILD a staircase / bridge / plug a gap. A puzzle made of an enemy. |
| The crane / moving platforms | Ride the container to the right place; shoot the cable to drop a block onto a switch. |
| Grenades / explosives / power-ups | PIERCE through two switches in one shot; EXPLOSIVE to open a wall only from one side. |
| Hive hubs + reactor (wired) | Cut the power along the conduit in the right order; a hub that respawns while another lives (order matters). |
| The voxel world (carving) | Dig a tunnel through the cube to reach the opposite face fast; carving changes where things fall. |

## 4. Five concrete cube puzzles to prototype (each ~10-30 s, one insight each)
1. **"Over the edge":** a pressure plate on face B, a box on face A. Push the box off the A/B edge -- it slides down onto the plate.
   Insight: pushing across faces. (Twist later: two boxes, two plates, the box must cross TWO edges.)
2. **"Plug it":** a gap too wide to jump on a face. The centipede crawls toward it; shoot its segments as they pass over the gap so the
   blocks they leave become a bridge. Insight: the enemy is a tool.
3. **"Seen from the other side":** a switch you can't see from its own face -- only from the adjacent face's edge, looking back. Shoot
   it from there. Insight: the other faces are viewpoints.
4. **"Fall up":** a ledge on face A too high to reach. Run off the B/A edge with the launch; the arc lands you on it. Insight: speed
   becomes height across an edge.
5. **"Regrow timer":** a door that only opens while a block is missing. Blow the block, sprint through before it regrows. Twist: blow it
   from the far side with a grenade over the wall.

## 5. How we'd build it (the system, not one-offs)
- A **PUZZLE KIT** module: `pushBox` (a grid-snapped box that falls in local gravity and crosses faces), `plate` (pressure, any face),
  `switch` (shot / melee / plate), `door` / `bridge` / `gate` (driven by wires), `wire` (visible conduit from input to output, lights
  up when powered -- the same look as the hive conduits), `timer`, `gravityPanel`. All data-driven (a table per puzzle), all on the
  existing gravity field and blocks.
- Every puzzle object gets **one shape = one meaning** (a plate always looks like a plate) and the wire always SHOWS cause -> effect.
- Build in a sandbox first (`?sb=puzzles`): one tiny room per puzzle above, then the best two go onto the cube.
- Reward = the Mario way: a light, a jingle, a cutaway to the thing that opened. No text.

## 6. Recommended next step
Prototype the PUZZLE KIT with puzzles 1 and 2 (push-box across an edge; centipede-block bridge) -- they use what we already have and
each one shows a different kind of insight. Play them, keep what produces an "aha", cut what doesn't.

Sources (general knowledge of these games and their talks): Jonathan Blow's talks on puzzle design and *The Witness*; Nintendo's
kishōtenketsu level design (Koichi Hayashida, GDC 2012 on Super Mario 3D Land); Mark Brown / Game Maker's Toolkit on Zelda dungeon
and puzzle design; *Manifold Garden* (William Chyr), *FEZ* (Phil Fish), *Snakebird*, *Stephen's Sausage Roll*, *Baba Is You*.
