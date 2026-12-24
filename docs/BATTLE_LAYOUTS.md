# BATTLE LAYOUTS (paper plans, Dec 24)
Colin: "planning a few layouts for battle styles... different sizes: small one, a medium, a large one, and they'd have different organization... These can double. They can be used for just deathmatch."
Pictures: `images/reference/battle_layouts/`. Drawn to scale by `python3 -I tools/battle/layouts/draw.py <outdir>` (metres; change a number, run again). NOTHING IS BUILT; Colin picks.

| map | size | who | idea |
|---|---|---|---|
| THE PINWHEEL | 160 m | 4, on foot / skates | every fast ramp lands at the next home, clockwise; the middle lift goes to a sky plate over all four ramps |
| FOUR CIRCLES | 330 m | 4, cars + on foot | four valleys, two high, two low; neighbours meet only at gates; the KEY in the middle locks one |
| THREE DECKS | 360 x 250 m | 2 teams | highway above, street in the middle, canal below; a button drops the highway's middle |
| THE DAM | 640 m | 4 or 2 teams, cars | short valley road floods when the dam's wheel is turned; the drain at the other end empties it |

One rule for all: one landmark, one thing that changes the map, one fast way that is dangerous and one slow way that is safe. Deathmatch = the same map without Mothers, power-ups on the homes' spots.
The real battleground (`?sb=battle`) is about 320 m. Before building one: grey build, every way timed on foot / skates / car (tools/battle/measure.mjs does it for the battleground), 20 matches played by the machine for fairness. FOUR CIRCLES needs that most: high homes against low ones.

## Gemini's three (from Colin, Dec 24; pictures in images/reference/battle_layouts/gemini/)

Not picked and not built. He is also waiting for a set from another tool. Judged from the pictures only.

- 1_cross_spire: four homes N/E/S/W, spire in the middle, straight roads in, water channels, four floodgate switches. Fair (all quarters alike), but it is the plain cross, with long straight sight lines to every home.
- 2_quad_core: four homes in the corners, a turbine ring in the middle, canals as the fast dangerous way, terraced roads as the slow safe way, a rail network between homes, levers that raise bridges. Fair, and has a job for car, blades and foot.
- 3_caldera_circuit: a closed S-bend road round the outside past all four homes, trenches, tunnels, a crater in the middle, a drain beacon. Best for cars. The lakes are only NE and SW, so it is fair for two teams, not for four players.
- SCALE: the scale bars are not to be trusted. Measured against them the maps come out about 3 to 4 times wider than the 160 / 330 / 640 m asked for. Use those as the FULL width.

## SET 2: open land, not symmetrical (ours, Dec 24; tools/battle/layouts/draw2.py, pictures in set2/)

Colin on the Astra maps: the homes are tiny, everything is roads, no open battleground, and they are all the same shape (a centrepiece, four directions, roads between). He wants completely different things: asymmetrical, bigger open areas. RULES from that: homes are whole AREAS (90 to 180 m), most of the ground is open, every map has a different SHAPE. Uneven maps are made fair by different strengths and by swapping homes. Fairness is not tested. Nothing is built.

- A DRY LAKE 640 x 560, 4 players: open floor with a dead giant robot; homes cliff / junk town / farm / island.
- B THE SIEGE 520 x 520, 1 against 3, then swap: one hill fortress, open fields, a ram, a sewer.
- C TOWN AND COUNTRY 480 x 330, 2 teams: dense town and open fields with a river between, swap at half time.
- D THE LONG BEACH 760 x 330, 3 players or 2 teams: a strip of sand, a ship, a tide switch.
- E CUBE DOMINATION, six sides of 150 m (HIS idea, Dec 24): like the cube race, but you take over sides, and every side has completely different ground and play. Our proposal: the four homes are the ring, ice and scrapyard are free, a hole goes through the middle.

## Astra's three (from Colin, Dec 24; pictures in astra/)

Sizes measured off the drawings; the scale bars are right on these. All three: four homes with two tower pads each, all quarters alike when turned, a ring with a switch S in the middle, a sheltered high outer road that is also a closed RACE LOOP, a short exposed road with a jump between neighbours. Colin's criticism: homes far too small, all roads and no open ground, all the same shape.

- 1 CLUTCH, 160 m, foot and rails: loop 549 m, jump gap about 5.5 m. S: four gap decks come out for 12 s.
- 2 SPILLWAY, 330 m, mixed and hover: loop 939 m, jump gap about 36 m. S on the roof of the lock: the four channels drain for 15 s.
- 3 LONGWAVE, 640 m, cars: loop 2553 m, neighbours 438 m by the jump or 638 m by the road, jump gap about 87 m, high road +16 m. S: four platforms rise in the gaps for 20 s.

## THE PLAN (Colin, Dec 24): the best one of each, ONE AT A TIME, refined before the next starts

His words: "keep our scope narrow and really refine", "choose like the best one from Gemini, the best one from Astra, and the best one from yours". He likes the complex, tidy, grid-like road systems with neat curves (the city race drawings, TRINITY) and he likes them BIG: drive a distance, go off jumps, sneak up from the back, climb a mountain, jetpack the car, go through a wall. Orchestrator's picks and order:

1. LONGWAVE (Astra), changed: homes as real areas, most of the water becomes land, roads tidy like TRINITY. Building first.
2. CUBE DOMINATION (his idea, ours). After 1 is refined.
3. QUAD-CORE (Gemini), with the crater map's outer S-bend road. After 2.

## Newer references

Gemini's second set (newer model, Dec 24): images/reference/battle_layouts/gemini_new/. Colin finds them more interesting than the first set; reference only, to nudge a design. Read its README before the next battle map: a switch players fight over, a fast dangerous and a slow safe way, grind rails as battle routes.
