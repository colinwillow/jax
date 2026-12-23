# THE DROP: opening a crate (`?sb=drop`)

Colin: "a reveal where the crate opens, it transforms open, and then something comes out, and it's a big cinematic reveal effect."
FIRM: crates are only EARNED by playing. No money, no buying, no keys, no timers. The odds are shown. A double becomes chips.

## Use it (one line for a mode)
```js
dropWon('RACE WON');                                       // one crate, opened on the spot; the promise resolves when the player closes the card
dropWon('MATCH WON', { n: 3, min: 1, open: false });       // three crates, none under UNCOMMON, kept for later
dropOpen();                                                // opens everything that is kept, the best one last
```
A crate and what is in it are written down BEFORE anything is shown, so a closed page loses nothing. No mode calls it yet.

## The four crates
You know the rank from the shape and from how it behaves before the first lock goes. Sheet: `images/reference/bigpush/crates_portals/drop_crates.webp`.

| crate | rank | odds | before it opens | how it opens |
|---|---|---|---|---|
| SCRAP BOX | common | 62% | lands on a corner, falls flat, twitches once | two straps let go, the lid pops, four walls fall down, a tired spring |
| TOOL CASE | uncommon | 26% | bounces, shuffles left and right | two latches, splits, trays step out on their arms, a lift comes up |
| VAULT DRUM | rare | 9.5% | spins down like a coin, three dials whirl and stop one by one | clamps, two layers of petals, a pillar |
| BIG BITE | legendary | 2.5% | puts its legs out, opens its eyes, looks left, right, at you, growls | chain and lips, the jaw drops, the tongue rolls out; its eyes follow the prize |

Real folding: every part is inside at its true size from the first frame. Nothing scales or fades in. The prize flies into its tab at the end, and only there does it shrink.

## The show
fall .4 s, landing and character about 1 s, locks and opening about 2 s, the prize comes up and turns, the stamp at about 3.4 s (4.1 s for BIG BITE), into its tab a second later.
- TAP = to the stamp, tap again = next. HOLD (mouse, finger, space, pad A) = 3.2 x faster.
- Several: cheapest first. From 4 crates on, three commons (or uncommons) fall and open together. Rare and legendary always come alone. From the second one of the same rank it runs 1.3 x.
- At the end: a card with everything you got, doubles as chips, and the ODDS page (it prints the numbers that are really rolled).

## What can be inside (about 300 things)
stickers (96), paint colours + prints, clothes in their own colours, gun skins, armour pieces, car parts, robots. Every prize is the real mesh (the garment, the gun, the wheel), not a picture. Clothes unfold in five, robots stand up out of their ball or cube, a can shakes itself, a gun's magazine clicks home.
Kinds have the same chance inside a rank; things have the same chance inside a kind. Doubles: 4 to 30 chips.
Armour pieces are three plates made for this (shoulder, gauntlet, shin guard) in seven looks, not cut from the suit.

The words are the UI kit's (`docs/UI_KIT.md`): name in brush letters on a paint stroke in the rank's colour, plates, a metal frame for the tab, cards for the end and the odds.

![the drop](../images/feedback/bigpush/crates_portals/drop.webp)

## Files
- `src/12zzzz_drop.js` the small part that is always there: the hook, the odds, what she owns, the draw hook, the sandbox, the showroom rows, perf DROP: WIN A CRATE (test).
- `src/lazy/dropkit.js` the crates, `dropprize.js` the list + the prizes, `dropstage.js` the bay, the timing, beams, bits, camera, `dropui.js` stamp, tab, card, odds. Fetched with the first crate; nothing at boot.
- `textures/drop/bay.webp` (+ `_lo`) the wall. Tuning: `CH` in dropstage (one row per crate: fall, `act(R, t)`, hits), `DROP.odds`, `KIND[..].dup`, ranks in dropprize.
- Saved: `jax.drop` = { crates kept, got: ids, n }. Clothes are shared with the slots (`jax.chipfight.prizes`), chips go to `jax.chipfight.wallet`.

## Numbers (LOW)
The world is not drawn while the bay is on. 12 to 13 draws with shadows, 12k triangles (scrap + sticker) to 41k (Big Bite + a hive robot). One shadow map 512. Crate textures 512, the wall 512.
A crate's shaders are compiled before it falls.

## Tests
- `node tools/drop/view.mjs shots.json out.jpg 4` the crates and most prizes without the game, about 6 s.
- `node tools/drop/game.mjs serve &` then `do script.js`: one boot (about 65 s) that stays up; `reload()` takes the lazy files again.

## Open
- It is not wired to a mode, and what you win does not lock or unlock anything: in the paint shop and wardrobe everything is still free. That is Colin's call.
- While the show runs the world behind it goes on: call the hook when the race or match is over, not in a fight.
- One sticker (MOSTLY SAFE) carries a small bubble of its neighbour on the sheet.
- Tried and dropped: a car mirror and a side light as prizes (nothing to look at), the prize next to the crate (too small upright; it now comes near the eye).

## What is left (paused Dec 23; the area is crates + portals)
Sheets: `images/reference/bigpush/crates_portals/{world_crates,portals}.webp`. All 4 generated pictures of this area are used.
1. **Supply crate**: the SHAPE is done (`src/lazy/worldcrate.js`: parachute on folding ribs, legs, doors, racks that step out; 57 bones, about 13k triangles, 4 draws while the cloth is out, in the viewer). See it: `images/feedback/bigpush/crates_portals/supply_wip.webp`, or `node tools/drop/view.mjs` with `lib: 'worldcrate', k: 'supply', T: 0 to 4.4`. Nothing in the game loads it yet.
   Its LIFE is written but has NEVER RUN in the game (it only parses): `tools/drop/wip/12zzzz_worldcrate.js` (fall, land, wait, open for her, give loot, fold, float away; `wcrSpawn`, a sandbox, a showroom row). To go on: move it to `src/`, add it to PARTS.txt + index.html after `12zzzz_drop`, `git apply tools/drop/wip/hooks.patch` (splits `dropBase` out of `dropLib`, adds `?sb=crates`), then test. After that it can take the place of the plain crate in 05o `secDropTick`.
2. **The other three**, one at a time: wall locker, weapon case that becomes a stand, toolbox that walks away.
3. **Portals**: an arch out of the ground, a door that turns inside out, a hatch, a car-size gate; infinity rooms behind them (`images/reference/portal`). Nothing built.
4. **Beams** of the TOOL CASE and VAULT DRUM: thinner than the other two; their `seam(...)` lines in dropkit are too short or point away from the eye.
