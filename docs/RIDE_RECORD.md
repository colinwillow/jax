# THE RIDE RECORD: what a player drives, in one short string (`src/15g_riderec.js`)

For the net: every phone draws the same ride from it. Any of the 22 rides, or `none`.

    1|<ride>|<slot:part,..>|<zone:colour,print,1 = the print in two colours,second colour,size;..>|<sticker@place,size,quarter turns;..>[|1 = left and right differ]
    1|kuro|antenna:flag,wheels:saw|main:a6ea2c,x_drip,,ff4aa0;second:7a49d6|skulls.8@door

A zone that keeps its own art is `zone:o`. Ride ids: `CYRN` in `src/15g_ridepick.js`. Zones, prints and stickers: docs/PAINT_SHOP.md. Refused above 900 characters; 690 random busy looks averaged 130, the longest was 301.

- `rideRec()` = her own picked ride. Send it when it changes, and now and then for whoever joins late.
- `rideRead(s)` = `{ id, parts, look }`, or null. Every word is checked against the known lists, so nothing from the net is trusted.
- `await rideDraw(s)` = `{ id, rec, root, wheels, play('UNFOLD' | 'FOLD' | 'BREAK'), tick(dt), far(on), dispose() }`, or null (on foot, or not a record). A standing copy: `root` is not in the scene yet, its floor is y = 0, the nose is +z. Move `root`, turn each of `wheels` about x. It never touches her own car or her saved looks.

Per copy: buggy 6 draws / 10k triangles, rambler 6 / 30k, 4x4 10 / 21k, a hero's car or the fleet 2 to 6 / 15 to 25k, BIG LUG 2 / 20k. Painted = one picture more (512 on LOW for hero cars and fleet, 1024 for buggy, rambler, 4x4).

Weak: BREAK on the buggy, rambler and 4x4 only hides them (the mode's explosion covers it); motorcycles, hovercraft and egg have no wheels to turn; no far version for the buggy, rambler, 4x4 and BIG LUG, so they cost the same at any distance.
