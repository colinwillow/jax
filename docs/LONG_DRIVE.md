# The long drive: city to race track (LATER: the last phase of docs/CITY_GROWS.md, leaving from the bigger city's far edge, not from today's flyover; nothing built)

Sketch: `images/feedback/long_drive/plan.png` (to scale; both maps are the real roads).

Colin: "might be cool to connect the race track by a long drive out to the countryside."

## The drive

2.3 km, about 78 s at the speed the cars average round the city lap (30 m/s, 108 km/h). Neither the city's roads nor the track's change; one billboard (CHEW-FREE, on the flyover's first bend) moves aside.

| s | place | what you see |
|---|---|---|
| 0 | leave the city | straight on where the flyover bends: the road keeps going and drops to the ground |
| 14 | industrial edge | sheds, cranes, a rail yard; the lamps get further apart |
| 23 | the last petrol station | one pool of light by the road. Then dark |
| 34 | MOMENT 1: the tunnel | orange lamps rushing by, engine echo; the city goes to sleep behind you |
| 45 | MOMENT 2: the bridge over the lake | black water; the skyline, small, behind you and upside down in the lake |
| 56 | dark hills | long sweeping bends, headlights, stars |
| 71 | MOMENT 3: the crest | the whole race track opens below |
| 78 | the track | in by the side road it already has |

## Keeping the phone alive

Measured (geometry only, headless): the city 23 MB, the race track 12 MB. The new road + its hills: about 8 MB (estimate). All of it together is about 43 MB, 20 MB more than the street holds today, plus the track's own pictures (NOT measured yet).

1. **Only one end is ever drawn and running.** In the tunnel, with both mouths out of sight round its bend, one end goes to sleep and the other wakes. The same trick as the shop between the alley and the street, which works.
2. **Nothing is freed and rebuilt.** Each end is built once and kept. Freeing and rebuilding back and forth is what crashes his phone.
3. **The far end is built while you are still in the city,** a few ms a frame, starting the first time she gets into a car. If it isn't ready, the barrier at the petrol station stays down until it is.
4. **The skyline behind you is one picture,** taken once: 1 draw.
5. Target on LOW: under 160 draws / 220k triangles, like the city. The open road should sit far below that.

**The honest risk:** whether his phone holds both ends at once. So build 1 is a plain grey version that proves exactly that before any art is made. If it can't, the fallback is a one-way trip: the first end is thrown away once, in the tunnel, and going back means a loading screen.

**The hard part in code:** the road kit knows one road world at a time (one map, one ground, one origin). Build 1 has to let it hold two and swap between them.

## Builds

1. **Grey road, whole trip.** Drive it both ways; memory on his phone. STOP for Colin.
2. City edge, industry, petrol station, tunnel.
3. Lake, bridge, skyline.
4. Hills, crest, the way into the track.

## For Colin to decide

1. **What time is it when you arrive?** (a) Dawn: night in the city, first light at the crest, day on the track, as the track looks now. Suggested. (b) Night all the way: the track needs its night look finished first.
2. **78 seconds:** right, or shorter?
3. **Leaving straight on off the flyover:** good, or from street level?
