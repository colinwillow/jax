# BREAKAWAY DAMAGE: the cars (and next the armour) come apart

Colin, Dec 23 2026: the hero cars have real separate parts, so the same parts can break off. Shield plates first, then panels crooked, then it blows up and the driver is thrown out.

**Only in the sandbox `?sb=breakaway`** (menu: VEHICLES, BREAKAWAY). Races, the city and every other sandbox do not run any of it. Code: `src/12zzu_breakaway.js`; it wraps the hero car (`12zzm`) and the guns, and edits neither.

## What you see
1. **Shield plates** (10: doors, bonnet halves, grille, four wheel arches, tail): diamond plate, a pink bar, steel bolts. Each is cut from the surface of the panel under it and pushed out, so the same code fits KURO's car.
2. **Crooked**: a panel shifts and tilts. **Hanging**: it swings on one hinge, lags behind the car's moves, claps against its stop, rattles on a drive. With the bonnet up or off you see the engine.
3. **Off**: it tumbles, bounces, throws sparks, scrapes, lies still, goes after 25 s. She and the cars kick pieces lying about.
4. **Smoke** from half strength, flames near the end, a .9 s fuse, then the **blow-up**: every piece and the four wheels fly, the black chassis stays and burns out. Whoever drives is thrown 4 m up and lands rolling. No ring, no shake, no glow ball.
5. **RESET** (the plate on the ground, or the button): everything flies home and locks.

## How it works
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

## Perf panel, VEHICLES
DAMAGE STEP + / -, RESET, BLOW IT UP, BREAKAWAY DAMAGE on/off, LOOSE PANELS PULL THE STEERING on/off, BREAKAWAY CAR (CYAN / KURO), TOUGHNESS, PIECES STAY.

## Traps
- Never set `needsUpdate` on the car's buffers without a range (`brkUp`, `brkFull`): the other ranges would be lost.
- A part named `shield` starts the car's own petal show; the plates are called `armour ...`.
- `hcPose` writes the parts again on every fold, so the damage is put on top after it.
- Leaving a car has its own climbing-out moves (`12zzp`, `12zzs_sidein`): the throw goes round them (`SDI.real`, `GIO.out`).

## Test
`node tools/breakaway.mjs <outprefix> steps|look|hits|drive|throw|reset [CYAN|KURO] [DAY|NIGHT|EVENING|DREAM]` (1-3 min each).

## Open
Not in races, city, fighting game or battle mode; no rebuilding by hand; not sent online; MAMMOTH and the plain body have no shield plates of their own yet.
