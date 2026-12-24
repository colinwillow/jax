# Main menu flow

## ONE MENU (Dec 24): one place to play (`src/17a_onemenu.js`)

Colin: "I can never find online race or anything ... ROBUGS has its own menu, and the old online modes need to be integrated into the new system. Everything needs to be unified."

![the pages](../images/feedback/onemenu/build2.webp)

- **The ring**: PLAY, JOIN A FRIEND, JACK IN (the hub), LOCKER, TUNES, OPTIONS, DEV. ONLINE and ROBUGS are no longer places of their own.
- **PLAY**: cards by what you do: RACE, BATTLE, FIGHT, BALL + PARTY, EXPLORE, YOUR STUFF. On top ALL / ONLINE / WITH FRIENDS (LB / RB on a pad): with ONLINE on, only what works online is there, racing first. A card that can be played online says ONLINE; ROBUGS says FRIENDS, because there is no match list for it.
- **One page per mode**: ALONE / ONLINE / FRIENDS first, then the mode's own choices, then START. What does not exist yet is grey and says ONLINE COMING. A card opened under ONLINE or WITH FRIENDS has that choice made. Places to explore start at once.
- **FRIENDS** shows the code before the room is open, the same one for the whole visit. START opens the waiting room (a race: its garage or grid).
- **JOIN A FRIEND** takes any code: F, P, Q, L = a race on that track, anything else = the room, and the host's phone says which mode it is.
- **The waiting room** (`12zzze_room.js`) is now the one for all modes but the race, also with the menus' older frame (`html.oner`).
- **BACK TO MENU** leads to `?menu=play&card=<id>`: the page she started from.
- **After a game**: the race's end card has MENU (online LEAVE, which leaves the room); ROBUGS' LEAVE goes to its page; MOTHER MATCH, BATTLEGROUND, TERRITORY, CUBE PAINT and THE PIT have MENU under AGAIN; the pause menu's BACK TO MENU and SHOOTOUT's end card too. A friend who stays keeps playing.
- **Gamepad**: left / right stay in the row, LB / RB = the filter, B = back to the card she came from. JOIN always starts empty.
- Debug panel, TITLE: ONE MENU NEW / OLD (`jax.onemenu`).

### Handover (Dec 24)
Everything is in `src/17a_onemenu.js` (the last part, so it wraps the finished functions); the page builder is `12zzz_modes.js`, the waiting room `12zzze_room.js`, the race's own online rows `15s`. Not checked: real phones, a real gamepad, the live server. Weak: a `?room=` link says FREE FOR ALL until the host answers; Next: ROBUGS with strangers needs a match list on the server.

### A new mode
**One row in `ONEC`** (`src/17a_onemenu.js`) and a picture `images/modes/<id>.webp` (640 x 360, real game picture). Cards stand in the order of the rows; an odd group's first card is the wide one.

```js
mymode: ['battle', 'MY MODE', 'one line about it', { url: 'sb=mymode', page: ['line under the title', 'against the bots'] }],
```
- `url` = its page without `go` and `menu`. Leave it out for a mode that is already in `MODES.LIST` (12zzz_modes).
- `page` = it gets a page with ALONE / ONLINE / FRIENDS. Without `page` the card starts at once.

**Switch FRIENDS on** = add `on: 'f', key: 'M'` to its row. `key` = the first letter of its room codes: one letter no other row uses, not F P Q L (the race), I or O. Then by itself: the badge, the filter, the code, SHARE, JOIN, links, the way back.
- START loads `<url>&go=1&menu=1&match=CODE&mode=<id>&host=1`; the friend's code or link loads the same without `host`. **The mode's own page** opens the room and shows who is there.
- ONLINE as well: `on: 'of'`; START loads `<url>&go=1&menu=1&online=1&mode=<id>`: the page looks for a match itself.

**A second map** = `maps` in place of `url` and `key`; two or more give a MAP row:
```js
maps: [['yard', 'THE YARD', 'two homes, one river', 'sb=roads&two=1&mom=1', 'M'], ['shift', 'THE SHIFTYARD', 'it folds, falls and opens up', 'sb=roads&two=1&mom=1&chg=1', 'C']]
```
Each map has its own letter, so a typed code opens the right map too. A map without FRIENDS needs no letter. Every map after the first shows its own picture on the page when it is picked: `images/modes/<map id>.webp` (640 x 360).

Test before it is switched on: `tools/onemenu_key.mjs` (MOTHER MATCH with friends and its two maps).
- NO CONNECTION: the waiting room, the search and JOIN wait `ROOM_NO` (8 s, src/12zzze_room.js), then say NO CONNECTION with TRY AGAIN and a way back; the net keeps trying by itself and the page goes on when it gets through. An online race does its own (15o: NO CONNECTION, then the rivals). Test: `tools/onemenu_lost.mjs` (a line that never answers).

