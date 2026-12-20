# WORLD 1 SECTOR 01: THE PROPELLER (plan, one page)

This plan supersedes VOXNET. VOXNET stays parked behind WORLD 1 LAYOUT, and its beam gravity engine is reused here.

**Sources:** Colin's `images/reference/world1/propeller_blades_colin.jpg` and `propeller_generators_colin.jpg`. They are ideas, not targets.

**Data and sketch:** `tools/kit/w1_prop.py` writes `images/world1/prop/prop_plan.png` and `prop.json`. The game data comes from the same script.

## The shape

Four DOUBLE-SIDED BLADES surround the HUB, each at its own 90° turn:

- **PURPLE and YELLOW** lie flat, normal Y.
- **GREEN** stands as a wall facing Z.
- **ORANGE** stands as a wall facing X.

**Each blade has its own gravity body.** It is a rounded box 64 × 64 × 6 m (8 × 8 m cells, about 6 s across at a sprint; Colin's rule: variety and pace, short varied beats, no long spans). Gravity pulls into the slab from both faces, so whichever face she is on is right side up. She can walk round its edges onto the other face.

**The HUB is the gravity CUBE** (piece 2, 48 m), centred 60 m up. The SPHERE hangs off orange's back with its skin 29 m away, past its 24 m pull.

**Play it:** `?sb=world1&w1layout=PROP`, or perf MISC → WORLD 1 LAYOUT. Headless check: `node tools/w1prop.mjs`. Blade frames for piece rows: `JAX.w1.blade('purple', '+y')`.

**Each blade's CHANNEL** is one 8 m beam cell (tightened so blade, hub and blade read in one view), a gravity transition, from the blade's inner edge onto a hub face. It meets the face on its clear channel arm, 18 m off the centre device at v = 0, as the cube worker specified. The cube's pull (R 16) takes her a few metres out, then she walks round the hub to the next channel.

There is nothing below: FALL is DEATH back to the last checkpoint.

## Per blade

Each blade is a loop: the fight, then the puzzle, then its GENERATOR fires a coloured beam into the hub.

| blade | gravity / faces | landmark (seen from the air) | fight | puzzle → generator | existing pieces used |
|---|---|---|---|---|---|
| **PURPLE** (start) | flat; top = the city, underside open | a tall pink-lit tower on the crossroads | fight1: 6 spiders from the drain | fight1's crate gives a grenade; blow the BREAKABLE wall sealing the generator; hit the switch | START pad (piece 4); street kit; building kit; props worker's breakables + fight1 covers |
| **GREEN** (FLIP DOOR) | wall facing Z; front and back faces | the flip door's big ring frame | front: 3 flyers; back: 4 spiders in the underside rooms | the generator's CELL is on the far face: SLAM through the flip door, take the cell switch in the rooms there, slam back | building kit rooms; the block rebuild for the door |
| **ORANGE** | wall facing X; front and back faces | the gear wall + the SPHERE hanging off its back | flyers round the gears | a launcher on the back face throws her onto the SPHERE; its own beat; the return launcher; the generator | SPHERE (piece 3); launchers (piece 4) |
| **YELLOW** | flat; top and underside | a stepped yellow ziggurat | two waves: spiders, then flyers + spiders | THREE PLATES: two on top, one on the UNDERSIDE (round the edge); all lit, the generator comes on | ENC (hive-style waves); props |
| **HUB** | the cube's own gravity (6 faces) | the cube itself | none | 4 beams arrive (4/4), then its +Y socket launcher fires her UP | CUBE (piece 2): node + socket |
| **FINAL STAGE** | flat 64 m deck, 116 m over the hub top and off its axis to the south, so the launch rises clear of it (a launcher: far past the jetpack's 46 m) | the core tower | the BOSS: the hive fight, scaled up | the core's own puzzle (its door / beams), then the EXIT pad | CORE TOWER (piece 1); EXIT pad + lift (piece 4) |

## The FLIP DOOR (green)

**The door.** An 8 × 8 m patch of breakable blocks goes right through the slab. She SLAMS through it (the air slam). The blocks break, she passes through, her gravity turns 180° and she lands on the other face. The blocks REPAIR behind her (the existing rebuild). To get back, she slams again.

**The far face is her "underside world":** rooms, 4 spiders, the cell.

**Engine:**

- The slab body's floor gets a HOLE hook. While the door is open and she is over it, local y = 0 is not a floor, so she falls into the slab.
- Inside the open door the field has its own rule (00b gravRC's hook): up turns smoothly by 180° across the slab about a chosen axis, so there is no snap; her frame and the camera follow. Perf MISC → WORLD 1: FLIP DOOR TURN switches PITCH (head-over, about her right; default) and ROLL (sideways, about her facing).
- The repair waits until she is clear.

## Route

24 steps; see the sketch.

1. **START → PURPLE.** fight1, the grenade, the wall, GEN 1.
2. **Channel → HUB.** Round the hub to −X.
3. **GREEN.** The front face (gravity sideways): flyers. Slam through the door; the rooms on the far face; the cell. Slam back: GEN 2.
4. **HUB → ORANGE.** Flyers; the back-face launcher to the SPHERE; back: GEN 3.
5. **HUB → YELLOW.** Waves; the plates (one round the edge on the underside): GEN 4.
6. **HUB top.** 4/4; the launch to the FINAL STAGE: the core's puzzle, the BOSS, the EXIT.

The blades can be done in any order after purple. Each channel and hub face is a checkpoint.

## Identity (Colin's note on 2339: "no big blank planes")

- **Each blade has its own colour** across the slab, its edges and its channel neon, plus ONE landmark you can spot from the air.
- **Blockout now:** the colour code and the landmark masses.
- **Next:** the kit surfaces (street, building, props) per blade.
- **Space is reserved for Colin's 3-D landmarks:**
  - the arch portal over the hub-to-final launch line;
  - ships / far buildings on a far ring at about 250-400 m, out of the play volume.

## Not in the blockout build

These are named here so nobody is surprised:

- **Enemies on the walls are flyers only.** Ground enemies use the flat world's gravity, so spiders go on the flat blades and the green far-face rooms only work if they live in the flat world. In v1 the green far-face fight is flyers too, if spiders can't stand there.
- **Final art:** kit surfaces, gears, the ziggurat detail.
- **The exit pad's 5 power segments** are gen1-gen4 + boss (the pads worker's row.segs, 2351). Purple = gen1, green = gen2, orange = gen3, yellow = gen4; the hive = boss.
- **WRAP fall.**

## Cost target (phone)

- 4 blade slabs + 4 channels + the deck: about 20 boxes in the blockout, plus the pieces.
- 9 gravity bodies on the shared orbit.
- The landmark masses: under 1k tris each.
