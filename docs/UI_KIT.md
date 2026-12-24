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
| Bars, 0 to 10 | `const b = uiBars([['SPEED', 7], ['TURNING', 4]], { c: [light, dark] })`, `b.set(rows, c)` | 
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

## The end of a match: one screen for every mode

`src/17b_endscreen.js`. A mode never draws its own end card: it hands over one small table.

```js
esShow({ win: true, sub: '2:31',                       // true, false, or null for a draw
  rows: [{ n: 'KURO', hero: 'kuro', c: '#ffa31a', v: '22 chips', bot: 1, home: 'QUARRY' }, ...],   // first place first; you: 1 = the player; id = a friend's net id
  stats: [['CHIPS', 23]],                              // three at most, only numbers the game really counts
  again: () => myStart(), change: 'own' })             // 'own' = this mode's page (CHANGE MAP), 'play' = the PLAY page (CHANGE MODE)
```

- Also: `changeT` (the word on CHANGE), `levels` + `lvl` (how good the bots are, alone only), `cam: (camera, t) => ...`, `next: () => seconds` (a round that starts by itself: no PLAY AGAIN).
- The first row is the big card. The art is `images/ui/heroes/<id>.webp`; a hero without one gets the name in brush letters.
- Names: `esHero(id)` = the word painted on the hero's card (every Cyan skin is CYAN). A machine hero has one name everywhere (`botName`, `src/12_bots.js`): its hero's, or its own (VEX) when that hero is already in the match; pass it on, don't make another. `more: ['SLOTS', fn]` = one extra button; online the match's owner says who they are (`eb`).
- Rows too narrow: in all rows the word behind the number goes first, then the home. Stats that are all 0 are not shown.
- Friends (MOTHER MATCH, BATTLEGROUND, LONGWAVE, THE PIT; `esRoom` says who sits there and who owns the match): who pressed PLAY AGAIN shows READY. All pressed, or `ESC.wait` (10 s) after the first: the match's owner starts. One message, `ea`, no server change.
- Not counted by the game, so not shown: the best bomb.
- Racing keeps its podium (15j). Debug panel, TITLE: END SCREEN NEW / OLD (`jax.endscreen`).
- Test: `node tools/menushot.mjs --nopad=1 --vp=390x844 --out=<dir> --js=tools/endscreen.mjs` (`MODES=battle,pit`): ends each mode as a win and a loss on four screen sizes, then presses the buttons. With friends: `tools/endscreen_net.js` in `tools/netplay.mjs`.

![win and loss](../images/feedback/onemenu/endscreen.webp)

## Test rooms: ONE test menu, never buttons over the game

Colin has had to say this more than once. `src/15d_testmenu.js` puts one small plate beside the music and TV buttons; tapping it folds out the room's test buttons. It starts closed.
Build your row of test buttons as a `div` with `data-testbar` (or the usual fixed bar) and add it to the body: it is moved into the menu by itself. Never place test buttons anywhere else.

## The buttons on the screen

`src/12zzzg_hudbtn.js` skins the play buttons (camera, music, TV, EXIT, HOVER, GET IN, weapons, bomb, the bottom row). Places, sizes and jobs belong to their own files. What you press is a cut-corner plate, what you fire is round, the bottom row stands on the screen's edge. Violet rim = there, cyan = on or ready, pink = pressed.
A new play button: add its id to `plates`, `rounds` or `tabs` in that file. Debug panel, TITLE: BUTTONS ON THE SCREEN (`jax.hudbtn`, OLD = the thin grey circles).

![the play buttons](../images/feedback/bigpush/menus/hud_buttons.webp)

## The interact button

One small plate in EXIT's column says what she can do here: OPEN, GET IN, TALK, PICK UP, SWAP, KICK, PULL, LIFT, PUT DOWN, TRY, ARM, USE (a longer cue goes on two lines). One tap does it, and so do the pad's Y and the key G. Code: `src/15z_onebutton.js`. (Colin, Dec 24 2026: the big ring by the thumb is gone; nothing happens because a thumb rests on the look side.)

