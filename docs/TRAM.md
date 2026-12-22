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

## Built so far: MART <-> SPIRE

388 m of track, two stops, one car. It goes there and back, 30-odd seconds each way. It passes the food pit without stopping.

- **Track kit:** straight, eased bend, heights keyed along the line with the grade eased in and out, supports placed by rule (off the road, lamps, trees, flyovers). `TRMLINE` holds the pieces. The switch piece is only a marked place in the data so far.
- **Her:** in or on the car she moves in the car's own frame, so nothing shakes. Jump off and you keep its speed. In its way on the rail, it knocks you aside.
- **For the puzzle (nothing shows yet):** `JAX.tram.power(on)`, `.stopAt(i)`, `.reverse()`, `.hold(on)`.

## Not done

The look (rusted car, stickers, seat ads, slackjaws with phones), sounds of its own, grinding along the rail, bullets hitting the car.
