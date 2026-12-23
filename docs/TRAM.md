# The tram

Colin: "We should make some sort of TRAM system, like a rail car / train you can get on. There will be a station and it makes stops for short periods. Eventually we will do some puzzle involving it, but we will need to build the track system."

Map: `images/feedback/city_grows/map.png` (pink line, yellow T = a stop). Code: `src/12zh_tram.js`. Switch: VEHICLES/ROADS > TRAM.

## The whole loop (plan)

One loop, 1.2 km, over the city we already have. About 2 min 50 s round, stops included. Top speed 15 m/s; 8 s at each stop.

| stop | to the next | ride | why there |
|---|---|---|---|
| MART | 159 m | 17 s | the first thing you see leaving the mart |
| FOOD PIT | 212 m | 21 s | a high stop between the flyover's two legs, looking down on the tree |
| SPIRE | 158 m | 17 s | foot of the tower, end of the start straight |
| CAR WASH | 154 m | 17 s | the way out to Trinity |
| THE STACK | 232 m | 22 s | its top floor |
| NAP YARD | 305 m | 27 s | beside the capsule court, then back to the mart |

- **Height:** the rail runs about 17 m up, over the flyovers (decks 10 to 12 m) with room for a car under it. Where the diagonal flyover is at its highest (15 m) it has to climb to about 21 m. It comes down to 9 to 11 m at the stops.
- **Clear of:** the pit's tree and every tall building on the map. Its supports are only placed off the roads for the first piece; the rest gets the same check when it is built.
- **Later:** a switch piece just past SPIRE and one at CAR WASH, for branches to Trinity and to the lift down to the old city.

## Built so far: MART <-> FOOD PIT <-> SPIRE

388 m of track, three stops, one car. FOOD PIT is the high one: 18 m up between the flyover's two legs, two storeys of stairs, looking down on the pit. `TRMLINE.st` lists the stops (name, metres along the line, its name's place on the sign sheet, storeys of stairs).

- **Track kit:** straight, eased bend, heights keyed along the line with the grade eased in and out, supports placed by rule (off the road, lamps, trees, flyovers). `TRMLINE` holds the pieces. The switch piece is only a marked place in the data so far.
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

The rest of the loop.
