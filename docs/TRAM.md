# The tram

Colin: "We should make some sort of TRAM system, like a rail car / train you can get on. There will be a station and it makes stops for short periods. Eventually we will do some puzzle involving it, but we will need to build the track system."

Map: `images/feedback/city_grows/map.png` (pink line, yellow T = a stop). Code: `src/12zh_tram.js`. Switch: VEHICLES/ROADS > TRAM.

## The loop (built Dec 23)

1,249 m round, six stops, one car, 3 min 7 s a lap with the stops (8 s each).

| stop | at | height of the rail | stairs | top speed to the next |
|---|---|---|---|---|
| MART | 9 m | 12 m | 1 storey | 15 m/s |
| FOOD PIT | 166 m | 17 m | 2 | 15 |
| SPIRE | 377 m | 10 m | 1 | 10 (two tight bends) |
| CAR WASH | 484 m | 14 m | 2 | 12 |
| THE STACK | 707 m | 21 m | 2 | 11 |
| NAP YARD | 902 m | 15 m | 2 | 11 |

- From THE STACK it rides over the diagonal flyover for about 90 m, a deck below it, then turns up between the hairpin's two legs.
- The last three stops stand on empty ground: no building moved. The spaces they are named after are not built yet; CAR WASH is about 55 m south of where the first map had it, because that is where the ground is free.
- Heights are metres over the kit's zero; the ground there runs from -4 to +4.

## How it is made

`TRMLINE` in `src/12zh_tram.js`: `P` the pieces, `st` the stops (name, metres along, its name's place on the sign sheet, storeys of stairs, top speed to the next stop), `key` the heights past SPIRE. `TRM.n` samples a metre apart, index 0 follows the last: anything reading `TRM.X[i]` has to wrap. A stop is built facing east in its own frame, then turned a quarter at a time (`tmTurn`, `tmSol`, `tmOut`); the line must be straight and square to the map for 11 m at a stop. `tmBeam` finds the rail by a 4 m grid.

- **Track kit:** straight, eased bend, heights keyed along the line with the grade eased in and out, supports placed by rule (off the road, lamps, trees), a longer arm where the road is in the way, and a leg on a flyover's own edge where there is no ground. The switch piece is only a marked place in the data so far.
- **Her:** in or on the car she moves in the car's own frame, so nothing shakes. Jump off and you keep its speed. In its way on the rail, it knocks you aside.
- **For the puzzle (nothing shows yet):** `JAX.tram.power(on)`, `.stopAt(i)`, `.reverse()`, `.hold(on)`.

## The look (`src/12zj_tramlook.js`)

- **Car:** one rounded shell, painted in its own shader (pink over rust, acid belt, drips), stickers and boards from one 1024 x 640 sheet (the names of the later stops are on it already) drawn in `tmSheet`. Straps hang from a pendulum driven by the car's speed and turns. Colin's ads sit along the ceiling and in both noses.
- **Hits:** 16 marks kept in the car's own frame. Tin gets a hole, glass a star; the third shot takes the pane out.
- **Stops:** folded tin roof, name signs, a screen with the next stop and a time bar, benches, a broken ticket gate.
- **Grinding:** the beam is a rail for the grind system (swipe down near it).
- **Riders:** the crowd session, `src/12z_tramjaws.js`. They read `TRM.m` and `TRM.S` (st, door, v, at): keep those names, and tell them if the floor (y .75), the benches or the doorway move.

- **Sounds:** `src/12zh_tramsnd.js` (CC0 recordings), driven by `tmHear`.

## Not done

More than one car; the switch pieces for the branches; the spaces at the last three stops.
