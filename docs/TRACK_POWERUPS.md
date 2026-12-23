# Track power-ups, hives, chips, balloons

`src/12zzs_powerups.js` (`JAX.powerups`), `src/12zzs_trackhives.js` (`JAX.trackHives`), `src/12zzs_chips.js` (`JAX.trackChips`), `src/12zzs_balloons.js` (`JAX.balloons`).

- **Clutch** = the pickup: a pink spindle between three bone fangs. Drive through: the plates break off and fly into the car. Back after 6 s. Taken while one is already held = +35 % boost.
- **Scrap chips** = trails; each adds 5 % boost (`TPU.chip`). See Chips.
- One held at a time, never the same twice running:
  - `over` OVERDRIVE, 3.2 s: two turbines; top speed x1.42 on top of the boost, the tank stays full, runs enemies over.
  - `wasp` WASPS: 3 seeking rockets, faster than any car; with nothing to seek they follow the road.
  - `burr` BURRS: 3 mines behind, armed ~.4 s after they settle (or on touch), 30 s, 6 at most.
  - `rip` RIPPER: a rotary gun, 6 s, turns to targets and fires by itself.
- **Use**: the round button left of the grenade button, `E`, pad `B` (only while one is held; `R3` always boosts).
- One mast + one head per ride, `TPU.at[id] = { p: [x, y, z] foot, r: rise, s: size }`. A new car needs a line there (else the buggy's). The unfold is in `tpPose`: each stage has its own part of 0..1. The parts are modelled OPEN; `uMv`: x = swing folded, y = spin, z = rise, w = slide folded.
- Switches: VEHICLES > TRACK POWER-UPS, GIVE A POWER-UP.

## Chips

- A row of ten slots under the boost gauge. Every chip = one step up the C major scale over a slap of metal; the tenth = the jackpot and a **SUPER BOOST**, kept until used, 3 at most (a fourth fills the tank). The next ten start a tone higher, twice, then back.
- **SUPER BOOST**: the next boost she STARTS is it, whatever the input (flick, B / R3, the bike's). It works on an empty tank. 4.5 s, buggy 61 m/s (a boost: about 46), magenta flame, pink wake, its own roar. The brake ends it. Never together with OVERDRIVE. Switch VEHICLES > SUPER BOOST: THE NEXT BOOST / TAP THE CHIP ROW / Q; the row and Q work in both.
- **Spill**: a guard's nip drops 3; a blast that isn't hers, the speed gone at once (a wall, a stomper) or the rescue drone drops 5. They fly ahead of the car, can be caught for 3 s. Stored supers are never lost.
- Trails on the closed lap (`tcpAuto`): ten through every real bend, leaning in to the inside edge; up a ramp's edge and over the gap; a weave on long empty straights. Switch: VEHICLES > TRACK CHIPS (OFF = the old chips and sound).
- Sounds: `tools/sfx_chips.py` (sources in `audio/AUDIO.md`). A ten-chip run: `images/feedback/trackchips/ten_chip_run.mp3`.

## Balloons

- Thick patched rubber: a smiley with crossed eyes, a bitten doughnut, a blimp that sells air ("BUY AIR"). Each carries a power-up in a cage. They lean in the wind of a passing car.
- **LOW** (cage 4.2 m up, tied to the road): shoot it. It bursts, the cage hops on up the road at 62 % of her speed (26 m/s at most) and drifts to her lane: drive through it = the power-up + 3 chips. 9 s, then it is gone. Drive through the string and it snaps: the balloon floats off, 8 s to shoot it.
- **HIGH** (over a jump, or 7.2 m up on a straight = the up jet): fly through it = the power-up + TEN chips, so always a jackpot.
- Any bullet, blade or blast bursts one (`hiveAt` / `hiveHurt`, `explode`); a seeker goes for one when no enemy is ahead.
- **Aim from the wheel** (`carAim`): the crosshair rests on the road, a balloon hangs ~14 degrees over it. So one roughly straight ahead (`BLN.yaw`, `BLN.up`, 70 m), in clear view, takes the shot. A robot or a hive at the crosshair wins.
- Placement: `{ k: 'balloon', s, u, y, h: 'low' | 'high', b: 0 smiley | 1 doughnut | 2 blimp }`; `y` = the cage over the road (4.2 / 6.5), `Y` = its world height instead (over a gap), `free: 1` = no string. 16 at most on all roads (8 smileys, 8 doughnuts, 4 blimps in sight). The closed lap without a list gets `blnAuto`: 10.
- They come back 24 s after use, once she is 90 m away. Cost: 4 draws with two shapes in view (one a shape, one the cages, one the strings), 1.4 to 2.1k triangles each, no new texture or program. Switch: VEHICLES > BALLOONS.

## Hives

- Up to 5 a lap, 330 m apart at least. Three kinds: `side` beside the road, `over` hanging from a gantry (drive under), `on` in the middle of the road with a trail of chips round it (never more than one).
- 5 hp. Shoot it or ram it: `side` = a power-up + 5 chips, `over` = 12 chips, `on` = a power-up + 12 chips, all flying into the car. Its guards pop with it. Ramming costs 14 % speed, in OVERDRIVE nothing.
- 2 or 3 guards each (the game's flyers, small, no bomb). They sit on the hive, line up across the road as you come, chase you, nip ONCE (6 % speed, 8 % boost) and go home. 8 flyers in all, reused.
- Asleep past 170 m, hidden past 240 m. A dead hive is back after 40 s once the car is 170 m away.
- It is a real hub of 05d (`HIVE.live`), so every gun, blast, WASPS and the RIPPER find it. The first WASP goes for the hive, the rest for guards.
- Needs TRACK POWER-UPS on. Switch: VEHICLES > TRACK HIVES. Numbers at the top of the file (`THV`).
- **Keep a live hive ONE mesh**: the far cull (12f) hides any group of 2+ meshes past the fog's end, 57 m on the track. Its wreck base joins the group only when it dies.

## The placement list (any road)

`road.put = [{ k, s, u, y, n, gap, u1, y1, Y }]` on the road record, set before the road is on:

| | |
|---|---|
| `k` | `'pick'` a row ACROSS the road, `'chip'` a trail ALONG it, `'hive'` |
| `s` | metres along from sample 0 |
| `u` | metres to the side, + = the driver's right |
| `y` | metres over the normal height; `Y` = a fixed world height instead |
| `n`, `gap` | how many, metres between (pick 3 x 3.2, chip 8 x 4) |
| `u1`, `y1` | chip: side / height at the end |
| `um`, `ym` | chip: how far the middle bows out sideways / up (a trail through a bend, an arc) |
| `h`, `kk` | hive: `'side'` (default) / `'over'` / `'on'`; its scale (1.8 / 1.7 / 1.55). `n` = guards (3). `side` with no `u` = 4 m off the road's right edge |

No `put` = `tpAuto`: a row about every 230 m on the straightest bit near, chips along the inside of bends, chips + one clutch on the arc over every gap. Then `thvAuto` adds hives, on the closed road named `loop` only: on straights, in clear sight from 60 m back, never near a jump or on the bridge.

Example for a road with its own list (`?sb=funtrack`): `{ k: 'hive', s: 900, h: 'side', u: -14 }, { k: 'hive', s: 1500, h: 'over' }, { k: 'hive', s: 2300, h: 'on', n: 2 }`. Nothing is added by itself there. Put a chip trail round an `on` hive and see to the sight and the jumps yourself.
Loops and pieces off the X / Y / Z arrays: `road.at(s, u, y, outPos, outUp)`.

## Cost

3 instanced draws idle (clutch cores, plates, chips), about 3 to 7k tris near a row. In use +2 (mast, head), +1 flame, +1 mines, +2 a rocket. Clutch 616 tris, chip 120, mast 706, heads 818 to 1,498. The guns' own painted material; its instanced variant is compiled under the loader. Textures: about +4 MB on the drive lot (143 MB without, over the 135 MB LOW line already, so the DEGRADE step comes either way).

Hives (roads page, LOW, 45 m before each, switch on against off): +6 to +7 draws, +6.6k to +9k tris. Hive 2,359 tris. The flyers' and the hive's programs are compiled under the loader. Textures: about +4 MB on the drive lot (143 MB without, over the 135 MB LOW line already, so the DEGRADE step comes either way).

## Handover (build 1 = 2775 / 2776; build 2 = the hives, 2788)

**Agreed with the roads worker (12zzt_funtrack.js)**: `RD.roads[0]` = the lap, then `cut1`, `cut2`, each with its own `.put`; `RD.roads[0].at` knows the loop and the lake. Over the lake GP is set but it is water, not a jump: go by `.put` there. They keep the ground for a hive flat and free of trees.

**Tested** (headless browser): build 1: every kit on the buggy, RIPPER on the hero car and the rambler, WASPS on the 4x4, BURRS on the bike, the unfold, pickups while driving, the HUD button on 390 x 664. Build 2, `?sb=roads`, buggy, 30 m/s: a full lap with hives on; WASPS on all three kinds; RIPPER on all three; OVERDRIVE through the `on` hive; BURRS on the chasers; the car's own gun and a plain ram on the `on` hive; a dead hive coming back; the switch; day and night; the drive lot.

**Not tested**: a phone; how it feels; a real gamepad (B); other cars against hives; `at` roads (loop, lake) and `?sb=funtrack` with hives in the list. Online, other players do not see any of it.

**Weak**: rockets and mines find the ground with `floorBelow`, so in a loop they fly and fall as on flat ground. OVERDRIVE does not soften walls. The RIPPER fires by itself, not at the crosshair, and often takes the guards first: on a pass at 30 m/s the hive may live. On the 4x4 the minigun arm stays out beside the new mast. Guards are home on the hive or on your trail, they do not use the road list.

**Seen, not ours**: `10_update.js` preloads the flyer with `flyPrep(g)` before `FLYGLB = g`, so every boot warns `[pload] keep flyer TypeError`. The hives load it themselves.
