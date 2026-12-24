# The UI kit

One kit for everything on a player's screen: cards, titles, lists, buttons, counters, prompts, the map's rim, lettering. Never a plain rounded box with system type. The debug panel is the one exception.

![every piece](../images/feedback/bigpush/menus/uikit.webp)

- The code: `src/08m_uikit.js`. The picture: `images/ui/kit/sheet.webp` (280 KB), loaded at the first call, never at boot.
- See it live: debug panel, TITLE, THE UI KIT: SHOW EVERY PIECE. In a bare page, in 2 seconds: `node tools/uikit_shot.mjs out.png 390x844`.
- All calls are plain functions in the one module; call them from any part.

| Piece | Call |
|---|---|
| Card | `const c = uiCard({ size: 'm', title: '2ND', close: () => c.shut(), at: 'position:fixed;left:50%;top:20%;transform:translateX(-50%);z-index:26' }); c.body.append(...); c.open();` |
| Title | `uiHead('PAUSED')`, green: `uiHead('CHIP FIGHT', { c: 'green', h: 28 })`; change it: `.set('RESUMED')` |
| List line | `uiRow(['1', 'ROSA', '3:31.2'], { c: UKC.gold })`, our own line: `{ you: 1 }` |
| Button | `uiBtn('RACE AGAIN', f, { hot: 1 })`, the tall one: `{ big: 1, small: 'three laps' }`, not yet: `{ off: 1 }` |
| Close | `uiX(f)` (a card with `close` has one already) |
| Counter | `const p = uiPlate('LAP', '1/3'); p.set('2/3'); p.pop();` a clock: `uiPlate('', '0:00.0', { text: 1, h: 20 })` |
| Prompt | `uiTag('A', 'GET IN')`, without the pointer: `{ point: false }` |
| Map rim | `uiMapRim(el)`; call it again when the map moves or hides |
| Lettering | `uiWord('GO!', { h: 120, c: [UKC.green, UKC.cyan] })`, `.set(text, colour)` |
| Unfold, fold | `uiOpen(el)`, `uiShut(el)` for a page of your own (`c.open()` and `c.shut()` do it for cards) |
| Sound | `uiSnd('tick')`, `ok`, `back`, `open`, `drop`: soft, under 900 Hz |

## Which size

- `s`: one or two lines (a toast, a prompt that stays).
- `m`: a result, a question, a short list. Dark plate, cyan edge, a bent corner, tape.
- `l`: a whole page. The painted metal frame with rivets.

They stretch in the middle only, so any width and height from about 110 x 90 works.

## Rules

- **One hot button per card**, the thing most people want next. Pink = ours, green = where the pad is, gold = first place or chips.
- **Lettering is for a word or a number, 22 px or taller.** Anything longer is the panel type the kit sets by itself.
- **A counter changes only when its value changes**: `.set()` checks that, so it may be called every frame. A clock with tenths takes `{ text: 1 }`.
- **Targets are 48 px.** Buttons react on touch down.
- **Pad and keys**: `uiCard({ nav: true })` lets the pad and the arrow keys walk the card's buttons, B or Esc closes it. Leave it off while the player is still moving (the race card: hold A instead).
- **A hold**: set `--k` from 0 to 1 on the button and it fills from the left.
- **Names people typed** go in `uiRow` (safe text), never in a `uiBtn` label (that is markup).
- No CSS filter on any of it. No endless animations.

## Changing the art

The originals are in `images/reference/bigpush/menus/`. `python3 tools/uikit_pack.py` packs the sheet again and writes the cut list into the module.

## Cards from before the kit

`src/12zzzf_cardskin.js` dresses territory, cube paint, chip fight, the slots' prize, the run score and the match's end. Their own files keep their markup and logic. A new card does not go there: build it with `uiCard()`.

![dressed cards](../images/feedback/bigpush/menus/cards.webp)

The first call loads the art, which takes a moment. If your card must be right the first time it opens, call `uiKit()` when your sandbox is built.

## Test rooms: ONE test menu, never buttons over the game

Colin has had to say this more than once. `src/15d_testmenu.js` puts one small plate beside the music and TV buttons; tapping it folds out the room's test buttons. It starts closed.
Build your row of test buttons as a `div` with `data-testbar` (or the usual fixed bar) and add it to the body: it is moved into the menu by itself. Never place test buttons anywhere else.

## The buttons on the screen

`src/12zzzg_hudbtn.js` skins the play buttons (camera, music, TV, EXIT, HOVER, GET IN, weapons, bomb, the bottom row). Places, sizes and jobs belong to their own files. What you press is a cut-corner plate, what you fire is round, the bottom row stands on the screen's edge. Violet rim = there, cyan = on or ready, pink = pressed.
A new play button: add its id to `plates`, `rounds` or `tabs` in that file. Debug panel, TITLE: BUTTONS ON THE SCREEN (`jax.hudbtn`, OLD = the thin grey circles).

![the play buttons](../images/feedback/bigpush/menus/hud_buttons.webp)
