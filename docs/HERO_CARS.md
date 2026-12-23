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

## The order (seconds; the whole = 1.3 s, perf VEHICLES: HERO CAR UNFOLD TIME)
| when | what | folded, it lies |
|---|---|---|
| 0 - .36 | rear hoop, front hoop | flat round the tail box / the nose box (a rail) |
| .16 - .52 | the lids: out over the wheels, the outer half folds under = mudguards | as the lids of the two boxes |
| .2 - .56 | doors: slide out, swing up | flat under the floor |
| .28 - .56 | roof rails, rear stays | along the rear hoop's legs |
| .42 - .82 | bonnet up, its sides fold down, the face folds down | flat in the nose box |
| .5 - .92 | tail sides, shield, luggage | flat in the tail box; luggage in the hole under it |
| .56 - .9 | bumper, its ends, skid plate | pushed back under the nose |
| .54 - 1.0 (KURO) | pipe frame slides out of the nose, the turbo tank and the red hose grow onto it | under the nose |
| .56 - .92 (KURO) | tail plate, side pipes, dash with its pink strip | flat in the tail box; against the floor; under the cowl |
| .8 - 1.2 | tusks swing round, fur puffs out, mirrors, antenna, pink lights | turned back under the nose |

## Per hero
| hero | set | parts of their own |
|---|---|---|
| MAMMOTH | `hcMammoth` | mammoth mural doors, 34 face, white bumper + bull bar + skid plate, two tusks, fur roll, mammoth-head shield at the back, luggage, roof lamps, pink light bars |
| KURO | `hcKuro` | 28 doors with stickers + graffiti, low sloping nose with lamps, scoop, radiator + turbo tank + red hose on a pipe frame in front, side pipes, two pink cans, nets in the side openings, a pale dash with a pink strip (her black head stands against it from behind), tail plate + spoiler, four mirrors |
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
