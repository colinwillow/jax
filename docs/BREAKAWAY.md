# BREAKAWAY DAMAGE: the cars and the armour come apart

**Hit reactions + plate by plate damage since then: [COMBAT_FEEL.md](COMBAT_FEEL.md).** The player's own suit breaks on a switch in `?sb=dummy`.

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
- CYAN's flag is tied to the antenna's top: it leans with a crooked one and is hidden once that is off (wrap of `hcCloth`).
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
An armoured CYAN (skin BASE) stands on the lot as a target; `?sb=dummy` has three (docs/ARMOUR_DUMMY.md). Build 2 (Colin: "it doesn't even look like the armor is really coming off ... should be quite a bit more DRAMATIC, big chunks flying off"). Three beats:
1. **Cracks**: the plates round the hit jump crooked, their seams flash.
2. **Chunks** (`bsuChunk`, `bsuFly`): every `need` points of damage, wherever they land, tear off the plate nearest to the last hit WITH its neighbours, as ONE flying body (`B.gs`): 6-12 m/s away from her, spinning, 1.3 x size in the air, sparks along the seam. Three torn cables stay on the spot and spit sparks (`BSUW`, one instanced mesh, 1 draw for all). She twists away from that side and is pushed half a step. A short hit pause, no camera shake.
3. **SUIT BREAK** (`bsuBreak`): with `brk` of the plates off, the rest bursts off at once, the suit's hum dies in three steps, she staggers.

