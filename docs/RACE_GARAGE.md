# THE RACE GARAGE: from picking to GO in one shot (`?sb=racegarage`)

Colin: a big warehouse, the players in a ring on a round plate, everybody picks hero, outfit and car there and sees the others doing it; all locked in, the ring itself unfolds into the starting row; the garage door opens, the cars roll out onto the track, which builds itself in front of you; 3 2 1 GO. The loading hides in it.

![storyboard](../images/reference/bigpush/racegarage/storyboard.webp)
![plan](../images/reference/bigpush/racegarage/plan.webp)

(The storyboard is the mood and the order. Two things in it are wrong and the plan is right: in frame 4 the tiles swing round on hinges, and you face the camera in frames 1 and 2.)

## The idea that makes it one shot
- **The garage stands ON the track**, on the start straight right behind the grid. Nothing is moved and nothing is swapped: when the door opens, that is the real road.
- **The ring IS the row.** Four steel tiles (6 x 10.6 m), hinged to each other at their inner corners, one hero and one car on each, noses out. The gaps between them are fans of steel blades turning on the same hinges. The ring opens at the back like a bracelet, each hinge goes from 90 degrees to 0, the fans close under the tiles, and it is a straight row 24 m wide: exactly the road's width, everybody facing the door.
- **8 players** = a second ring behind the first, a second row on the grid (8 in one row would need lanes of 3 m).

## The clock (seconds after the last one locked in; a tap jumps to the next stage)
| | |
|---|---|
| 0 to 2.4 | the ring opens, the camera rises over your car and comes down behind it |
| 2.4 to 4.3 | everybody gets in, the door folds up |
| 4.3 to 7.9 | the cars roll out by themselves, the hall folds away behind, the track comes down in front |
| 7.9 to 11.1 | 3 2 1 GO |

## What the ring sends (online), all in one file: `src/12zzzzz_rgpicks.js`
Proposed to the online worker on Dec 24: `pick` (hero, outfit, ride, its paint, track, locked), `go` (seat order, the host's), `in` (my track is ready), `race` (the moment of GO). Seat = lane = grid box.
