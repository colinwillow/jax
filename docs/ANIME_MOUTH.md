# THE ANIME MOUTH (src/15x_animemouth.js)

Colin, Dec 24: Peaches' anime mouth worked once it was placed right; Cyan gets one, others maybe.

**How it is drawn: inside her own skin.** `amPatch` adds a few lines to her body's shader (called in 07 while she loads, before the first compile). Every point of the face knows where it is on the RESTING mesh, so the shader can cover the painted lips with her skin colour and draw the mouth there. No card, no extra draw, one 512 sheet. It cannot float, slide or be cut by the cheek, and her own light, wet sheen and hit flash fall on it.

- **The cover**: a smooth curve through the skin colours round her lips (6 numbers a channel, `skin`), a rounded box (`cov`). Her lips' bumps are flattened for the light there too (vertex normals).
- **The sheet** `textures/anime_mouth.png`: 16 shapes, 4 x 4, as DISTANCES (R = the shape, G = teeth, B = tongue), so it is sharp at any size; the ink rim is the outer 4.6 points of R. Small on the screen the pen gets fatter, so a smile does not thin out to nothing.
- **Only the player's own face talks**: others in the same skin (bots, online copies) share the material and show the calm mouth (`uAMw`, 2.5 m round her). Known limit: a second copy closer than 2.5 m talks along.

## The table (`AMT`, one row a hero)
`on` 1 / 0, `why` = covered. `at` / `cov` / `skin` come from `node tools/mouth/fit.mjs` (5 s): it reads `tools/mouth/places.json` (where each painted mouth is on a straight front view), writes the sheet and the `AMP` rows. `size`, `up` may be added to a row by hand (in half mouths). A changed model or face paint: run fit.mjs again.

## What moves it
- **Voice**: 08 `mouthLevel` (one listener on every line; the barks go through it too now, which also makes Peaches' old mouth move on them). Loudness against the line's own peak picks a group (small / middle / big / hiss = teeth), never the same shape twice, one change per 1/12 s at the most, no blend.
- **Moods** (`amMood(name, shape, seconds, [then ...])`): shout (super) > hurt > laugh (triple, multi, spree) > grin (kill, hit of 4+) > effort (jump, double jump, finisher, hard landing). Shout, hurt and effort keep their shape while the voice cries; grin and laugh give way to words.
- Title and wardrobe: mostly the smirk. Nothing for 28 s: a yawn.
- **Distance** (`AM.px` = her mouth's width in real pixels): under 26 it grows by up to 1.6, under 7 it changes at most every .4 s, 4.5 to 2.5 it fades into the painted face.

## Switches
Perf HERO > POSE & ANIM: ANIME MOUTH (this hero, against the table), STEP THE SHAPES, SAY A LINE, SIZE, UP. Test menu of the rooms that have one: three MOUTH buttons. `JAX.amouth`.

## Peaches (`pink`)
Still has her first mouth (08 `MOUTH`, a card pinned to a lip triangle). What was learned there: her lips had to be found by colour, not by darkness (that was the shadow beside them); a ray on the skinned mesh missed; lips are not all on the head bone, so a card on the bone drifted. None of that matters when the mouth is part of the skin. Switching her row on turns the old one off.

## Checks
- `node tools/mouth/shots.mjs <out> <hero> [title|face|shapes|times|far|live]`: the real game (2 min a start). `VIEW='sb=dressup&go=1'` = another place.
- `node tools/mouth/sheet.mjs <out> [hero ...]`: every hero with and without, no game, 15 s.
- `node tools/mouth/board.mjs <faces> <out>`: the sorted, named sheet out of those pictures.

## Who else (waiting for Colin's pick; only `cyanb` and `cyanbase` are on)
Sheets: `images/feedback/anime_mouth/who_1_works.webp`, `who_2_cyan_skins.webp`, `who_3_doesnt_and_covered.webp`. To give a hero one: `on: 1` in `AMT`.
- **Works**: pink (PEACHES, replaces her first mouth), peaches (SEVEN), cyber4 (HONEY), bug, rodeo, kuro, bunny, bunnymix, bunnybase, mammoth, r0h4, moussa, gillie, jax, and all Cyan's other skins.
- **Doesn't**: kilo (clean, but he turns friendly), hero_new (GRIM), relic, stretch (the cover smudges their beards).
- **Covered**: havoc, roach (gas masks), pink2 (hood and mask), robot (no face).