### Every old entry and its new place

| Old | New | Starts |
|---|---|---|
| ONLINE > 1v1, 2v2, 3v3, FREE-FOR-ALL | SHOOTOUT > ONLINE > players | `mmQuick(mode)` |
| ONLINE > PRIVATE MATCH > HOST > mode | SHOOTOUT > FRIENDS > players | `mmHost(mode)` |
| ONLINE > PRIVATE MATCH > JOIN | JOIN A FRIEND on the ring, or JOIN on any FRIENDS page | `mmJoin()` |
| ONLINE > CO-OP > HOST CO-OP | HAZARD CITY > FRIENDS | `mmHost('coop')` |
| ONLINE > CO-OP > QUICK CO-OP | HAZARD CITY > ONLINE | `mmQuick('coop')` |
| ONLINE > CO-OP > JOIN | JOIN A FRIEND | `mmJoin()` |
| ONLINE > CO-OP > ROBUGS (SOON) | ROBUGS > FRIENDS | `mmHostRb()` |
| ONLINE > RACE, RACE FRIENDS (build 3313) | a track > ONLINE, FRIENDS | the race's page |
| ROBUGS > SOLO | ROBUGS > ALONE | `mmRobugs()` |
| ROBUGS > ONLINE | ROBUGS > FRIENDS | `mmHostRb()` |
| PLAY > RACE, its four tracks | four cards: FUN TRACK, THE PEAK, CUBE RACE, CITY LAP | the race's page |
| PLAY > SHOOTOUT, SMASHBALL | the same cards, ALONE | their old address |
| PLAY > HAZARD CITY | the same card, ALONE | `qdGo('story')` |
| PLAY > every other card | the same card, in its new group | its old address |
| JACK IN, LOCKER, TUNES, OPTIONS, DEV | the same places on the ring | as before |
| links `?match=`, `?room=`, race links, `?quick=` | her hero, then the waiting room, the race or the search | as before |

Not online: BATTLEGROUND, MOTHER MATCH, CUBE BASE, SMASHBALL, TERRITORY, CUBE PAINT; ROBUGS with strangers.

### Tests
- `node tools/menushot.mjs --nopad=1 --vp=390x844 --js=tools/onemenu.mjs`: every card and every choice by touch, to its address (about half a minute; sideways and a pad: tools/menushot.mjs).
- `node tools/onemenu_net.mjs <out> shoot|quick|robugs|story|race`: two phones from the new pages into one game, then the way back to the page.

## THE LINE NOW (Dec 24): hero, CUSTOMIZE over PLAY, the modes. The car is a side door (`src/15r_sidedoor.js`)

Colin: "you choose your car and then you either choose your car again later if you do race mode, or you do a mode where you don't even necessarily have a car."

