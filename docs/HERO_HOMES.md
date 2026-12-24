# HERO HOMES: where a hero lives, in the live city (`?sb=street`)

A home = a place of `docs/CITY_PLACES.md` you notice from the road, with its hero in it, one thing to do and a reward.

## SEVEN'S TOWER (in work)
SEVEN = the id `peaches` (pink pigtails, eye patch, torn 07 shirt). PEACHES is another hero (id `pink`).
- **Where:** plan metres -94.5, 24, at the end of the long straight at x -95; the flyover (deck about 12 m up) passes right behind it.

## KILO'S CHOP SHOP (`?sb=street`, the end of the northbound straight, x 8, z -122 to -160)
Pictures: `images/reference/bigpush/hero_homes/`: `kilo_plan` (to scale), `kilo_road`, `kilo_inside` (what it must look like).

- **Why there:** the road north runs 100 m straight at it, framed by the flyover, then bends right. Straight on = into his gate.
- **From the road:** two giant arms on the roof hold a wrecked car up; furnace light runs down the wet road.
- **From the gate:** a car on the round pad, black against the furnace, an arm on each side. Nothing competes with it.
- **Inside (32 x 38 x 13 m):** left the parked rides, the stair, his office up on the mezzanine; right the wall of parts, the belt, the crusher; a clear lane through the middle and out at the back.

**Built (step 2, Dec 24):** the whole building, walked and driven through. Sandbox `?sb=bigshop`. Pictures: `images/feedback/bigpush/hero_homes/kilo_step2_up.webp` + `_side`.
- Files: `src/inside/bigshop.js` (the building; `HERO` on top is the one id to swap), `src/12zzzz_bigshop.js` (its row in `CPL.table`, its far version), sheet `images/reference/bigpush/inside/kilo_sheet.webp` (pack: `python3 tools/inside_pack.py kilo`, then `node tools/inside_ktx.mjs kilo`).
- New for every place: `far3(A)` in a row = a far version built in 3D instead of a card; `seen` / `peek` in a room's def = drawn from further off / looked into through an open door only from this near; a lane's `dip: metres` = its mouth lies under the road first, so the two never flicker.
- The drive billboard of sample 380 stood in the middle of the block: it moved 28 m to the driver's right (over the houses there).
- Walls no longer flicker with daylight: the room's bounds in the kit got .1 m of slack.
- No real pit: an indoor building has no dug floor yet. A glowing grate lies under the lift instead.
- **Triangles from behind the building looking north:** the street alone is 213k there, with it about 240k.
