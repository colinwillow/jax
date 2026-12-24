# WHAT SHE HAS, AND THE BACKPACK

Colin: "In multiplayer you're not going to just start with all this stuff ... In the main game you'll get x-ray, and you'll get the helper robot, and you'll get the armour transform: you get the thing and then you have it."

## The table (`HAV.M` in `src/15wa_things.js`): change it there
`1` = hers from the start. `'earn'` = not shown at all until she finds or buys it. `0` = not in this mode.

| | robot | goggles | car, bike, jet | balls | blades, boards | armour | boom box |
|---|---|---|---|---|---|---|---|
| **city**: story, Night Alley, City Streets, the World, Robugs | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| **battle**: Battleground, Mother Match | 1 | 0 | 1 | 1 | 1 | earn | 0 |
| **fight**: Shootout, Chip Fight, Territory, Cube Paint, Cube Base, online versus | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| **ball**: Smashball | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| **race**: every car race (track, city, Peak, cube) | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| **blades**: Blade Derby, Skate District | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| **test**: every other room | 1 | 1 | 1 | 1 | 1 | 1 | 1 |

- Races keep the round throw button: a grenade is part of the race (the snowmen on the Peak). Only plain grenades there.
- `keep: 1` on a row: what she earns there is saved (`jax.things`). In the others it is gone after the match.
- Which page is which row: `havMode()`, lists `HAV.CITY`, `HAV.FIGHT`, `HAV.RACE`.
- To let the story give something out: write `'earn'` in the city row and call `havGive('gog')` where she finds it (ids: `bot gog car balls blades suit box`).

## How it holds
- One question, `havHas(id)`, asked inside the thing itself (call the robot, put the goggles on, throw the car, throw a ball, put blades or armour on), so button, key, pad and touch all stop at the same line.
- What is not there has no button (class `nohav-<id>` on the body), no tile in the pad's quick bar, and is put away by itself when a mode without it begins.
- She gets one: its picture pops up over her, flies into the pack, the pack jumps once, two soft sounds. No text.
- Battleground: ARMOUR is in the ball picker for 15 chips (`BGTOY`, row `ultra`) until she has it; an OVERSHIELD gives it too. Only for a hero that has a suit.
- Debug panel: ALL THINGS EVERYWHERE ON / OFF (`jax.allthings`). In the console: `JAX.things.give('suit')`, `JAX.things.dbg()`.

## The backpack on the screen (`src/15wb_backpack.js`)
Colin: "you click the backpack, it unfolds into those menus, you click them and they have sub menus, and then you can fold the backpack up."

- The row is **[balls] [backpack] [the last thing used, or the pinned one]**. The two beside the pack are the old buttons themselves with every old gesture; the others are hidden (class `bpkin`, visibility, so the pad's bar still finds them).
- **Tap the pack**: it unfolds. Upright in rows above it, sideways along the bottom edge left and right of it, so she and the road stay free. **Tap a tile** = use it, folds. **Hold a tile** = second layer. **Press, slide, let go** on a tile works too. **Tap beside** = folded, and that touch still does its own job.
- Second layers: robot FOLLOW / SIT / AWAY; car CAR / BIKE / JET / AWAY; blades BLADES / SKATE / OFF (hover is the HOVER button beside her thumb or D-pad UP, so it is not in here a second time); goggles and armour ON or OFF; each with PIN (keeps it beside the pack; again = loose). Balls: the picker of kinds, now low over the row (`bpkTray`). MUSIC: tap throws the boom box out, tap again puts it away.
- A hold on a button beside the pack opens the same second layer.
- With one thing besides the balls, or none, there is no pack: Shootout shows only the balls, Smashball only the blades, a race nothing.
- The tiles ARE the pad's bar list (`qbList`): same things, same order. The boom box was added to both, last.
- Alone the world runs at `BPK.slow` (0.22) while the pack or the ball picker is open; online it runs on.
- **Why the middle:** a right thumb gets there in both orientations, the tiles open to both sides without passing under the gun column, and nothing moves for hands that know the old row. The place at the right edge puts it under the gun and throw buttons, where a thumb coming down from them can hit it. It is still there to try.
- Debug panel: BOTTOM ROW: BACKPACK / OLD ROW (`jax.bottomrow`), BOTTOM ROW, PLACE: MIDDLE / RIGHT (`jax.bpkside`), BACKPACK OPEN: HOW FAST THE WORLD RUNS. Console: `JAX.backpack`.
- A new thing: a row in `qbList` / `qbGo`, its button in `BPKB`, its use in `bpkUse`, its second layer in `bpkSubs`.

## What is on the screen, and what for (`src/15wc_hudtidy.js`)
Colin: "We need to clean up the buttons". One thing once, nothing on top of anything, words only while they say something new. Debug panel: HUD TIDY ON / OFF (`jax.hudtidy`). Pictures: `images/feedback/backpack/b3_*.jpg`.

| | on foot | blades, boards | driving | race | ball game | what for |
|---|---|---|---|---|---|---|
| top left: health, volts, coins, MENU | x | x | x | x | x | how she is; the three lines open the menu |
| top right: map | x | x | x | x | x | where she is; tap = big map |
| boost bar under the health panel | | x | x | x | x | boost left; the race has the power-up under it |
| big ring + small ring, right | x | x | x | x | x | the gun, and the other gun |
| round ball button | x | x | x | x | | throw (hold = aim) |
| HOVER | | x | hover cars | | x | wheels or hover |
| EXIT / GET IN | near a ride | | x | | | out / in |
| row: balls, backpack, last used | x | x | x | | blades only | choose a ball; everything else; the last thing again |
| score and clock | | | | race's own | x | |

Gone or moved:
- **The gun's name** beside the volts: the ring shows the gun. The word comes for 1.8 s when the gun changes. It stays in the jet, whose guns have no picture.
- **The room's name** (top middle) lay over both panels and the score: it shows for 4 s, then goes.
- **The ball game's score** lay over health and map upright: it hangs under them now. Sideways it stays in the top middle.
- **The camera button** came back in the ball game sideways: off there too. BALL CAM is in the debug panel (HUD: BALL CAM).
- **The small number on the round ball button** was black on black: the balls slot says it. In a race it is white.
- **HOVER** stood beside the ball in the ball game: now in the right column, under the reload button's place.
- **EXIT** cut the small gun ring sideways: 6 px clear. With two pistols the big ring ran off the edge: it stays in.
- While the pack or the ball picker is open, HOVER, EXIT and GET IN wait: the tiles lie there.
- **The test rooms' menu button** hung on the camera / music / TV buttons and had gone with them: it has its own place, left, under the health panel (under the swarm's button if that is there).

Two that look like doubles and stay: the round ball button THROWS, the balls slot CHOOSES; the slot stays because Colin's row has it always.