- **The list**: `ixList()` asks every owner what is in reach. The nearest wins (measured to its edge, a little less when it is behind her); the one shown stays until another is 0.4 m nearer, and 0.16 s after it is gone.
- **A new thing to use**: one `ixAdd(thing, 'WORD', () => doIt(), x, y, z, height of the arrow, its half size)` in `ixList()`, or push a function to `IXB.more` (it gets `ixAdd`). A word gets its icon in `IXI`. Never a ring, never a thumb hold, and nothing in `gpIxFind` (that is the old ring's).
- **`gioNear()`** still names the ride, entries `[thing, do, word]`. Beside a ride the still thumb gets her in too (12zzp); that is the only hold on the look side.
- **A hold**: `{ hold: seconds }` fills the button. Used for PUT DOWN (.3 s), so the tap that lifted a thing never drops it again. `{ down: true }` = on touch down (the Mother's wheel, whose finger goes on to choose).
- **A press counts only if it began on the button**, and the button had been there for 0.18 s.
- **The mark**: a small pink arrow over the thing, never over her (Colin): if she stands on the thing, or it would be in front of her on the screen, there is no arrow, only the button (`ixOnHer`). A gun keeps its gold outline. What she carries, and the rooms you can go into, have none (a room gives no place).
- **The place**: always the gun's column, right under the reload button's place. Little room above the bottom row (375 x 667): the gaps shrink to 6 px, it does not move aside. Only a full column sends it to the nearest free spot. A new HUD button: add its id to `ixRects`.
- Owners ask `ixThumb()` and `ixOne()`; both say no while the button is on.
- Debug panel, HUD / BUTTONS: INTERACT BUTTON (`jax.ixring` = 1: the old ring). `JAX.ix.list()` = what is in reach now.
- Test, real touches, upright and sideways: `node tools/onebutton.mjs out gun car crate` (`SIZE=430x932`, `SHOTS=1`).

### Every place that has a prompt

Tried on 375 x 667 with real touches: a thumb rests on the look side for a second (nothing may happen), then one tap on the button.

| place | word | tried |
|---|---|---|
| a gun on the ground (`?sb=holster`) | PICK UP / SWAP | yes |
| a loot crate (the city) | OPEN | yes, also with a gun beside it |
| a car | GET IN | yes |
| the walker's crate, the walker (`?sb=mech`) | OPEN, GET IN | yes |
| a bin or skip, junk (`?sb=nightalley`) | KICK, PICK UP, PUT DOWN (hold) | yes |
| a locked door (`?sb=nightalley`) | TRY | yes, also with junk in her hand |
| the vault door (`?sb=door`), the shelf (`?sb=reach`) | OPEN, PICK UP | yes |
| a slackjaw (`?sb=gawkers`) | LIFT | yes |
| the hub's people (`?sb=construct`) | TALK | yes |
| the Mother (`?sb=mother`) | USE: tap, or hold and slide to one | yes |
| machines: all 14 kinds, the rocket tank too | PULL, PUSH, TURN, RIDE, OPEN THE TAP ... | yes |
| arcade, laundry, cinema, diner, club, clinic, workshop, noodles, tubes | PLAY, OPEN, ORDER, RING ... | yes |
| the sector beacon (`?sb=beacon`, both bases down) | ARM, then its own LOCK dial | yes |
| the nap creature (`?sb=street`, awake) | SIT | yes |
| bike, jet, truck (the city) | GET IN | yes; the button goes while she rides |
| the Mother on her back (`?sb=mother&carry=1`) | PUT DOWN (hold) | yes |

No walk-up prompt, so nothing to try: the paint shop and the sound shop (menus), the hero swap plate in the hub (it works by standing on it), PUT AWAY over a car (its own button).

**Clear of the rest**, upright and sideways: 375 x 667 and 430 x 932, also with the reload button up (6 px or more to the nearest button). EXIT and HOVER show only while she rides, and then this button is away.

### Handover (Dec 24 2026)

- **Tried and dropped**: a time limit on a press (a slow frame ate the tap); a free spot beside the column on a small phone (it hung lower and further left than on a big one).
- **Two guns on the ground**: `05g_loot` keeps `LOAD.near` on the gun the button names until another is 0.4 m nearer, and never changes it under a finger. Before that, the gun she had just dropped took over in the middle of a press and the tap was lost.
- **Weak**: no arrow for rooms; where a crate, a walker and the jet share one pad, she has to step to the jet's free side to get GET IN for it.
- **Open**: nobody has tried it on a real phone yet. The place is in `ixPlace`, `px` and `py`.
- **Test**: `tools/onebutton.mjs`. Several places of one sandbox run on the same page, so what the first leaves behind (a gun on the ground, junk in her hand) can fail the next: run that one alone. A big `SIZE` needs `J=1`. Its `crate` and `puzzles` fail because of where they put her; use the city.

![before and after](../images/feedback/bigpush/onebutton/before_after_up.jpg)
![reload up, two phones, both ways round](../images/feedback/bigpush/onebutton/two_phones.jpg)
