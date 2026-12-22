# Ads on the night alley's screens

Colin's art. Code: `src/12z_alleyads.js`. Sheets: `images/ads/`.

**A new ad is one line** in `ALADS`:

    name: adSheet('its_sheet.webp', columns, rows, [seconds for each frame]),

then its name in `ALSHOW` for each screen that should play it: `[ad, 'wide' or 'tall', loops]`. A screen goes through its list in turn. `['', '', seconds]` is the screen's own picture.

- **The sheet:** frames of one size, read left to right, top to bottom, no gaps. 2:1 frames (512 x 256) fit the billboard with 11% trimmed off one side; 16:9 frames fit it whole.
- **Never stretched.** `keep`: 1 trims the left (default, for type on the right), -1 trims the right, 0 both.
- **tall** (optional): cuts for the upright vending machine screen, `[frame, seconds, centre x from 0 to 1]`.
- **glow** (optional): the colour the billboard then throws on the floor and the crowd.
- Screens: 4 the billboard, 7 TV on the crate, 8 shop window, 9 vending machine, 10 the TV over the plate.
- All sheets go into one texture at load (about 4 MB of graphics memory for a 1536 x 512 sheet). Nothing is uploaded while they play.

| ad | sheet | frames | where |
|---|---|---|---|
| BLINK LESS | `blinkless_sheet.webp` | 3 x 2 | the billboard, 3 loops, then NEURO BLISS for 7 s; the vending machine (face, bottle, checklist) |
