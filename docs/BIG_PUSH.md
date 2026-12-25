# THE BIG PUSH (Dec 23 evening to Dec 25 2026, 06:00 UTC): many workers, small finished pieces

> **THE BIG PUSH IS OVER (Colin, Dec 25).** The weekly limit was used up and he pressed the reset. From now on usage is spent carefully: nobody has free rein any more, neither the orchestrator nor a worker. A worker finishes the job it was given, reports, and then WAITS for a message. No next item, no extra pass, no new job without Colin's go.

Read `docs/WORKERS.md` first; this adds to it. Colin has a lot of allowance to use in a day and a half. His words: "When I've done this in the past it made levels and worlds and they were absolutely horrendous. So a much more refined, modular way: assets, localized pieces of levels, dynamics, armor, weapons, vehicles, transform effects, that we can piece together later." "Set it to go, set it to loop, do optimization passes."

**EVERY SURFACE IS PAINTED (Colin, Dec 23: "the atlases are very, very generic"): read docs/PAINTED_STYLE.md before you texture anything.** No sheet drawn only by a script; use the shared painted surfaces, paint one art sheet per place with `tools/paint_sheet.sh`.

## The one rule
**ONE SMALL PIECE, FINISHED, then the next.** Never a world, a story, a whole level or a new system nobody asked for. A piece stands on its own, looks finished from the player's camera, moves, sounds, breaks, and can be placed anywhere later.

## The loop, per piece
1. **A picture first.** Use Colin's reference if there is one (`images/reference/`). If not, make ONE design sheet with `tools/gen_image.py` in our style (see below), save it as `images/reference/bigpush/<area>/<piece>.webp`. At most 4 pictures per worker in total: they cost money. No real brands, logos, or other games' designs or characters.
2. **Shape** (grey is fine): silhouette and proportions beside the picture, seen from the player's camera. Wrong here = start again, don't decorate it.
3. **Look**: big / medium / small forms, paint, wear, stickers, self-light. Beside the picture again.
4. **Life**: its transform, idle, reaction to touch and shots, sound from the ones we have.
5. **Critique**: look at your own frames at phone size as a stranger would; write the three worst things, fix them, repeat. At least three rounds, at most six. If round six is still weak, say so, shelve it and go on: don't ship filler.
6. **Lean**: near + far version, instancing, shared materials, numbers in the doc.
7. **Showroom row** (below), doc, one report.
When your list is done, go on with more pieces OF THE SAME KIND, best idea first. Quality over count: three great pieces beat ten okay ones.

## Our look
Cyberpunk with black ink outlines, painted chunky metal, thick chamfered plates, exposed joints and hoses, rust and scratches, graffiti, stickers, junk food and bored robots. Acid green, hot pink, cyan on near-black violet. The bar: the super cannon, the hero cars, the armoured wasp tower, the night alley, the race track. NOT: plain boxes, one-material walls, glow balls, flat 2-D rings, neon grids, pretty pastel.

## Transforms
Everything can come out of a crate or ball by REAL folding: every part inside at its true size, hinges, slides, telescopes, locks; big to small, with a beat and a settle. Never a scale-up, never a fade-in. Read `docs/HIVE_BALL.md` and `docs/HERO_CARS.md` for how.

## The showroom
Every finished piece gets a row, so Colin can judge each on its own in `?sb=showroom` (its worker builds the room; you can push your row before the room exists):
```js
(window.SHOWPIECES = window.SHOWPIECES || []).push({ id: 'short-id', name: 'THE NAME', kind: 'ROBOTS', size: 1.2 /* metres, tallest side */,
  make: async () => ({ root /* Object3D, feet at y 0, facing +z */, moves: ['UNFOLD', 'FOLD', 'BREAK'], play(move) {}, tick(dt) {}, dispose() {} }) });
```
`make` loads lazily: nothing of a piece may load at boot. Kinds: ROBOTS, HIVES, VEHICLES, WEAPONS, ARMOR, OUTFITS, CRATES + PORTALS, LEVEL PIECES, CITY PIECES, MENUS, BOARDS.

## Anything on the screen: OUR painted panels, never a plain box
Colin on the race's result card (images/feedback/driving2/colin_race_card_plain.webp): "We need to make custom menus that feel much more stylized... it can be different but similar, so they feel cohesive with our buttons that I favored from the start menu. Everything needs to have this cyberpunk pop, graffiti illustrated, cool funk vibe, slightly retro, punchy but sleek, synthwave."
So no rounded dark rectangle with a flat button and plain system type, anywhere: result cards, counters, prompts, pickers, sandbox controls. Use the shared kit `docs/UI_KIT.md` (made by the MENUS worker). Until it's on main, build the logic, keep the card's markup separate and swap it in after. The debug panel is the one exception.

## City pieces: the ALLEY is the size and the bar
Colin: "The alley was a really good little chunk of the city. I want to build that style of thing in a lot of different variations, so we can puzzle piece them together in the actual city, so that we have fun places to find; also buildings you can actually go inside of, open air stuff." So a city piece is ONE small place (15 to 40 m), composed from her eye, with one thing to find or do in it, lived-in clutter, its own light and colour idea, and clean EDGES: flat ground at y 0 at its openings, 6 m or 12 m wide mouths on a 6 m grid, no view out of the world from inside, so any piece fits beside any other. Write its size, mouths and headings in its doc row (`docs/CITY_PIECES.md`, one shared table).

## Sharing the house (about 25 workers push to main)
- Work in YOUR OWN new files. Touch a shared file only with a one-line hook, and pull right before you do.
- Push finished steps, not every try: about one push every two hours or per finished piece. Commit locally as often as you like.
- **ALWAYS PUSH WITH `bash tools/ship.sh "message"`** (after `git add` of your own files). It merges, stops on a conflict or a merge marker, bumps, checks and pushes. Two broken merges reached main when commands were chained by hand; one broken file is a black screen for everybody.
- Push refused: merge `origin/main`, look at every conflict by hand, `bash tools/bump.sh`, `bash tools/check.sh`, push. Never `git add -A` over a conflict, never force-push, never `git stash`.
- check.sh red because of someone else: don't paper over it; tell the orchestrator which commit.
- Nothing may change how today's game plays, looks or loads outside your piece. New things sit in their own sandbox, or behind a switch in the debug panel.
- Budget per scene on LOW upright: 160 draws / 220k triangles, 135 MB textures, as few new shader programs as you can (`docs/BUDGET.md`). Boot must not get heavier.
- Stay covered and tasteful with the heroes: base bodies always keep their own chest and hip covers; the repo is public.
- No spending: no new sound credits; pictures as above.

## Reports
One message to "@parent" per FINISHED piece, at most 12 lines: build, what it is, how to see it (link part), what's weak, what wasn't checked, and ONE contact sheet (one .jpg or .webp under `images/feedback/bigpush/<area>/`: beside its picture, portrait beside the hero, night, the transform in 6 steps). Not one per round. Questions only when truly stuck; otherwise choose, note the choice, go on.
Push your work before a long pause: a session can stop when the allowance runs out. At Dec 25 06:00 UTC finish the round you're in, write the handover in your doc, report, stop.
