# The four times (DAY, EVENING, NIGHT, DREAM) indoors + in the alley

One system: the street's `STT` (12z_street): eased weights + `STT.U` (sky light `uDa`, sun `uSu` + the way to it `uSd`, low sky `uSkL`, banks `uS0/uS1`) and `ST.U.uN` (1 = night). It follows the game's `TIME.mode`. Uniforms only: nothing of ours compiles when the time changes. `stTod` runs once a frame, from the street or, where there is none, from `martHour()`.

## The mart (12zm)
- `uN > .995` = the night, every line as it was.
- `mDay`: the sky through the glass front, soft, strongest at the doors. `mBeam`: the evening sun, low and straight down the street, cut by the door posts, the shelves + the counter. No beam by day or in the dream: that sun stands behind the shop.
- The shop's own lamps give half by day; its neon, screens + fridges stay on. The wet floor mirrors the hour's sky.
- The painted street behind the glass (before the real one is there) and the shop's outside follow too. She gets the same light (`martAt`).
- The sun's direction is turned into the shop's space as it stands in the CITY (half a turn), also while it still stands behind the alley: the view and the light must not jump at the swap.
- Test: `node tools/marttimes.mjs <outdir>` (`VIEWS`, `TIMES`, `SB=street` = with the real street).
