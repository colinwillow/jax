# SKY SECRETS: places in the sky you can get up to

Rule: at most TWO sky things in any one level, composed, not scattered. Every one: a silhouette you know from the street, something worth finding, a way up you can see, a miss that only drops you back on the street.

## 1. THE LAST SHOP (built, `?sb=street`)
A wheel of containers over the start straight, a lit shop under it. Picture: `images/feedback/bigpush/skies/18_last_shop.jpg`. Code: `src/15h_skysecret.js`.
- **Find it:** from the start, look down the road: it hangs over the right side. A string of lamps leads down to the noodle house's roof.
- **Up:** the noodle house's fire stair, take the jetpack on its roof, then raft, raft, deck (13, 12, 12 m). Each raft's pump fills the pack while she stands on it.
- **Inside:** the shop robot sleeps on its counter under a board that says 000. She walks in: 001, lamps, confetti. Overshield 25, explosive 15, helper drone 40 volts; the first thing is free. In the chest: the BIG TANK (7 instead of 5 seconds, fills itself on the ground), kept for good, works in `?sb=street`.
- **Wingsuit hook:** `SKYSEC.wing = (player, station) => {}` is called when she jumps off the diving board. Nothing is on it yet.
- **Move it:** `SKYSEC.deck` and `SKYSEC.roof` (metres from `RD.O`), `SKYSEC_W` = the two rafts. **Test:** `JAX.skysecret.go(0 roof, 1, 2 rafts, 3 deck)`, `.reset()` forgets the save.
- **Cost:** from the street 2 draws, 1,450 + about 2,000 triangles. The room (26,400, 1 draw) is made when she is above 26 m near it, gone when she leaves.

## To pick from (none built)
| | Silhouette from the street | What's up there | How you get up |
|---|---|---|---|
| A. THE SKY RACE | ten odd things hanging in a curve away from the Last Shop's diving board: tyres, broken signs, a squid's arms | a race against the clock through them, first prize a jet flame colour | from the Last Shop; best with a wingsuit |
| B. THE LAUNDRY LINE | one very long clothes line between two towers, huge shirts on it | an outfit pegged on the line that you can take | climb a tower, then walk the line; the shirts are the rest stops |
| C. THE TEAPOT | the giant teapot, tilted, steaming | a tea room for one; the old robot in it gives a small mission | ride the steam out of a street vent |
| D. THE STUCK LIFT | a lift car hanging in the air with no building round it, doors half open | press the one button: it drops you into a room you can't reach any other way | off a crane's hook |
| E. THE PIGEON MAN | a shack of doors under a bunch of patched balloons | a slackjaw who swaps what you carry for something odd | shoot balloons: it sinks to you, but one too many and it's gone till tomorrow |
| F. THE DEAD BILLBOARD | the broken billboard, one letter still blinking | behind the picture: a hidden painter's room, a gun paint | jump from the car on the highest flyover |
| G. THE WHALE | the whale hauler, passing over once every few minutes | its cargo hut: one chest, only while it crosses the city | wait on a roof on its way and jump on |
| H. THE SATELLITE DISH | a dish as big as a house on a thin pole | stand in the middle: the radio plays a station nobody else hears; turn the dish to open the next secret | up the pole with the magnet boots |

My pick for the second one: **G, the whale**. The model is ready, it moves, and you have to meet it.
