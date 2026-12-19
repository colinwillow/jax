# MOVE TABLE -- what her moves actually do (measured, build 2278)

Measured headless on the shipped game by `node tools/movetable.mjs` (the main game booted, no code changed: the tool adds an eval hook
to the fetched part, builds a test course of plain STATIC boxes 400 m up in the sky -- the same boxes her collision reads -- and drives her
with the keyboard state at a fixed 1/30 s step, his phone's FRAME CAP 30). Heights are above the floor she left; lengths are take-off to
landing on the same level. Re-run it after any movement change and update this table.

Every World 1 size (docs/WORLD1_BEATS.md) is set from this table, not from the concept image.

## On foot
| move | measured | notes |
|---|---|---|
| run | **6.8 m/s** | full stick (RUN) |
| walk (stick ~40 %) | 2.7 m/s | |
| sprint | **10.2 m/s** | the held sprint, x1.5 (BOOST.sprint) |
| jump, standing | 2.2 m high, 4.1 m long, 0.8 s | stick pushed at take-off |
| jump, from a run | 2.2 m high, **5.7 m** long | |
| jump, from a sprint | 2.2 m high, **6.3 m** long | her air speed is capped near the run's: a sprint buys only +0.6 m |
| double jump (at the top of the first) | **5.1 m** high, 1.4 s; **10.0 m** long from a run, **10.6 m** from a sprint | |
| slide | **5.2 m** | the same from a run or a sprint (the slide has its own speed) |

## Walls
| move | measured | notes |
|---|---|---|
| wall run UP, walk-in jump | 3.8 m | |
| wall run UP, from a run | **9.6 m** | jump 1 m before the face or at it: the same |
| wall run UP, from a sprint | **11.0 m** | |
| wall run UP, jump + double jump into the face (sprint) | **14.7 m** peak | the highest single climb |
| roof she can get ONTO (box tops 8-16 m, 1 m steps) | run **10 m**, sprint **11 m**, sprint + jump tap at the lip **12 m** | 13 m and up: no |
| wall run ALONG a face | **~9 m** along it, 1.2 s | the same from a run or a sprint (the side run has its own speed); a 140 m face |
| kick-off to a facing wall (chain) | <= 4.6 m apart | code value (WR.chainD), not measured |

## Jetpack (a full tank)
| move | measured | notes |
|---|---|---|
| tank | **5.3 s** of thrust | JET.max 5 |
| straight up | **46 m** | climbs at 8.5 m/s |
| forward, held the whole way | **59 m** flat range, 8.7 s in the air | air speed 6.8 m/s (the same from a sprint); includes her boots' hover after the tank runs dry |

## Grapple
**There is no grapple in the game.** No code for one exists (searched: grapple / hook / zipline / tether). World 1 cannot use a grapple
until one is built; the design below routes round it (launch pads, wall-run chains, the jetpack).

## Jump-kit ramps (JK.kinds: KICK 1.2 m tall, LAUNCH 2.0 m, BIG 3.3 m)
| move | KICK | LAUNCH | BIG |
|---|---|---|---|
| on foot: SLIDE LAUNCH (sprint, slide into the ramp) | 2.0 m high, **7.7 m** | 3.3 m, **9.8 m** | 5.2 m, **11.9 m** |
| on skates at speed | 3.7 m high, **26 m**, 1.1 s (23 m/s at the lip) | 6.6 m, **31 m**, 1.5 s (20 m/s) | NOT SETTLED: 9.2 m high, ~30 m (alone); 3.2 m, 10 m (run after the other two) |

## Skates
| move | measured | notes |
|---|---|---|
| top speed | **27 m/s** | the push cap (BLADES.pushMax) |
| boost | the same 27 m/s top, a faster start; the meter lasts ~4 s held | |
| jump at full speed | 3.9 m high, **33 m** long | |
| double jump at full speed | 5.4 m high, **42 m** long | |

## Bike
| move | measured | notes |
|---|---|---|
| top speed | **24 m/s** | full throttle (the boost was not measured) |

## Time to cross
| distance | run | sprint | skates | skates + boost | bike |
|---|---|---|---|---|---|
| 100 m | 14.8 s | 9.9 s | 5.6 s | 3.5 s | 5.3 s |
| 200 m | 29.5 s | 19.7 s | 9.6 s | 7.2 s | 9.4 s |
| 400 m | 58.9 s | 39.3 s | 17.1 s | 14.7 s | 17.8 s |

## Not measured / caveats
- The BIG ramp on skates gave two different results (above) -- needs a look before anything is sized on it.
- The bike's boost, the skates' charge launch, the rising rocket, the lip pop's flip, the dodge / flips -- not in this table yet.
- The wall-run chain (wall to facing wall) is the code's number, not a measurement.
- A 1/30 s step (the phone). At 60 fps the jump peaks a little higher (the code's own figure is 2.4 m; 2.2 m here).
- The test course is plain boxes; the city's own colliders are the same kind (STATIC), so the numbers carry over.
