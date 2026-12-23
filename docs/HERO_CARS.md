# THE TRANSFORMING HERO CARS

Colin's idea (Dec 22): a bare chassis stands there (wheels, a seat, very short sides). A hero gets in and it unfolds around them into that hero's own car; it folds back when they get out.
His pictures: `images/reference/vehicles/hero_cars/`. Code: `src/12zzm_herocar.js`. Find it: dev menu, VEHICLES, TRANSFORMING CAR (`?sb=drive&car=hero`); it also stands in the drive lot, on the road kit (`?sb=roads`) and in the city street (`?sb=street`).

## How it is built
- One car (`VEHD.hero`) on the shared vehicle base (`12zv`): driving, springs, drift, boost, getting in and the camera are not ours.
- A hero's body is a list of parts. Each part is modelled OPEN, in place, and has `at` (its steps, in seconds) and `pose(q)` (where it is while each step runs 0 to 1). `par` = the part it hangs on. `thud` = how hard it lands.
- All parts are in one mesh. A fold moves the points on the CPU; at rest nothing is written. One draw for the body, 9 for the whole car (body, pink lights, arms, springs, 4 wheels, steering wheel).
- The paint is one 1024 atlas per hero with the same cells in each: `python3 tools/herocar_atlas.py <folder with the painted sheets>`. The ink line is in the mesh (each part's shell, pushed out and turned inside out).
- The jump jets and the flips fire out of four nozzles under the floor (`HCNZ`), the boost out of the two exhaust tips.
- Parked and more than 29 m away it draws without ink shells, tyre lugs and small bits (16.8k to 8.4k triangles, perf VEHICLES: HERO CAR FAR AWAY).
- The seat rises for small heroes, so every head is at the same height above the bonnet and the rear plate.

## WHOLE or a CRATE (Colin, Dec 23)
His words: "The car should either be sitting there AS A CAR, or unfold out of a CRATE, not like a seat sitting there." So a hero car rests in two ways only. `HC.rest` says which: `'car'` or `'crate'` (`''` = the old SEAT switch). The seat and the bare chassis are only passed through.

One clock, `HC.sec`:

| clock | what stands there |
|---|---|
| -2.2 | the closed CRATE, 46 cm. -2.2 to -1: lid flips back, walls drop open, the base grows out, the seat's back swings up, the walls fold up as the base's skirts |
| -1 to 0 | floor + sills slide out, nose + tail come out like drawers and spread, the wheels swing out flat, stand up, swell, and lift it |
| 0 to `S.end` (2.6) | the show below |
| `S.end` | the WHOLE CAR. `hcSpawn` puts it down like this; getting out leaves it like this |

**Perf VEHICLES: HERO CAR START** (cars that are PLACED): WHOLE CAR / CRATE (opens when she walks up to 7.5 m) / SEAT (old). Saved as `jax.herocarstart2`.

**The throw** (`hcThrow`, `hcFlyTick`, 12zzm). The vehicle button (hold it: BIKE / JET / CAR), key Y, or CAR on the pad's quick bar. It goes where the camera looks, `HCTH.off` to the side so she does not stand in front of it; lands with weight; `HCTH.beat` s as a crate with its lamp blinking (`hcBlink`); then all of it in one go, `HCTH.show` s (2.3). `hcRoom` finds the place: level, free, its side to her if it fits; nothing within 7 m = "NO ROOM FOR A CAR" and she keeps it. She can get in from the seat on; it finishes round her. One hero car: a new throw takes the old one away.

**The crate's look.** That car's own paint, a car sticker on lid + sides, hazard corners: cells `crateL` / `crateS`, painted into the free corner of every atlas and its ink layer by `python3 tools/herocar_crate.py`. Run it again after rebuilding an atlas.

**Put away** (`src/12zzs_carcrate.js`). On foot beside a car: the square button over it, key P, or D-pad DOWN, held `HCK.hold` s. It folds back to -2.2, the crate hops into her pack (`HC.away`). Not while someone is in it, it moves or it burns. Dents are gone when it comes out again. Off on the cube track, the breakaway lot and in the paint shop.

**How she gets one.** One charge, the vehicle button's (`VCB.charge`, 05s). Volts fill it; the `carcrate` pickup fills it at once: a rare drop from crates (2 of ~105) and tanks (4 of ~123), one for every `HCK.streak` (12) kills in one combo, one on a stand in the drive lot. None drop while she has one ready. In the drive lot + god mode the button is always ready.

**Other cars** (`src/12zzs_cratecars.js`): buggy, RAMBLER, 4x4. They have no folding parts, so their mesh is cut into panels of about .7 m (`crfCut`; the wheels stay whole). From the ends and the roof to the middle, each turns inward and goes in at the top of an open crate under the car; a panel closes up on itself at the mouth. Thrown, it runs backwards. The panels exist only while it runs. Her pack holds ONE crate: `CRF.held` = which car is in it. Perf VEHICLES: OTHER CARS FOLD AWAY.

Debug: `JAX.carCrate`, `JAX.crateCars`, `JAX.heroCar.HC.dbgDt` (a fixed step for the car's clock, 0 = frozen).

## Hover
The float, buttons and water trigger are 12zzb / 12zzn (`HVHC`, `HVFOLD.hero`). While `V.hv.live` the wheels belong to 12zzb and `hcTick` keeps its hands off them. The mudguards (`hov: true` parts, `HCSH.hv` = how far it is folded) swing down over the empty wheel arches. It folds into hover only once a good half of the car is built; got out of while afloat, first the wheels come down, then the car folds.

## The show (seconds; 2.4 s in all, perf VEHICLES: HERO CAR UNFOLD TIME; she can drive off at once, the rest locks on the way)
A hero's own list of parts is plain (what folds where). `hcShow` turns it into the show: it stretches the steps, cuts the big plates into panels, adds the engine, struts and latches. Its numbers: `HCSH`.
| when | what |
|---|---|
| 0 - .5 | the seat swings from the door side to the front; the wheels shoot out and swell one by one (`hcPop`) |
| .1 - .7 | hoops up; the engine rises, two covers flip on, six trumpets pop, the headers, the fan |
| .15 - .95 | the body rises on its springs (its rest length grows) |
| .3 - 1 | the lids fold out over the wheels = mudguards; roof rails, rear stays; struts push the nose + tail open |
| .8 - 1.5 | doors: the lower middle swings up, the ends slide out from behind it, the upper row flips up front to back |
| .8 - 1.6 | bonnet: up, its front flips forward, its sides flip out; nose sides, the face + its two ends |
| .9 - 1.8 | tail sides, shield in four petals (Mammoth) / tail plate in three (Kuro), luggage, cans, mirrors, bumper, pipes |
| 1.5 - 1.9 | steel latches snap over the seams, front to back |
| 1.98 - 2.3 | THE SLAM: tusks (Mammoth), turbo + red hose (Kuro), bumper (the plain car) |

- Every seam lights hot pink as it closes and goes out in .4 s; the big ones throw sparks + dust and knock the springs.
- Plates stop hard and spring back a little (`hcHard`).
- The engine, struts and covered parts are only drawn during the show (three triangle lists over the same points: all / open / far).
- The camera goes slowly round to her side and back, no shake; any stick, key, button or touch ends it (perf: HERO CAR CAMERA ARC).

## Per hero
| hero | set | parts of their own |
|---|---|---|
| MAMMOTH | `hcMammoth` | mammoth mural doors, 34 face, white bumper + bull bar + skid plate, two tusks, fur roll, mammoth-head shield at the back, luggage, roof lamps, pink light bars |
| KURO | `hcKuro` | (his sheet `kuro_sheet_02.webp`) low wide 80s hatchback cut open: eyes across the bonnet, scoop, square pink headlights, three lamps with a glowing X, intercooler + two fat pipes, tube bumper, splitter with fins, demon + 28 doors, bolt-on flared arches (`hcArch`), side pipes with a canister, small wing, spare with the horned skull, plate, pink exhaust rings, tank + luggage, two aerials, skyline screen, a skull that swings under the mirror. Road tyres on deep pink rims, the back pair 1.2 wide (`road`, `rearW` in `HCSETS`) |
| everyone else | `hcPlain` | plain worn plates, round lamps, white bumper |

A new hero: paint the sheet, add a row to `tools/herocar_atlas.py`, write `hc<Name>()` from the shared pieces (`hcLids`, `hcCage`, `hcDoor`, `hcNose`, `hcTail`, `hcMirror`) and add it to `HCSETS`.

## The sounds (all recorded, CC0, already in the game; heard within 30 m)
| moment | sound |
|---|---|
| it starts, and half way | `SFX.mech.servo` |
| a big part locks (`thud` .7 and up) | `pad_latch` + a low `clang` |
| a middle part (.3 - .7) | `imp_metal` |
| a small part | a high, quiet `clang` |
| everything is locked / folded | `SFX.mech.lever` |

Never two part sounds within 45 ms. Every part that locks also knocks the springs down (`hcThud`; capped, so they never bottom out).

## Checking
`node tools/herocar_shots.mjs <out prefix> ['sb=drive&car=hero'] [hero] [full|ride|park|pad|slide]`: every step as a picture, the draws, the errors. `pad` = a pretend gamepad: in, gas, boost, e-brake, hop, jets, flip, brake, out. `slide` = a slide tackle into it, the seat, wide + tall screen.

## Per-hero wheels + what is alive
- `HCSETS.<hero>.road` = road tyres (`hcWheelGeo(R, W, true)`), else the mud tyres; `rearW` = how much wider the back pair is. `hcOwn(id)` swaps them with the hero.
- Mud tyre blocks: 19 a side, each bent over the crown, round the shoulder and down the wall. The ground between them is `ink`.
- STEERING WHEEL + HANDS: 12zze (`hgColumn`) slides the wheel to the hero's reach once per hero, at most .5 m from `wheelPt._c0`. The `vehPose` wrap sets `_c0` again when the seat has risen (seat lift included) and clears that hero's cached column. Without it the wheel stays too low and the hands sit in the lap.
- `hcLive` is ONE small mesh written every frame within 26 m: the steering wheel with the hero's hub, and what hangs or flies (`live: 'skull'`, hung at `at`): a pendulum pulled by what the car does. It takes the place of the old steering wheel mesh, so a hero car stays at 9 draws.
- KURO's atlas: `python3 tools/herocar_sheet.py kuro` (cuts the drawings out of his sheet, draws the rest).
- Main city: the new vehicles are off there (`VEH.on`: only the drive, roads and street sandboxes), so the crate can not be thrown there yet.

## One size per hero (`geo`)
- `HCSETS.<hero>.geo` changes any number of `HCB0`: wheelbase, track, tyre R, ride height, nose + tail box, door, seat, head height, hover height, collision length. `hcSize` puts it in `HCBX`, `hcFit` moves the shared chassis, its folding, the engine show, the seat + the crate into it, `hcOwnSize` hands the wheels, seat, steering wheel, jets + box to the driving base. No `geo` = the first cars' size.
- KURO's numbers are read off the side view of his sheet (wheelbase : tyre 3.2, length : height 2.8). The long body's own pieces: `hcFlank` (skin with a round wheel cut-out), `hcFlare` (angular bolted flare), `hcCageLow` (raked cage). How tight a car turns does not depend on its wheelbase (`arcR`, 12zv).
- A small hero is lifted by the seat (`head` = where the head ends up), so keep a seat's back low: it rises with the seat.

## Later: a weapon on the back
Every hero car has a mount behind the cage (`hcMount`: a flat plate on a bar, four latches). Colin's idea: "everybody has a custom weapon, and when you get a power-up it builds itself" (CYAN's = the reactor on his sheet). Not built.

## CYAN's car (`hcCyan`)
- Off the sheet's side view: wheelbase : tyre 2.8, length : height 2.2; the cab far forward, the body lifted. Art: `python3 tools/herocar_sheet.py cyan`.
- THE FLAG (still `live: 'scarf'`, `hcCloth`, numbers in `HCCL`; Colin: not a scarf on the cage, a flag on a long buggy antenna at the back): tied along the top of the tall whip (`at` = its tip, `down` = the hoist), almost no gravity (`g`) + a light breeze (`wind`), so it floats when parked and streams with speed. `cl` = what it must not pass through.
- A door plate needs 10 columns (`plate(..., 10, 5)`): the show cuts it in three and wants a middle one.
- The scarf also goes along with `HCCL.carry` of the car's own up + down (else it stands up like a flag in a jump). `geo.ex` = how far apart the bumper parts sit, `geo.coil` = coil size: both so the pink coils show from the front.
- The hover nozzles are hidden while the wheels are down (`HCSH.hv`): 9 draws driving.

## DAMAGE LATER (Colin's rule, Dec 23; nothing is built yet)
Colin wants: shield plates come off first, then panels shift and sit crooked, then the car blows up into its pieces. **So every panel stays its own movable piece, with its own pivot. Never merge panels for good.**

**Where it stands today.** One mesh, one draw, but not one lump: every part keeps its own range of points (`S.R[p.i]`, ink line included) and its own matrix (`p.M`). `hcWrite` moves one part alone. So a tilted or flying panel needs no new mesh and no new draw. The list per car: `hcSet(HCSETS.<hero>).parts` (`name`, `up` = what it hangs on).

**Can come off or tilt, on every hero car**
| piece | made of | what goes with it |
|---|---|---|
| door L / R | 6 plates: middle, 2 `door end`, 3 `door top`, 2 hinges | nothing else (the mirror hangs on the sill) |
| bonnet | middle, front, 4 sides, 4 hinges | **the whole nose**: `nose side`, `face` hang on it |
| nose side L / R | 2 plates each | |
| face (grille) | middle + 2 sides | |
| tail side L / R | 2 plates each | |
| front bumper | 1, more on some cars | see below |
| front hoop, rear hoop | 1 each | the rear hoop takes roof rails + rear stays |
| roof rail, rear stay | 2 + 2 | |
| weapon mount | plate + 4 latches | |
| mirrors, antennas | 1 each | |
| nose + tail lids | 4 pairs | on KURO + CYAN they hang inside, hardly seen |
| 4 wheels | own meshes | arms + coil springs are two more meshes, drawn to the wheels each frame |

**Per car**
| car | more loose pieces | hangs on |
|---|---|---|
| KURO | 4 arches, 2 rails, 2 sills, 2 side pipes, splitter, wing, tank, luggage, rear bumper, 4 markers | front bumper takes the intercooler, 2 fat pipes, 3 X lamps. Tail plate (3) takes the spare wheel |
| CYAN | 4 arches, 2 rails, 2 sills, 4 round headlights, under bar, rear bumper, 2 cases, screen box, side bags (4), 2 extra mirrors, 4 markers | the headlights hang on the face, the intercooler on the front bumper, the back bags on the tail plate (3) |
| MAMMOTH | rear shield (middle + 4 petals), skid plate, 2 tusks, 3 furs, 2 bumper ends, lamps, luggage. The 4 lids are the mudguards | the front bumper takes the tusks, its ends and one fur |
| the plain car (all other heroes) | lamps. The 4 lids are the mudguards | |

**Cannot come off today, and why**
| what | why |
|---|---|
| a bonnet alone | nose sides + face are its children, a child follows its parent. Give them `par: 'front'` for damage, or let a loose part keep its own matrix |
| core, floor, sills, front + rear frame, seat | the chassis: everything hangs on it and the hero sits in it. Best kept as the wreck |
| shield plates | only MAMMOTH has one (`shield`, at the back). The others need new plates: a car part list entry each |
| KURO's square headlights, all tail lights, number plates, stickers, chips, hub art | paint, or built into the plate they sit on. They leave with it |
| bonnet scoop, dash screens, bucket-seat sides | same kit as their panel |
| steering wheel, hanging skull, scarf | one small `hcLive` mesh written each frame. They can be hidden, but have no pivot of their own for flying off |
| hot-pink light lines | they follow their own part, but a part that flies far should have its line switched off |
| the engine | it is only drawn during the show (`tmp`). Bonnet off today = an empty nose. Its triangles are there: keep it in the list once the bonnet is gone |

**What the damage build must add** (all in `hcPose` / `hcWrite`)
- `hcPose` writes only parts that move and knows nothing of an outside push: a part needs a damage matrix (tilt, or "loose" with its own flight) on top of `p.pose(q)`.
- The fold must not run over it: before folding back, tilted panels go straight, missing ones stay hidden.
- Pieces that fly live in the car's space: write them relative to the car, or they drive along with it. The mesh's bounds must grow with them, or they vanish at the screen's edge.
- Hits land on the whole car, not on a panel. Picking a panel = the nearest `p.mid` to the hit.
- Far away (over 29 m) the car draws the short list: small bits are not there.

**Rule for every new car:** a new panel = its own `hcP` with its pivot at its real hinge or bolts, a closed back side (`hcFlank`, `plate` have one), no two panels in one kit, and nothing important hanging on a panel that can go.

## GETTING IN (`src/12zzs_getin.js`, all open cars; perf VEHICLES: GETTING IN)
- Colin did not notice it: the car opened from the first frame and the camera swung to the far side. Now one move: RUN (her run clip, or the slide still going) to the side of the seat, VAULT (a hand planted, legs first), DROP: the car dips, the hands go to the wheel, and **the drop starts the unfolding** (`hcTick` asks `gtiHolds`).
- .6 s from the jump to the seat + up to .42 s of running from the side (longer from the nose or tail). A stick or gas still held after .25 s = 1.7 x quicker. She can drive about half a second after the drop, on the bare chassis, while the rest unfolds.
- It wraps `sdIn / sdStep / sdPose / sdBack` of 12zzs_sidein; getting OUT is that file's own. A car with a bar over either side keeps sdKeys' path under it; a folded hero car and an open one have their own keys (`gtiKeys`).
- The camera stays on her side (`GTI.side`, `near`, `look`), then goes round behind; a hero car's slow arc runs on the same side.
- `JAX.getIn.at = s` holds the move at a moment (for pictures).

## RODEO's truck (`src/12zzr_rodeotruck.js`, built Dec 23)
Colin's words: "An actual country truck, boxy, retro... but cyberpunk, our style, post-apocalyptic. One of those big antlers on the front."
- Sheet `images/reference/bigpush/vehicles/rodeo_truck.webp`, paint `tools/herocar_rodeo.py` (+ `_ink` for the paint shop), contact sheet `images/feedback/bigpush/vehicles/rodeo_truck.jpg`.
- Only a list of parts and sizes on the shared hero car: 138 parts, 20.5k triangles near, 9.9k far, no draws of its own. The mud flaps swing in the small live mesh (`RTF`, `RTS`). The boost flames come out of the two stacks (`geo.pipe`).
- A child part can hang on one named part: set `L[i].upP`. Parts named `tusk` or `splitter` slam on last.
- The crate of EVERY hero car had its tail and its grille sticking out: both ends now fold inwards (`hcBase`).
- She has no wings of her own for flying yet (she gets the plain set), and no shield plates in `?sb=breakaway`.
- Checks: `tools/vehicles/view.mjs` (5 s, no game), `tools/vehicles/show.mjs` (the showroom piece + paint), `HERO=rodeo node tools/carbreak.mjs <out> mine` (she breaks, blows up, comes back), `tools/herocar_shots.mjs ... rodeo pad`. That last one's "folded back" step fails for every hero since cars stay whole by default: old test, not the car.
- `src/12zzr_vehshow.js`: `vshCar('<hero>')` makes any hero car a showroom piece (UNFOLD, FOLD, BREAK).

### The real clips (GTC, same file; perf GET IN VAULT: REAL CLIPS / POSED (2797))
- `dance_getin_vault.json` (Mixamo "Jumping", one LEFT hand planted): her body from .27 to .8 s of the clip, on the car's own path (`gtiKeys`), handed over to the seated pose between .5 and .84 of the jump. `gtcMirror` makes the right-hand version at load; the hand by the seat back is always the one that plants, held there by IK.
- `dance_getin_sit.json` ("Stand To Sit"): only the curve of the back folding and rising is read from it (`gtcFold`), in every car.
- Retargeted once per hero, before she needs it (`gtcReady`, 3-7 ms headless). Not there yet = the posed move of 2797. Cars with a bar over a side keep the path under it and only take the sit.
- Read the hips BEFORE moving root: `getWorldPosition` refreshes the matrices, so `root.position.add(to).sub(hips.getWorldPosition())` sends her to the world's origin.
- `GTI.near / low`: closer and lower. `GTI.lit`: the self-light of heroes and vehicles x 1.9 while she gets in, then it eases back.
