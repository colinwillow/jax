# BREAKAWAY DAMAGE: the cars and the armour come apart

Colin, Dec 23 2026: the hero cars have real separate parts, so the same parts can break off. Shield plates first, then panels crooked, then it blows up and the driver is thrown out.

**Only in the sandbox `?sb=breakaway`** (menu: VEHICLES, BREAKAWAY). Races, the city and every other sandbox do not run any of it. Code: `src/12zzu_breakaway.js` (the car, the lot, the flying pieces) and `src/12zzv_breaksuit.js` (the armour). They wrap the hero car (`12zzm`), the suit (`12zzs_ultrasuit`) and the guns, and edit none of them.

## The car: what you see
1. **Shield plates** (10: doors, bonnet halves, grille, four wheel arches, tail): diamond plate, a pink bar, steel bolts. Each is cut from the surface of the panel under it and pushed out, so the same code fits KURO's car.
2. **Crooked**: a panel shifts and tilts. **Hanging**: it swings on one hinge, lags behind the car's moves, claps against its stop, rattles on a drive. With the bonnet up or off you see the engine.
3. **Off**: it tumbles, bounces, throws sparks, scrapes, lies still, goes after 25 s. She and the cars kick pieces lying about.
4. **Smoke** from half strength, flames near the end, a .9 s fuse, then the **blow-up**: every piece and the four wheels fly, the black chassis stays and burns out. Whoever drives is thrown 4 m up and lands rolling. No ring, no shake, no glow ball.
5. **RESET** (the plate on the ground, or the button): everything flies home and locks.

## The car: how it works
- **One plain table per car**, `BRK.car.st` = `{ v, id, core, blown, p: { piece: [state, damage] } }`, state 0 tight, 1 crooked, 2 hanging, 3 gone. All that is drawn follows from it: it can be saved or sent as it is.
- **A piece** = the parts that leave together (`brkPieces`: a door = 6 plates + hinges, `cage` = both hoops, rails, stays). `BRKT` holds per kind: hp (crooked / hanging / off, a pistol shot = 1), hinge point, turn axis, angles, twist, shove, weight.
- **On the car** a piece stays in the car's one mesh; only its matrix changes (`brkPose`, uploads only the changed points). **Off the car** it is drawn by one second mesh in the world with the same points, paint and shader. Each piece exists once, so that is also the cap (54-56 + 4 wheels) and nothing is made or freed while playing.
- **Hits**: bullets test each piece's box and fly on through the gaps; rockets and grenades meet the car itself; blasts hurt by distance and spare what stands behind a plate (x .12); kicks, slams, rams (by closing speed) and walls work too. `core` (60) is the car's own life: a rocket or grenade takes up to about 10, a panel passes on 22 % of a bullet.
- Steering pull: `brkPull`, up to 13 % of the lock, at speed.

## Costs (CYAN's car, no shadow pass)
| | car: draws, triangles | pieces lying about | wheels |
|---|---|---|---|
| whole, no shield plates (= the car in the rest of the game) | 9, 28.0k | 0 | |
| whole + plates | 9, 30.3k | 0 | |
| half broken (plates off, panels hanging, engine showing) | 9, 31.5k | 1 draw, 6.6k | |
| blown up | 1, 20.2k | 1 draw, 15.0k | 4 draws, 5.3k |

A piece that is off still counts in the car's triangles (it is folded to nothing there).

## The armour
An armoured CYAN (skin BASE) stands on the lot as a target. The plate that is hit cracks loose (crooked, the wings of a band spring open), hangs from one corner, flies off; its neighbours feel a third of it. She flinches, a blast, a smash or a car throws her on her back and she gets up. RESET sends every plate home, each locks with a click.

- **What covers her stays on, always**: her model has its own chest and hip covers, and the breast, belt, hip cover and tail cover over them only shift (`bsuCover`; `g.cap` = the worst state a piece can reach). No undersuit (Colin): under every other plate is her body.
- **Table** `BSU.T.st` = `{ v, id, body, p: { piece: [state, damage] } }`, same states as the car. `body` counts hits on her where no plate is left; 14 puts her down.
- **A piece** = a plate + its wings + its lamps; a hand + its fingers; a whole boot. Built from the suit's own list by name and place (`bsuPieces`), so reshaped or new plates work without a change here. What lies over her chest and hips is kept by its place (`bsuCover`), whatever it is called; parts that never move by name (`BSUDARK`: spine, glove); dark shells under a pink plate by name (`BSUUNDER`: they take 12 % until that plate is gone). Straps, pistons and boot parts leave with the plate they hold (`BSUJOIN`).
- **A thicker tier**: give the plate row `tier: 2`. It becomes a layer of its own, tougher (`BSUHP`), and what lies under it takes 12 % until it is gone. Nothing uses it yet.
- **Drawing**: the target has a suit of its own (`usBuild` on a copy of her). After `usPose` has seated the plates, `bsuPose` moves the broken ones; a plate that is off is still drawn by the same mesh, its bone follows the flying piece. So a broken suit costs exactly what a whole one costs: 1 draw + shadow, nothing made or freed.
- Hits are tested against each plate's own box where it is drawn; shots pass through the gaps and past her.

Balance (suit of build 2813): 16 minigun rounds on her chest = 5-6 loose, none off (the breast plates only shift); a grenade at her feet = 0-1 off, 26 loose; a rocket = 5 off, 26 hanging; a buggy sent at 14 m/s = 3 to 26 off (it varies on a slow test machine). 63 pieces can fall, 16 only shift, 5 never move.

## Perf panel, VEHICLES
DAMAGE STEP + / -, RESET, BLOW IT UP, BREAKAWAY DAMAGE on/off, LOOSE PANELS PULL THE STEERING on/off, BREAKAWAY CAR (CYAN / KURO), TOUGHNESS, PIECES STAY. The armour: SUIT DAMAGE STEP + / - (0-4), SUIT: ALL OFF AT ONCE, SUIT DAMAGE on/off, SUIT TOUGHNESS. RESET puts both back.

## Traps
- Small curved pieces rock for ever on their box corners: `brkBodyStep` brakes and rests whatever only wobbles on the spot (`B.lie`).
- Never set `needsUpdate` on the car's buffers without a range (`brkUp`, `brkFull`): the other ranges would be lost.
- A part named `shield` starts the car's own petal show; the plates are called `armour ...`.
- `hcPose` writes the parts again on every fold, so the damage is put on top after it.
- Leaving a car has its own climbing-out moves (`12zzp`, `12zzs_sidein`): the throw goes round them (`SDI.real`, `GIO.out`).

## Test
`node tools/breakaway.mjs <outprefix> steps|look|hits|drive|throw|reset|suit|suithits|suitreset|suitrest [CYAN|KURO] [DAY|NIGHT|EVENING|DREAM]` (1-3 min each).

## Open
The armour is only on the target, not on the player's own suit; no tier 2 plates made. Not in races, city, fighting game or battle mode; no rebuilding by hand; not sent online; MAMMOTH and the plain body have no shield plates of their own yet.
