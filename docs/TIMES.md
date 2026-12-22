# The four times (DAY, EVENING, NIGHT, DREAM) indoors + in the alley

One system: the street's `STT` (12z_street): eased weights + `STT.U` (sky light `uDa`, sun `uSu` + the way to it `uSd`, low sky `uSkL`, banks `uS0/uS1`) and `ST.U.uN` (1 = night). It follows the game's `TIME.mode`. Uniforms only: nothing of ours compiles when the time changes. `stTod` runs once a frame, from the street or, where there is none, from `martHour()`.

## The mart (12zm)
- `uN > .995` = the night, every line as it was.
- `mDay`: the sky through the glass front, soft, strongest at the doors. `mBeam`: the evening sun, low and straight down the street, cut by the door posts, the shelves + the counter. No beam by day or in the dream: that sun stands behind the shop.
- The shop's own lamps give half by day; its neon, screens + fridges stay on. The wet floor mirrors the hour's sky.
- The painted street behind the glass (before the real one is there) and the shop's outside follow too. She gets the same light (`martAt`).
- The sun's direction is turned into the shop's space as it stands in the CITY (half a turn), also while it still stands behind the alley: the view and the light must not jump at the swap.
- Test: `node tools/marttimes.mjs <outdir>` (`VIEWS`, `TIMES`, `SB=street` = with the real street).

## The alley (12x_nightalley; TOON look)
- `NAT4` = what each hour is HERE (shade, sun + its way, air, wet sky, wash, lamps, signs, mist); `naHour()` mixes it with the street's weights and writes the `nA*` uniforms in `NAU`, so every material that takes the alley's light has them (walls, props, crowd, chips, steam, ground mist).
- `naSun(p)`: is p in the sun? Followed to the tops of the walls, no shadow map. `naDay` = the sun (through the toon ramp), `naAmb` = the shade (never through it: it would lift everything to one mid tone), `naMistC` = the mist on the ground.
- NIGHT: `nAn` = 1, all of them give nothing. Lamps are off by day only; a lamp shot out stays out in every time.
- The sandbox still OPENS at night (the hero look); after that the game's TIME button rules. MIX / REAL looks are not done.
- She gets the same shade + sun (`naSunJS`). Signs, screens and the puzzle's lights keep their own light: NO POWER / POWER checked in all four.
- Test: `node tools/alleytimes.mjs <outdir>` (`VIEWS`, `TIMES`, `LIT=1` = the puzzle powered).

## No compiles when the time changes
The game's day sky made 3 programs on the first DAY / EVENING. Now `12xk_daywarm` draws a one-pixel stand-in of its dome at load, and `pmKeep` (00_core) keeps the two small filter materials of the boot sky's light. The day picture + its light still load only when a day is picked. Test, with a lamp shot out through all times + the puzzle played by day: `node tools/alleyday.mjs <outdir>` (`WARM=1` = only the first half, `LOW=1` = the phone's LOW).
