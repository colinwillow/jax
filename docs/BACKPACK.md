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
- Second layers: robot FOLLOW / SIT / AWAY; car CAR / BIKE / JET / AWAY; blades BLADES / HOVER / SKATE / OFF; goggles and armour ON or OFF; each with PIN (keeps it beside the pack; again = loose). Balls: the picker of kinds, now low over the row (`bpkTray`). MUSIC: tap throws the boom box out, tap again puts it away.
- A hold on a button beside the pack opens the same second layer.
- With one thing besides the balls, or none, there is no pack: Shootout shows only the balls, Smashball only the blades, a race nothing.
- The tiles ARE the pad's bar list (`qbList`): same things, same order. The boom box was added to both, last.
- Alone the world runs at `BPK.slow` (0.22) while the pack or the ball picker is open; online it runs on.
- **Why the middle:** a right thumb gets there in both orientations, the tiles open to both sides without passing under the gun column, and nothing moves for hands that know the old row. The place at the right edge puts it under the gun and throw buttons, where a thumb coming down from them can hit it. It is still there to try.
- Debug panel: BOTTOM ROW: BACKPACK / OLD ROW (`jax.bottomrow`), BOTTOM ROW, PLACE: MIDDLE / RIGHT (`jax.bpkside`), BACKPACK OPEN: HOW FAST THE WORLD RUNS. Console: `JAX.backpack`.
- A new thing: a row in `qbList` / `qbGo`, its button in `BPKB`, its use in `bpkUse`, its second layer in `bpkSubs`.
