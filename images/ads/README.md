# The ads (Colin's art, Dec 22 2026)
Originals: images/reference/ads/*.gif. The game loads ads_atlas.ktx2 + atlas.json, packed from the sheets here by tools/adpack.mjs (table: ads.json; docs/ADS.md). Cells read left to right, top to bottom.
- `ads_wide.webp` 2048 x 1280, 4 x 5 cells of 512 x 256 (2:1, the billboard): BLINK LESS 0-5, CHEW-FREE 6-11, THINK LITE (him) 12-15, THINK LITE (her) 16-19.
- `ads_square.webp` 1024 x 1024, 4 x 4 cells of 256 (small screens), one ad a row: SIT PRO MAX a, SIT PRO MAX (her), SIT PRO MAX b, CHEW-FREE.
- His times a frame: BLINK LESS .7 s, CHEW-FREE wide 1.1, THINK LITE 1.4 / 1.3, SIT PRO MAX 1.8 / 1.5 / 1.8, CHEW-FREE square 1.5.
- `more.webp` 1664 x 932, 16:9: LOSING WEIGHT? THERE'S A CURE. ASK YOUR DOCTOR ABOUT MORE. The big screen over the plate. His four GIF frames joined into one picture, the seams retouched. Packed on its own as `more.ktx2`; his close-ups (1.5 s each) are crops of it (`views` in ads.json).