- SELECT on the hero goes straight to the page with PLAY. SELECT still stands alone on the first page.
- **GARAGE** beside CUSTOMIZE opens the car stage (`FLOW.step = 'ride'`, the code of 15g). SELECT and BACK both lead back to PLAY; PAINT + PARTS opens the workshop at the car, DONE there comes back to the stage.
- **A mode that starts with a car and has no picker** stops at the stage first, with the last ride on it: `CYD.gate` (DRIVE LOT) and every race that does not start in the race garage (`rg=1` in its address). A new one: its id into `CYD.gate`. BACK opens PLAY again.
- `jax.ride` is the one pick, everywhere. `CYR.on` = the pick counts in the modes; `FLOW.ride` = the car is a step of the main line again (perf TITLE: THE CAR STEP, `jax.rideline` = OLD).
- `?menu=mode` and `?menu=ride` open the title on that page (the rooms' DONE uses them; `jax.cz.from` says where she came from).

![before](../images/feedback/roomsflow/1_flow_before_upright.webp)
![now](../images/feedback/roomsflow/1_flow_after_upright.webp)

The title screen's menu flow. The code is in src/08_select.js: `FLOW`, `flowSelect`, `tgaToss`, and the ring menu (`RING` / `rmenu*`).

## Phase 1: STEPS (build 1116, default; perf LOOK: MENU FLOW STEPS / OLD)

Colin: "the hero + mode screen is confusing. Like Rocket League: your pick is remembered, you can always change it, but it's one thing, then the next. Advance, advance, advance."

1. **CHOOSE YOUR FIGHTER**, right after PRESS.
   - Only the hero wheel and arrows are active, under a big title.
   - The announcer says "Choose your fighter!" (vo_an_choose; until that file exists, the browser's speech voice stands in).
   - The last pick is preselected.
2. **SELECT.** She shoots the button and says her select line. The line retries until a take plays, then falls back to another of her lines. She then TOSSES the gun up: it flips once and lands in her other hand.
3. **MODES.** The ring menu: PLAY STORY, ONLINE, ROBUGS, LOCKER, OPTIONS, DEV, BACK.
   - Every pick: she shoots it with the gun in whichever hand holds it, then tosses it across.
   - Sub-rings unfold as before.
   - BACK on the main ring goes back to CHOOSE YOUR FIGHTER.
4. **The final advance (PLAY STORY).** She shoots the ROBOT. If it was still down from an earlier shot, it is brought straight back first. Then the game starts.

## Later: the vision (not built)

**Every advance changes the stage.** The camera moves per screen, as if inside a box / cylinder:
- **ONLINE:** the camera turns right, and the options sit on the right.
- **LOCAL:** the camera turns left.
- **CUSTOMIZE:** the character walks backward into the depth to a claw / generator customiser.
- **LOOT BOX:** the character walks forward, and the camera pulls back to reveal a hidden part of the stage with a loot generator.

**Buttons fold into other buttons.** It extends the ring's space-station deploy.

**Trick-shot variations on the gun toss:** behind the back, around the head. Phase 1 keeps a plain back-and-forth toss.

## The mode menu (builds 2771 + next; src/12zzz_modes.js)

Colin: "a real mode menu, so friends can explore the game from the link."

- **PLAY** (first on the ring, was QUICK PLAY) opens a picture-card page: EXPLORE, DRIVE, FIGHT, SPORT.
  - Each card is a real capture, `images/modes/<id>.webp` (640x360), loaded only when the page opens.
  - The list is `MODES.LIST`: one row per card.
  - From the hero screen: SELECT, PLAY, a card. NIGHT ALLEY is marked START HERE.
- **SETUP** is one shared page for modes with choices (`SETUP.shoot`, `SETUP.arena`).
  - Big chips; the last choice is saved in `jax.setup.<mode>`; START works at once.
  - It shows only options the mode really supports. Its `go()` builds the URL, so ONLINE can reuse the same rows later.
- **SHOOTOUT** is an offline match against bots, in the city with no robots.
  - URL: `?go=1&norob=1&fight=1v1|2v2|ffa4&rules=stock|time&lives&min&ai`.
  - STOCK: team lives are pooled (FFA: your own), and a bot out of lives stays down.
  - TIME: most KOs wins.
- **SMASHBALL** match rules (`?sb=arena&win=goals|time&lim=N`) add the end card on top of 05yb / 05yg. The bots and the goal sequence are untouched.
- **BACK TO MENU** is in every pause and on every end card. It loads `?menu=play`, which opens PLAY once the title is up.
- Perf TITLE: PLAY MENU, CARDS or OLD.

### How the code fits together

Everything lives in `src/12zzz_modes.js`, the last part. Parts share one scope, so it calls `mmOpen`, `navGo`, `botMatch`, `ARN` and `GS` directly.

Hooks it relies on in other files:
- `08_select.js`:
  - `mmDraw` calls `S.draw(B)` for a page that draws itself (`MMS.quick` = the cards, `MMS.setup` = the setup page).
  - `pmShow('main')` adds BACK TO MENU.
  - `mnavSet` scrolls the focused card into view inside `.mmbody`.
- `10_update.js`: `sbTitleUrl()` sends a shootout page back to a clean title.

Page keys:
- `MM.at === 'quick'` is the PLAY page.
- `MM.at === 'setup'` is the setup page (`MODES.setupK` says which mode).
- Both get `body.mmwide`: a wide pane, full width sideways, with the hero-screen UI hidden.

Debug: `JAX.modes` has `log()`, `go(id)`, `setup(k)`, `cfg(k)`, `FIGHT`, `ARNM`, `end()`, `arnEnd()`, `back()`, and `rbg()` (starts ROBUGS).

### Add a card

1. Add one row to `MODES.LIST`:

   ```js
   { id, cat: 'explore'|'drive'|'fight'|'sport', t: 'TITLE', s: 'one line', url: 'sb=xyz' }
   ```

   - Instead of `url`, give `f: () => ...` for something that starts in this page (e.g. `qdGo('story')`, `mmRobugs()`), or open a setup page with `f: () => setupOpen('k')`.
   - Optional `tag: 'START HERE'` or `'VS BOTS'`. START HERE also makes the card pink.
   - A `url` card loads `./index.html?<url>&go=1&menu=1` after her confirm shot.
2. Add the picture: `images/modes/<id>.webp`, 640x360, about 30 KB.
   - Capture it from a real boot: landscape 1280x720, every DOM layer hidden, the chase cam with the hero in frame.
   - Crop the centre 84 % (it removes the lens vignette), then save as webp at quality 78.
   - A missing picture falls back to a short text-only card.
3. Only add a place that boots clean and has something to do. Check it with `node tools/sbcheck.mjs <sb>`. No "soon" tiles.

### Add a SETUP page or a row

Each `SETUP[k]` has `{ t, sub, card, rows, go, pre? }`:
- `card`: the picture id.
- `rows`: each row is

  ```js
  { k: 'key', l: 'LABEL', def, opts: [[value, 'CHIP', 'small line'?], ...], show?: cfg => bool }
  ```

  - `show` hides a row unless another choice makes it apply (LIVES only shows with STOCK).
  - A change that shows or hides a row redraws the page.
- `go(cfg)`: returns the URL to load.
- `pre(cfg)`: runs first, for modes that read localStorage at boot (Smashball: `jax.abots`, `jax.abotskill`).

Saved choices sit in `jax.setup.<k>`. An old saved value that no longer matches an option falls back to `def`.

Add `setupSum` text for a new mode (the line under START), then point its card at `setupOpen(k)`.

**Rule:** never show an option the mode doesn't really do.

### End cards + match rules

- `fightUi()` builds the shared `#fightchip` (the rule / score chip) and `#fightend` (the card with REMATCH and BACK TO MENU).
  - Keys and pad work on it: up / down picks, A or Enter presses, B or Esc goes back to the menu.
- `fightEndShow(title, line)` shows the card. A new mode's rules can reuse both:
  - read its URL params in a `{ ... }` block (like `ARNM`);
  - tick from `fightLoop`;
  - call `fightEndShow`.
- SHOOTOUT (`FIGHT`), in `fightTick`:
  - Starts once in play: `botMatch` seats the bots with teams, `botDiff(ai)` sets the level, then she's put on `spnHerSpot()` (retried until a foe is seated; after 8 s it falls back to `SLICE.spawn`).
  - Pings `botNoise` at her every 5 s so the bots come looking.
  - STOCK holds an out bot's `B.down`. `fightScore()` does the sums.
- SMASHBALL (`ARNM`): `arnMatchTick` reads `ARN.score` and `GS.clock` and waits out the goal beat (`GS.ph !== 'goal'`). The arena's own HUD shows the score; the chip is only the rule.

### What's open (Dec 23)

- **RACE:** no AI racers, laps or race logic, so no setup page. Car and road files are another worker's.
- **Smashball:** REALLY HARD and 3v3 need new arena AI (05yb has EASY / NORMAL / HARD, 1v1 / 2v2).
- **Shootout:**
  - Map: bots only run where `GF.kind === 'flat'` (the city), so there's no second map.
  - Colour: nothing offline shows a team colour, so the row is hidden.
- **ONLINE:** could reuse `SETUP` rows (`go()` would call `netQuick` / `mmHost` instead of a URL).
- **Left out of the cards:**
  - HORDE, W1 GRAVITY CUBE and GRAVITY ORBIT: no goal or end.
  - NEON DISTRICT: not checked; it never finished booting headless.
- **Testing:** headless Chromium (swiftshader) runs at about 2 fps, so bots look slow there. Judge pace on a phone.

## Every screen and its buttons (Dec 23)

Colin: "some of the menu buttons are like the old button style ... some of them aren't even image buttons at all."

**The one style** is the PANEL art (`images/ui/menu/panel/*`: pink corner, cyan edge, hash marks). `src/08l_neonbtn.js` redraws its frame as lines, so it fits any size and stays sharp, with live text on it.
- A new button: class `nb` (one big action) or `ns` (small). An old screen: one row in `NBSKIN`. Nothing else draws a button frame.
- Colours mean one thing everywhere: cyan = a button, pink edge = the main one, pink fill = chosen, acid green = where the gamepad is, grey = not yet.

Before = what was there on build 2857, looked at 1600x900 and 390x844. "Plain" = HTML boxes, no art.

| Screen | Before | Now |
| --- | --- | --- |
| Character select | SELECT (graffiti art), arrows (art) | the same |
| Main ring | a MIX: graffiti plates, panel art, OUTFITS as painted text | panel art on every block (switch: MENU LABELS) |
| DEV list, folders | plain | one style |
| Wardrobe | plain, arrows scattered round her | one style, one low panel with pictures (docs/OUTFITS.md) |
| Paint shop | plain | one style, the same foot row |
| PLAY cards, SETUP pages | plain (cards are pictures) | one style; PLAY opens with the highlight on the first world |
| ONLINE, CO-OP, PRIVATE, HOST, JOIN, ROBUGS, YOUR ROOM | plain tiles | one style |
| LOCKER | plain; closing it opened the old plain list | one style; closing it goes back to the ring |
| OPTIONS card, pause card, RESTART, controls | plain; OPTIONS listed an old pad layout | one style; OPTIONS shows the same pad list as CONTROLS |
| TUNES (music station) | plain, no gamepad at all | one style, gamepad |
| Score card after a run | plain, no gamepad | one style, gamepad |
| TERRITORY and CHIP FIGHT cards, the slots' prize | plain; TERRITORY had no gamepad, CHIP FIGHT's A always started | one style, gamepad |
| Sound shop, match-end card | plain | one style |
| Debug panel | plain | stays plain; works by gamepad |

### The gamepad pass (Dec 23, a pretend gamepad in headless Chromium)

Entered, used and left by gamepad only: character select, ring and sub-rings, DEV list, wardrobe, paint shop, PLAY, SHOOTOUT setup, JOIN (the pad picks the letters), YOUR ROOM, LOCKER, OPTIONS, TUNES, score card, pause card, CONTROLS, sound shop, TERRITORY card, CHIP FIGHT card, match-end card, debug panel (title).

Needs something else:
- Text: signing in to an account, the LOCKER's code box, the DEV list's search. The pad lights the field; the letters need a keyboard.
- CHIP FIGHT's slots: FIGHT on the bar at the top is touch or mouse only. By pad: START, RESTART.
- The slots' prize card, the crate opening and the boombox's own panel in the game were not tried.

Next worker: a new box of buttons = one `NBSKIN` row (the look) + one `MNSCR` row (the pad), nothing else. B on a card with no way back opens the pause menu, which hides the card (`body.paused`).

## CUSTOMIZE (Dec 23; `src/12zzzc_customize.js`)
**Now it opens the garage** (`?sb=garage&kind=…`): one room, six stations, `docs/GARAGE_ROOM.md`. Pad: left / right stay in the foot row, a new room lights the same button (`czLit`). Walked with touch and a pretend pad (`tools/menushot.mjs --serve`): button, all six, DONE.

- The button is a panel right above PLAY, on the screen AFTER the character is picked (Colin, Dec 23: beside SELECT it pushed SELECT off centre and didn't match). Y on a gamepad, or up then A. SELECT stands alone in the centre. The OUTFITS tile is gone (the same room). It opens the dressing room for the hero on show. A hero without clothes shows it grey, SOON. A hero gets it by having a body in `OF.heroes`.
- The foot of the wardrobe and of the paint shop is the same row (`czRow`): ROOMS (a card with every room and PLAY), what the room adds, UNDO, DONE. DONE comes back to the character select with that hero picked, wearing it.
- `body.czroom` hides everything on the page except the room, the cards and the loading picture, so no game HUD can show up in there, also one added later. No pad or key input reaches the game in a room.

## Screens and the gamepad (`MNSCR` in `src/08_select.js`)

The navigator used to know only the title, the PLAY pages and the two cards; the DEV list was open on top and it walked the page behind. A screen that is a box of buttons now adds one row to `MNSCR` (is it open, its box, what B does) and gets the highlight, A / B, the arrow keys, Enter / Esc and the right stick.
- Test: `node tools/menushot.mjs --out=dir --vp=390x844 --serve=9777`, then post steps (`press('down')`, `shot('x')`). It drives a pretend gamepad and boots once.

## WHERE AM I: the way out of every room (Dec 24)
Colin's girlfriend got lost: "I gotta get out of this." So every screen where something is changed has the same three things in the same place. Code: `src/12zzzc_customize.js`.

| what | where | code |
|---|---|---|
| BACK + a line like CAR > COLOUR 1 > MORE | top left | `czBar({ where, back, on, room })`. It listens to no key: B and Escape of each screen call `czBack()`. Returns `{ el, show(on), end() }` |
| ROOMS, (RANDOM), UNDO, DONE | the foot of the panel, DONE big at the right | `czRow(par, mk, at, go, { rnd, undo, can })` |
| GO TO: all rooms, ALL GAMES, PLAY + the last game | the card behind ROOMS | `czCard`, `czLast` |

BACK shuts the open layer (COLOUR, MORE ...), then goes to the room she came in by, then out. Everything is saved as it is tapped, so BACK and DONE lose nothing. DONE goes to the page of the title she came from.

**The paths, with the number of presses** (walked by script, Dec 24):

| from | to | presses |
|---|---|---|
| any room | the title, everything saved | 1 (DONE) |
| any room | the last game played (nothing played yet: the hub) | 2 (ROOMS, PLAY) |
| any room | all games | 2 (ROOMS, ALL GAMES) |
| any room | any other room | 2 (ROOMS, its name) |
| a room she went on to | the room she came in by | 1 (BACK) |
| the room she came in by | the title | 1 (BACK) |
| an open layer | its room | 1 (BACK) |
| GARAGE on the title | PAINT + PARTS | 1, and DONE or BACK = the same car on the stage again |
| PRIZE SHOP | where it was opened | 1 (BACK, DONE or X) |

ROBUGS has no address of its own: PLAY opens the cards then (3 presses).

No panel takes more than 31 % of the height upright or 36 % of the width sideways; every button is at least 40 px. The paint shop's extra choices (any hue on one slim slider, print size, MY COLOURS) are behind MORE, a sticker's size and turn behind EDIT.

## The new menus (debug panel, TITLE: MENUS, off by default)

![old and new](../images/feedback/bigpush/menus/menus_new.webp)

- One look for every page: the painted metal frame, brush-letter titles from the UI kit (`docs/UI_KIT.md`), the panel buttons. Pages unfold on a hinge in .32 s and take taps from the first frame. Sounds stay under 900 Hz.
- `src/12zzzd_menus.js`: PLAY cards, SETUP, OPTIONS, pause, controls as key caps, the end card. `src/12zzze_room.js`: JOIN, looking for a match, the room. All of it sits behind `jax.menus` = NEW; anything else is the page as it was.
- **PLAY cards move**: the focused one (on a phone, the ones in view take turns) plays a film of its mode, `images/modes/strip/<id>.webp`. Make them with `node tools/menustrip.mjs alley,roads --raw=dir`, then `python3 tools/menustrip.py dir`. All 14 modes have one (Dec 24). The tool waits out READY..., starts the match where there is one, and puts her on the car or bike. A mode with no film keeps its picture.
- **The room**: each phone films its own hero on the title stage (four small frames, everything the hero wears) and sends that, so nobody loads anybody else's model. A platform is blue when somebody is in, green when they are ready, red when they left, shut when it is open.
- Joining a friend's code lands in the room; the host starts for everyone. If the game is already running, the button says DROP IN. If the host leaves, the next player owns the room.
- Test with two players and a local relay: `node tools/roomtest.mjs outdir` (needs `pip install websockets`).

### The heroes in the room (Dec 23)
Each player films their own hero on the title stage, in the clothes and paint she wears there: eight steps of her dance (0-7), then READY (8-9: the moment in the dance where her hands are highest and she faces us). `roomLit` lends the stage's lights for the frame, `roomPose` puts a clip on her bones and takes it off again, and nothing is filmed while she is still materialising (that grid was what made them look grey). About 16 KB a frame, sent once to each friend. `#mnback` shows the place behind a page that leaves the top of the phone free.

![the room](../images/feedback/bigpush/menus/room_heroes.webp)

## CHOOSE YOUR RIDE (the step between the hero and PLAY; src/15g_ridepick.js)

Colin: "I've seen so many cool things we created, but I can't find any of them... any of the vehicles, any of the guns."

- (The main line until Dec 24, see THE LINE NOW at the top.) `FLOW.step` was `fighter` -> `ride` -> `mode`. SELECT goes on, BACK goes one back. The ride's step keeps the hero step's layout (`body.flowfighter`), plus `body.flowride`.
- `CYRN` = one row per ride: its plate's words and colours, its length, its kind (`set` a hero's car, `fleet`, `crate` = buggy / rambler / 4x4, `lug`, `none`). A new vehicle = one row. And one row in `CBLT` (`docs/CAR_BALANCE.md`): how it drives, and the four bars beside it.
- Hers comes first (`cyrOwn()`). The pick is saved in `jax.ride`: `own` (default: follows the hero), `none`, or an id.
- ONE ride is loaded at a time. The arrows change the plate at once; the ride itself is built .16 s after the last press, and the one before is disposed first. Leaving the step or the title frees it.
- She is moved inside `selRoot` (`cyrAside`), never `selRoot` itself: the chamber, the plinth and the plate follow `selRoot`.
- The plate is drawn from the painted kit (`cyrPlate`): on the 3-D card in portrait, in `#selcard` in landscape.
- IN PLAY: a hero's car = `HC.body` (not saved), so every mode that has the hero car has it. Any other kind: `hcSpawn` called by a mode's own parking (`cyrLend`) notes the place, and `cyrPark` puts the picked ride there. A new mode that parks the hero car: wrap its parking function with `cyrLend`.
- Debug: `JAX.ride.stat()`, `JAX.ride.pick(id)`. Perf TITLE: CHOOSE YOUR RIDE ON / OFF.

## THE PICK IN EVERY MODE, AND THE GUN (build 2 of the ride step)
- The picked ride stands where a mode puts the hero car: city streets, fun track, the Peak, race track, drive lot, cube track, cube race, the story city (there hers is the nearest one now, near where she really lands). ON FOOT = none. BIG LUG stays out of the two cube modes (it walks, the road is for wheels). Not changed: CAR WRECKER, BIKE TRACK and the city pieces keep their own car.
- THE GARAGE opens with the picked ride on the floor. All 22 can be painted there (buggy, rambler, 4x4, BIG LUG: `src/15g_ridepaint.js`).
- One button under the name: on GUNS `CARRY THIS GUN` / `YOU CARRY THIS` (saved in `jax.carry`), on CAR `TAKE THIS RIDE` / `THIS IS YOUR RIDE` (the same `jax.ride` as the menu).
- The carried gun takes her second slot, and is in her hand when the mode opens. Not in online matches, SHOOTOUT links with `match=`, or modes with their own guns (`CYG.skip` in `src/15g_ridepick.js`).
- Picture: `images/feedback/menuflow/garage_carry.webp`.
- The crate: every ride comes out of its box when it lands on the stage. Buggy, rambler and 4x4 use the cut and the moves of `src/12zzs_cratecars.js` (`crfCut`, `crfPose`), without its knocks. Picture: `images/feedback/menuflow/crate_rides.webp`.
- Rambler + 4x4 have ONE model per page, and the story starts on the title's own page: `cyrGive` makes the stage let go of it before the game puts its own out. Keep that when a new vehicle loads its body from a file.
- Test it: `tools/menushot.mjs` with a step file that calls `JAX.ride.pick('<id>')`, then `JAX.ride.stat()`; in a mode, `--ls='{"jax.ride":"egg","jax.carry":"shotgun"}'`.
- How each ride stands (`CYFIT` in `src/15g_ridepick.js`): half width, height, tail, nose, best angle. Nose out to the right, away from the hero; as big as fits before the screen's right edge; it swings slowly round its best side instead of turning all the way. A new ride needs a row, measured unfolded.
- Light (`CYL.on`): the vehicles' own self-light, stronger while the step is open. No light added, no new shader.
- `cyrStand(p, yaw)` (also `JAX.ride.stand`) puts the picked ride at a place, any kind, for a room like the hub. Call it at run time: the part loads last.
- Picture: `images/feedback/menuflow/rides_lit.webp`.

## WHERE A PLAYER FINDS EVERYTHING

"Ride step" = title, SELECT a hero, GARAGE beside CUSTOMIZE. "Garage" = CUSTOMIZE above PLAY, or the card YOUR GARAGE. "Showroom" = PLAY, the card SHOWROOM. A new ride: a row in `CYRN` (`src/15g_ridepick.js`) and a line here.

### Vehicles
| Vehicle | Ride step | Garage paint | Also stands in |
|---|---|---|---|
| Cyan's car, Kuro's car, Mammoth's car | yes (first for its hero) | yes, Cyan's + Kuro's with parts | wherever its hero has a car |
| Rodeo's truck, Stretch's limousine, Fuse's van, Roach's flat one, Seven's needle, Peaches' scooter | yes (first for its hero) | yes | showroom |
| The plain one | yes (first for a hero without a car) | yes | wherever such a hero has a car |
| Chopper, Fat Wheels, Ring, Battering Gun, Rat | yes | yes | drive lot, showroom |
| Gun buggy, Hovercraft, Egg | yes | yes | drive lot, showroom |
| Buggy, Rambler, 4x4 | yes | no | story city; drive lot and tracks have some of them |
| BIG LUG | yes | no | the card BIG LUG, showroom |
| The old motorcycle | no | no | the card BIKE TRACK |
| Boards, jet blades | no (they are worn, not driven) | no | showroom |

### Guns
All thirteen: Garage, GUNS, then CARRY THIS GUN; all are in the showroom under WEAPONS too.

| Gun | Already on the hero without a pick |
|---|---|
| Pistol | yes, always the first slot |
| Super cannon | only that one visit (the next start is normal again); not online, not in a shootout |
| Uzi, sniper, auto rifle, machine gun, shotgun, rocket launcher, heat-seekers, flamethrower, water jet, arc gun, ink gun | no: the garage, or found on the ground and in crates in some modes |
| Rocket hammer (THE BRICK), EMP grenade | not in the garage; showroom |

### Heroes
All are on the first step, CHOOSE YOUR BADDIE: CYANIDE, HONEY, FUSE, ROACH, SEVEN, GRIM, PEACHES, MOUSSA, RELIC, R0-H4, STRETCH, BUNNY, RODEO, HAVOC, BUG, MAMMOTH, KILO, KURO. Other bodies of the same hero (CYANIDE, PEACHES, BUNNY) are her variants there. Each one's super attack: the card SUPER ATTACKS.

## HANDOVER (Dec 24)

Done: the ride step, the pick in every mode with vehicles, the carried gun, the garage opening with the picked ride, light + size on the stage, `cyrStand` for the hub, paint for all 22 rides (the last four: `src/15g_ridepaint.js`, picture `images/feedback/menuflow/ride_paint.webp`). DONE in the garage goes back to the menu with the pick and the paint kept (tapped, 4x4).

Not done or not checked:
- A real iPhone, for all of it.
- The city street sideways is over the LOW budget (160 / 220k) by itself: 182 draws / 291k triangles at the start with the hero's own car, 185 / 320k while riding BIG LUG further along. BIG LUG is 1 to 2 of those draws and 20k triangles. The biggest shares: city blocks 30 draws / 48k, the road 16 / 41k. The street gate measures upright.
- A ride for other players: docs/RIDE_RECORD.md.
- The garage by gamepad; firing each carried gun; MOTHER MATCH with a pick; the two ends of the slow swing on the stage.

## BUTTONS THAT STAND STILL, NO X-RAY, STRAIGHT ARROWS (Dec 24)
- A button that hangs on something in the 3-D scene takes its place from `uiStill(S, x, y)` (`src/08_select.js`), never from a rounded projection: the title's camera breathes, and rounding made whole-pixel steps of it. It moves only when the spot is > 5 px away, then glides. CUSTOMIZE + GARAGE share one place (`CUST.at`); the ring's arrows and BACK use it or the resting place of the logo (`uiRest`).
- Check: `node tools/menushot.mjs --nopad=1 --vp=390x844 --js=tools/titlesteady.mjs` (moves and turns per button; must be 0 for all but the logo's float and the arrows' slow pulse in size).
- X-ray: `xrayGate` (`src/07_player.js`) on every twin; `xrayRoom()` says where there is none (title, hero page, car stage, wardrobe, the hub's swap stage).
- The arrows are the flat drawings (`images/reference/select_title/flat`). CHOOSE YOUR BADDIE stays bent (`tools/bendart.py`).

## The bent name card (Dec 24)
Colin: "if you bent it you'd see a little more of [her feet]". Debug panel, TITLE: `NAME CARD: BENT / FLAT` (`jax.cardbend`, BENT default) and `NAME CARD BEND` (`jax.cardbendR`, the radius in m).
- **Upright** (and sideways CENTRED) it is a real band in the scene (`chbCardBent`, 08e): a cylinder .52 m round, the picture even along the arc, top leaning out .2 rad. That is the bend `tools/bendart.py` drew
  the lettering with. The stage's own radius (about 1.7 m) is hardly a bend at a card's width (4 px): dial it to see. No posts or top lip over it, only a bent foot.
- **Where it stands** (`chbCardFitBent`): evenly between her soles and the lettering's middle. She stands on the iris, higher than the deck the flat card was measured from, which is why the flat one lay over her feet.
  Lowest point of the heroes at 390x844: y 620-629, card top 636. The arrows stand at the card's middle (`chbCardArrows`, by `translate`).
- **Short screens / a home bar**: the buttons keep their size, so there is less room; the title camera then puts her up to 8 % higher (`chbFeet`) and the card keeps its proportion (390x664, 393x852 with 34 px under SELECT).
- **Sideways SPLIT**: the card is a DOM picture in the left column; `ncardPut` bends it on a canvas with the lettering's sum (`ncbDraw`), black corners cut off. The title line's height is now its true one, so the gaps are even.

## THE END OF A MATCH, AND HANDOVER OF THE ONE MENU (Dec 24)
- One end screen for every mode except racing: `src/17b_endscreen.js`, how to feed it in `docs/UI_KIT.md` "The end of a match". Buttons: PLAY AGAIN, then CHANGE MAP / RULES (the mode's own page, `?menu=play&card=<id>`) or CHANGE MODE (`?menu=play`), then MENU (or HUB when the match was opened there). On the gamepad B = MENU.
- The bots' level is chosen on this screen (EASY / MEDIUM / HARD) in MOTHER MATCH, BATTLEGROUND and LONGWAVE, alone only.
- A new mode with an end: build the table, call `esShow`. A new online mode: add it to `esRoom` (who sits there, match number, who owns it) and READY works.
- The PLAY menu itself: `src/17a_onemenu.js`. Tests: `tools/endscreen.mjs`, `tools/endscreen_net.js`, `tools/onemenu_net.mjs`.
- A bot has ONE name (`botName`, `src/12_bots.js`): the hero it is; its own (VEX, NOVA, ...) when a player or another bot already has that hero. Tag, knockout line, tables and end screen all read it; the owner's phone sends it to the guests.
- BLADE DERBY, the skate district and CHIP FIGHT use this screen too (`T.more` = one extra button: FREE SKATE, SLOTS).
- Open: a player who changes hero, or joins later, can end up with the same name as a bot (the BOT mark still tells them apart). TERRITORY shows team names on the end screen, not bot names. An online SHOOTOUT shows a round card, no READY: its rounds start by themselves.