- **The numbers** are `BSUP` = steps in the perf panel, HERO (saved in `jax.bsu`): need 3 (pistol shot 1, auto rifle round .6, minigun .55), chunk 5 plates, brk 65 %, throw, blasts, hit shape + 15 cm, heals after 6 s. Pistol: a chunk every 3 hits; auto rifle: every 5, the whole suit in about 35-40 hits (4-5 s with the hit pauses). A blow = 1 chunk, a finisher 2, a smash 3. Blast: a share of the suit by how close it is to her middle (grenade at her feet about half, a rocket on her about 90 %).
- **Aim**: she is on both lists now: `aimRegister(1, 'armour')` (the guns' up / down aim) and `heroBodies` while a melee looks for its target (lock-on + lunge). Before, neither knew her: level shots went into the chest plates, which never fall. `BSU.marks()` says who can be aimed at.
- **Hit shape**: plates by their own boxes, then capsules on her real bones, then the same capsules + `pad` (a near miss takes the nearest plate).
- **Thrown** (`bsuTick`): her HIPS (`T.hip`) fly one arc, bounce once, skid, lie, and get up from there; her model is hung on them every frame (`bsuHang`), so a change of clip cannot move her. Before, the flight clip ended with her hips a metre up and the lying clip began on the floor.
- **Her model is kept**: `heroKeep` (the 15 s memory sweep's keep list) includes her in both sandboxes. Before, a sweep in the wrong second freed her while the target was being built, and it never came.
- **SUIT HEALS** (ON / OFF): left alone for 6 s, what lies about fades, then the missing plates come out of the back unit by the suit's own transform (`bsuPosed` poses the suit a second time at the healing clock), each locks with a click. A hit stops it.

- **What covers her stays on, always**: her model has its own chest and hip covers, and the breast, belt and hip plates over them only shift (`bsuCover`; `g.cap` = the worst state a piece can reach). Under every other plate is her body. Since the third armour pass there is no plate on her seat or in front (no hip cover, no tail cover): her clothes cover her there, and the target wears tank top, shorts and the dark corset (`12zzs_ultraunder.js`); since the fourth pass there are no shoulder plates, `hip skirt` or `side shield` either. If the game drops CYAN's files before the target is made (`heroFree`), the target asks for them again.
- **Table** `BSU.T.st` = `{ v, id, body, p: { piece: [state, damage] } }`, same states as the car. `body` counts hits on her where no plate is left; 14 puts her down.
- **A piece** = a plate + its wings + its lamps; a hand + its fingers; a whole boot. Built from the suit's own list by name and place (`bsuPieces`), so reshaped or new plates work without a change here. What lies over her chest and hips is kept by its place (`bsuCover`), whatever it is called; parts that never move by name (`BSUDARK`: spine, glove); dark shells under a pink plate by name (`BSUUNDER`: they leave with or after that plate). Straps, pistons and boot parts leave with the plate they hold (`BSUJOIN`).
- **A thicker tier**: give the plate row `tier: 2`: it leaves before what lies under it (`g.kids`). Nothing uses it yet.
- **Drawing**: the target has a suit of its own (`usBuild` on a copy of her). After `usPose` has seated the plates, `bsuPose` moves the broken ones; a plate that is off is still drawn by the same mesh, its bone follows the flying piece. So a broken suit costs exactly what a whole one costs: 1 draw + shadow, nothing made or freed.
**Measured** (`tools/armour_hits.mjs`, a thumb held on the right pad, iPhone 13, hits per rounds fired):

| | before: standing | before: flinching | build 2: standing | build 2: flinching |
|---|---|---|---|---|
| auto rifle 5 m | not measured | 21 of 30, 1 plate off | 30 of 30, 26 off | 25 of 30 (27 off) |
| auto rifle 12 m | 17 of 30, 2 off | 16 of 30, 2 off | 30 of 30, 26 off | 26 of 30, 29 off |
| auto rifle 25 m | 17 of 30, 3 off | 16 of 30, 0 off | 30 of 30, 29 off | 24 of 30, 23 off |
| pistol 5 / 12 / 25 m | 10 of 22, 6 of 14, 4 of 21, 0 off | 3 of 15, 3 of 22 | 20 of 20, 16 of 16, 18 of 18, 27-30 off | 16 of 18 (5 m) |
| minigun 5 / 12 / 25 m | 3 of 31, 5 of 19, 7 of 31, 0-1 off | | 31 of 31, 23 off; 19 of 19, 15 off; 25 m not measured | |

Blasts (share of the plates that fall): grenade at her feet 56 %, 1.5 m away 25 %, 2.5 m 6 %; rocket on the chest 85 %, at her feet 44 %. Hips in a throw (60 frames a second): 12-15 cm per frame at most, the speed of the fall itself (25 cm when a car hits her at 13 m/s); from one frame to the next the step changes by 6-13 cm, only where she lands. Melee: a flick from 1.6 m and 3 m, and the button from 1.6, 3 and 4 m, end 1.4 m from her with a hit.

## Refitting the armour when the suit changes
All of it is in the first 40 lines of `src/12zzv_breaksuit.js`. Usually only the five name lists need a change.

**What it reads from the suit** (`usBuild` -> `S`): `S.P[i]` with `name`, `side` (1 left or middle, -1 right), `limb`, `seat` [t, degrees], `c`, `kit.p` (its points in the bind pose), `g` (seam group), `pin` / `pop` + `par` (index of the plate it sits on), `rod`; `S.nUnit` (parts before it are the back unit: never touched); `S.M[i]` = one matrix per part, written by `usPose` when `US.sec = US.T`; `S.D` (`L` limbs with `A`, `y`; `B` bones; `unit`); `S.k`, `S.skel`, `S.mesh`, `S.fit.sole`. Also `usArms`, `usBM`, `US.mat`, `US.flash`. If one of these goes, the target breaks. A part must stay one stiff piece on one matrix: plates skinned over several bones cannot be thrown.

**How parts become pieces** (`bsuPieces`):
1. A wing (`pin`) or a lamp, tab, flap (`pop`) goes with the plate in `par`.
2. `BSUJOIN` [name, joins]: fingers > `hand`; boot parts, toe, heel, buckle > `boot`; `knee piston` > `knee`; `chest strap` > `breast`; `rib strap` > `rib plate`; `shoulder strap` > `shoulder`; `thigh strap` > `thigh shield`. Same side; if the target name does not exist, the part is a piece of its own.
3. Everything else is its own piece, called `name L` / `name R`, or `name` if there is one.

**What a piece may do** (`g.cap` = its worst state):
| cap | which | why |
|---|---|---|
| 0 never moves | `BSUDARK`: spine | part of the unit's line. The GLOVES come off (Colin): `glove` is in `BSUUNDER`, spared until `cuff` + `hand` are gone |
| 1 only shifts | `bsuCover`: names in `BSUKEEP` (breast + breast seam, belt, clasp; side shield, hip skirt, hip + tail cover only in OLD), every part on limb `seat` or `hip`, and torso parts at t .18-.5 within 75 degrees of the front | Colin: chest and hip plates never fall. By PLACE, so a new name is still kept. If limbs or `seat` are renamed or left out, this rule goes blind: check it first |
| 3 falls off | all the rest | |

**Layers**: `BSUUNDER` (thigh base, calf shell, glove; hip skirt, hip + tail cover only in OLD) = dark shells, layer 0; plates 1; `tier: 2` and up. A piece is covered by falling pieces of a higher layer whose middle is inside its box + 2 cm, and cannot leave before them. New dark shells: add the name here, else shell and plate break together.

**Do it in this order**
1. `node tools/breakaway.mjs /tmp/x suit`: prints `stay on`, `fall off` (x parts) and `lies under`, then takes pictures of every step, front and back. Read the lists before the pictures.
2. Look for: a chest or hip plate under `fall off`; straps or small parts that are pieces of their own; shells missing from `lies under`.
3. Change the lists, run it again, then `suithits`, `suitreset` (must say furthest plate 0.00000 and `flying` 0 after ten).
4. Look at her with all off (`_uw.png`) and from behind (`_u3b.png`): chest and hips covered.

**Not checked with Colin's clothes under the suit.** The target is a copy of the `cyanbase` model made by `netPuppet`. If the clothes are separate meshes that are put on her elsewhere, look whether the copy has them.

## Perf panel, VEHICLES
DAMAGE STEP + / -, RESET, BLOW IT UP, BREAKAWAY DAMAGE on/off, LOOSE PANELS PULL THE STEERING on/off, BREAKAWAY CAR (CYAN / KURO), TOUGHNESS, PIECES STAY. The armour's are under HERO: ARMOUR TARGET (damage step, all off, damage on/off), ARMOUR (toughness, hits per chunk, plates in a chunk, suit break, throw, size in the air, blasts, hit shape, heals after, healing speed), SUIT HEALS. RESET puts both back.

## Traps
- Small curved pieces rock for ever on their box corners: `brkBodyStep` brakes and rests whatever only wobbles on the spot (`B.lie`).
- Never set `needsUpdate` on the car's buffers without a range (`brkUp`, `brkFull`): the other ranges would be lost.
- A part named `shield` starts the car's own petal show; the plates are called `armour ...`.
- `hcPose` writes the parts again on every fold, so the damage is put on top after it.
- Leaving a car has its own climbing-out moves (`12zzp`, `12zzs_sidein`): the throw goes round them (`SDI.real`, `GIO.out`).

## Test
`node tools/breakaway.mjs <outprefix> steps|look|hits|drive|throw|reset|suit|suithits|suitreset|suitrest [CYAN|KURO] [DAY|NIGHT|EVENING|DREAM]` (1-3 min each).

## Open
The armour is only on the target, not on the player's own suit; no tier 2 plates made. Not in races, city, fighting game or battle mode; not sent online; MAMMOTH and the plain body have no shield plates of their own yet.

## CARS BREAK HERE: every car, in any sandbox (`src/12zzv_carbreak.js`)
On now: `?sb=cubetrack`, `?sb=funtrack` (end of the file: standing cars + two RIVALS that set off when she drives, keep near her up to the flight, and come back on the road ahead of her; `FUNF`). **The one line that turns it on:** `carsBreakHere();` (once, at the top level of a part that comes after `12zzv_carbreak`, under the sandbox's own `if`). That alone makes her hero car and the buggy breakable (tried in `?sb=drive` with her car). Options, all optional:

| option | what |
|---|---|
| `cars: [{ kind, at: () => ({ p, yaw }), speed, lane, not }]` | empty cars; `kind` = `kuro cyan mammoth plain truck bike buggy`; `p` on the ground; with `speed` it drives; `not()` true = leave it out |
| `pilot(V, speed, lane)` -> `[x, y]` | the sandbox's autopilot as a stick; needed for cars with `speed` |
| `ready()` | the ground is there |
| `beside()` -> `{ p, yaw }` or null | where her own car comes back; default 3.6 m to her side |
| `home(p, yaw)`, `period()`, `side(p)`, `mine(V)` | the buggy's place now; a road that repeats every so many m of z; metres left of the middle (she is thrown the other way); told when her car is back |
| `floor()`, `pull(p, v, dt)` (2 = gone), `bar(x, z, y)` | the edge: below the floor `pull` has it; `bar` = the wall there (`rdBarAt`) |

- **Hero cars** use their real panels, each its own buffer. **Buggy, truck, motorcycle** are taken apart into their own boxes and tubes (`frySolids`), long ones cut across, and named by place (`fryRules`). The motorcycle is one skin, so it only comes apart into seven lumps.
- **Heat**: four bytes per point (`aFry`: burnt, hot, lit) written where the beam passes and read by the paint's shader. No extra draw. Pieces on the road keep their own copy.
- **Stages** by `core` / 60: .14 scorched + crooked, .38 smoke + hanging panels that drag sparks, .68 big pieces off + the engine cuts out, 1 a .55 s fizz, then `fryBlow`. About 1.75 s of beam. On touch the beam leans up to 13 degrees onto the car she faces.
- **Back** after 4 s: a folded crate (or a flat pile of plates) drops in, knocks its own wreck aside, unfolds. Never a scale-up. If she was in it, it comes back beside her once she stands on the road.
- **Caps**: a piece exists once per car, 150 lying about in all; asleep they cost nothing; a parked car nobody touches runs no springs.
- **Perf panel, VEHICLES**: CARS BREAK HERE ON / OFF, SECONDS UNDER THE BEAM, BACK AFTER, PIECES STAY. Debug: `JAX.fry` (`list() blow(i) hurt(i, 0..1) back(i)`). Check: `node tools/carbreak.mjs <outdir> beam:_kuro|mine:hero|touch|cost [DAY|NIGHT]`.
- **Limits**: the empty cars cannot be driven (the buggy can). The cannon does not fire from a seat: the cars' gun layout has the pistol only.

## REPAIR (Dec 24, `src/15zz_carrepair.js`)
Colin: "You go up to it, hold down the button, and maybe a robot comes out and repairs it while you're standing there. Or you set a robot off on repairing it, and if somebody comes over and blows up your robot, it stops."
- **Where**: beside (2.3 m) a bent or wrecked car that is hers to use: hero cars, buggy, fleet, 4x4, rambler. Not a car somebody drives, a rival's, or in a race. A wreck: the interact button says REPAIR. A car she can still get into: a second small button beside GET IN (`#rpbtn`). Gamepad Y / key G: tapped = GET IN, held .4 s = REPAIR.
- **Held** (within 4.5 m) = a wreck takes 6 s; let go or only tapped = it goes on alone, twice as slow. Less damage = less time, 1.6 s at least. The plate fills.
- **The job reads the car as it is** (`mndPlan`), nothing is stored: frame lumps + wheels (they fly home and stay put as loose bodies, `B.rp`), then `mndSwap` = the car itself stands there without panels, then panels, then armour (`brkHome`). So it can stop at any point and go on later. A piece that is no longer lying about comes out of the robot's hands.
- **The robot** = a second helper robot (`hrHelper`), at most three in the pool. Enemies stop it: `RPR.hp` 6 (bots' and drones' shots, enemy blasts, golems beside it; the bots pick it as a target). Then 3 s before the next one. Her own shots don't hurt it.
- **A wreck waits** `RPR.wait` 30 s while she is within 30 m (it was 4 s); she leaves, or calls her car = the new one comes as before.
- **Online**: 'rp' { k 1 at work / 0 off / 2 shot, p how far, a alone, g still a wreck, q x y z yaw } from the owner, once a second and at every change; 'rh' { to, d } = somebody's shot at it. Pieces: the owner's list (15j `ncrTake`), 3 -> 0 now flies home.
- Perf VEHICLES: CAR REPAIR ROBOT ON / OFF, seconds, alone x, wreck waits, hits. Debug `JAX.repair` (`go(i) hit(d) stat()`).

## EVERY CAR (Dec 23, src/12zzzzz_carsall.js)
Colin: "The vehicles I can't shoot them or blow them up. I'm on the race track." The race track (`sb=roads`), the drive lot (`sb=drive`) and the city street (`sb=street`) now call `carsBreakHere` for the hero car + the buggy; the race track also parks one more hero car to shoot.
The 4x4 and the rambler have no loose parts, so they take damage in `XB` (40 points: a grenade is ~15, a car round 2), burst into the panels of `crfCut`, and come back whole where they were parked after 4 s. A car somebody is riding is never hurt here (`xbLive`). The motorcycle doesn't break (it is being replaced).
Rounds from a car fly 210 m/s (7 m a frame at 30 fps): hit tests must step along the path, a fixed 8 steps misses the car.
### The car gun (src/12zz_carbody.js)
The crosshair sits `CARF.up` (.3) of the way from the middle of the screen to the top, clear of the car. `carLean`: what stands near the crosshair's line left / right (golems, cars) is hit at its own height, up or down, never through a wall; left / right stays hers.
On a pad the right stick held up no longer shoots; RB does.
