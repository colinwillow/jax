# Track power-ups (`src/12zzs_powerups.js`, debug `JAX.powerups`)

- **Clutch** = the pickup: a pink spindle between three bone fangs. Drive through: the plates break off and fly into the car. Back after 6 s. Taken while one is already held = +35 % boost.
- **Scrap chips** = trails; each adds 5 % boost (`TPU.chip`), the bell climbs with a run of them.
- One held at a time, never the same twice running:
  - `over` OVERDRIVE, 3.2 s: two turbines; top speed x1.42 on top of the boost, the tank stays full, runs enemies over.
  - `wasp` WASPS: 3 seeking rockets, faster than any car; with nothing to seek they follow the road.
  - `burr` BURRS: 3 mines behind, armed ~.7 s after they settle, 30 s, 6 at most.
  - `rip` RIPPER: a rotary gun, 6 s, turns to targets and fires by itself.
- **Use**: the round button left of the grenade button, `E`, pad `B` (only while one is held; `R3` always boosts).
- One mast + one head per ride, `TPU.at[id] = { p: [x, y, z] foot, r: rise, s: size }`. A new car needs a line there (else the buggy's). The unfold is in `tpPose`: each stage has its own part of 0..1. The parts are modelled OPEN; `uMv`: x = swing folded, y = spin, z = rise, w = slide folded.
- Switches: VEHICLES > TRACK POWER-UPS, GIVE A POWER-UP.

## The placement list (any road)

`road.put = [{ k, s, u, y, n, gap, u1, y1, Y }]` on the road record, set before the road is on:

| | |
|---|---|
| `k` | `'pick'` a row ACROSS the road, `'chip'` a trail ALONG it (`'hive'`, `'flyer'`: next build, skipped now) |
| `s` | metres along from sample 0 |
| `u` | metres to the side, + = the driver's right |
| `y` | metres over the normal height; `Y` = a fixed world height instead |
| `n`, `gap` | how many, metres between (pick 3 x 3.2, chip 8 x 4) |
| `u1`, `y1` | chip: side / height at the end |

No `put` = `tpAuto`: a row about every 230 m on the straightest bit near, chips along the inside of bends, chips + one clutch on the arc over every gap.
Loops and pieces off the X / Y / Z arrays: `road.at(s, u, y, outPos, outUp)`.

## Cost

3 instanced draws idle (clutch cores, plates, chips), about 3 to 7k tris near a row. In use +2 (mast, head), +1 flame, +1 mines, +2 a rocket. Clutch 616 tris, chip 120, mast 706, heads 818 to 1,498. The guns' own painted material; its instanced variant is compiled under the loader.

## Handover (build 1 = 2775; build 2 = the hives, not started)

**The order for build 2** (Colin, through the orchestrator): hives, 3 to 5 a lap, on the outside of straights and over the road at a jump, with a few flyers that cross your line. One shot down = a pickup and chips spill on the road ahead. Ignoring them costs nothing much. Asleep until near, about 8 enemies awake at most. Enemies cyan, ours pink. Normal death effects. The whole job: at most +12 draws and +10k tris in view on LOW, no new program in play.

**Where it plugs in**
- `tpBuild` skips every `k` but `pick` and `chip`: read `hive` / `flyer` from the same list there; `tpPos(road, s, u, y, out, up)` gives the world point.
- A spill: `tpPut('chip' | 'pick', pos, up, 0)`. These come back after 6 s like the rest, so a one-time flag is needed.
- WASPS and the RIPPER take their targets from `homingTargets` (09): `golems` and the hubs of awake hives (`HIVE.live`, 05d). BURRS and OVERDRIVE only look at `golems`.
- The drive lot and the roads have no enemies today, so there is nothing to seek yet.

**Agreed with the roads worker (12zzt_funtrack.js)**: `RD.roads[0]` = the lap, then `cut1`, `cut2`, each with its own `.put`; `RD.roads[0].at` knows the loop and the lake. Over the lake GP is set but it is water, not a jump: go by `.put` there. They keep the ground for a hive flat and free of trees.

**Tested** (headless browser, drive lot page): every kit on the buggy, RIPPER on the hero car and the rambler, WASPS on the 4x4, BURRS on the bike; the unfold stage by stage; pickups and chips taken while driving; OVERDRIVE 65 m/s from 33, old values back after; rockets out to 72 m; mines landing and arming; the HUD button upright on 390 x 664; day and night.

**Not tested**: a phone; a real gamepad (B); the button lying sideways; the RIPPER, rockets or mines against a living enemy; the jump arcs driven; hero cars other than KURO's; `road.put` and `road.at` with real data; `?sb=roads`. Online, other players do not see any of it.

**Weak**: rockets and mines find the ground with `floorBelow`, so in a loop they fly and fall as on flat ground. OVERDRIVE runs enemies over but does not soften walls. The RIPPER fires by itself and does not use the crosshair. On the 4x4 the minigun arm stays out beside the new mast.
