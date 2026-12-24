# THE RIDE RECORD: what a player drives, in one short string (`src/15g_riderec.js`)

For the net: every phone draws the same ride from it. Any of the 22 rides, or `none`.

    1|<ride>|<slot:part,..>|<zone:colour,print,1 = the print in two colours,second colour,size;..>|<sticker@place,size,quarter turns;..>[|1 = left and right differ]
    1|kuro|antenna:flag,wheels:saw|main:a6ea2c,x_drip,,ff4aa0;second:7a49d6|skulls.8@door

A zone that keeps its own art is `zone:o`. Ride ids: `CYRN` in `src/15g_ridepick.js`. Zones, prints and stickers: docs/PAINT_SHOP.md. Refused above 900 characters; 690 random busy looks averaged 130, the longest was 301.

- `rideRec()` = her own picked ride. Send it when it changes, and now and then for whoever joins late.
- `rideRead(s)` = `{ id, parts, look }`, or null. Every word is checked against the known lists, so nothing from the net is trusted.
- `await rideDraw(s)` = `{ id, rec, root, play('UNFOLD' | 'FOLD' | 'BREAK'), tick(dt), far(on), dispose(), .. }`, or null (on foot, or not a record). A standing copy: `root` is not in the scene yet, its floor is y = 0, the nose is +z. It never touches her own car or her saved looks.
- **Move `root`, call `tick(dt)` every frame, nothing else**: wheels turn and steer by themselves from how the root moves (a jump of more than 5 m in a frame counts as a new place). Also the motorcycles' wheels, fork, bar and stand, the hovercraft's fan and rudders, the egg's fans. By hand instead: `c.auto = false`, then `c.drive(metres, steering -1..1, metres a second, dt)`. Don't turn `c.wheels` yourself as well.
- `far(true)` beyond about 29 m from the camera (as 12zzzj_carnet does).

| copy | draws near / far | triangles near | far | before |
|---|---|---|---|---|
| buggy | 6 / 6 | 8.0k | 2.3k | 9.6k |
| rambler | 6 / 6 | 8.4k | 2.2k | 29.9k |
| 4x4 | 10 / 6 | 7.9k | 1.8k | 20.7k |
| motorcycles, egg, hovercraft | 2 / 2 | 9.0 to 9.2k | 2.6 to 2.8k | 15 to 21k |
| a hero's car (kuro, cyan), gun buggy | 6 / 6 | 13.4 to 15.0k | 4.2 to 5.2k | 20 to 25k |
| BIG LUG | 2 / 2 | 20k | 20k | 20k |

Painted = one picture more (512 on LOW for hero cars and fleet, 1024 for buggy, rambler, 4x4). Six different painted ones on the fun track's grid, LOW, sideways: 27 to 35 draws and 52 to 56k triangles more near, 17k more far; the track alone was 172 to 179 draws / 185 to 190k at the two cameras tried.

How: `vendor/meshopt_simplifier.js` (meshoptimizer 1.3.0, MIT, 67 kB, asked for with the first copy) makes shorter triangle lists over the same corners, once per kind of ride. If it doesn't load, copies are drawn in full.

Weak: BIG LUG has no far version (keep it out of races, it walks). The 4x4's far tyres are jagged when seen from close by. On the 4x4 and the rambler, panels longer than 2.6 m are cut across when it breaks, so some pieces have pointed ends. The gun buggy's turret stands still on a copy.
