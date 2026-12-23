# Chip Fight

`?sb=chipfight` (dev list: MODES > CHIP FIGHT). You + 4 bots in a yard of dead slot machines. A test: is the scramble after a kill fun?

Files: `src/12zzw_chiparena.js` (the place, `CFA`), `src/12zzw_chipfight.js` (chips, bank, bots, round, HUD, `CF`), `tools/chipfight.mjs` (check), debug `JAX.chipfight`. Nothing of it runs outside the sandbox.

## Rules

| | number | switch (perf CHIP FIGHT) |
|---|---|---|
| Round | 180 s | ROUND |
| Everyone starts with | 10 chips | START WITH |
| On a K.O. you drop | 50 % of what is above the first 5 | DROPPED ON A K.O., ALWAYS KEEP |
| The house throws in | +4 chips per K.O. | HOUSE THROWS IN |
| Dropped chips are free for | 8 s, blinking for the last 2.2 | FREE FOR |
| Magnet | 2.6 m (bots 1.7) | MAGNET |
| Chips lying around | 22, one back every .5 - 1 s | LYING AROUND |
| Bank | first at 38 s, then every 52 s, open 15 s, 5 s warning | BANK EVERY, BANK OPEN |
| Bank counts | 13 chips / s, faster with a lot (about 2.6 s for any pile) | BANK COUNTS |
| Bots | 4 | BOTS |

- Most BANKED wins. Carried chips count for nothing.
- A hit stops the counting for 1.1 s.
- The house's +4 is not in the brief: without it a K.O. on a fresh fighter (10 chips) drops 2, which is no burst at all. Set it to 0 to try without.
- Values: a chip is worth 1, 5 or 25 (bigger). A burst is at most about 32 pieces; 96 on the ground at most, after that a new one makes the nearest one worth more.

## Chips

One instanced mesh (the track chip's shape + paint) draws all: ground, air, backs. The notes are the track's (`chip_note` up the scale, `chip_jack` on every tenth); 12 or more in one go end with the drawer (`cv_tally`) and a big +N. Pulled chips land .034 s apart, so a scoop pays out one by one.

On the back: up to 39 chips lying flat in one, two, then three columns.

## Bots

`botPlan` / `botSense` are wrapped: (1) bank, if it is open, they can still make it, and they carry enough (`need`: 7 / 11 / 16 / 26 / 40, dealt again after every K.O. = the greedy ones), (2) chips near them, worth against distance, (3) the richest with 14 or more, wherever that is, (4) the usual fight. `cfWay` takes them up the stairs to the deck.

## The yard

42 x 34 m. Metres from `CFA.O`, x east, z south. Plinth 2.2 m with the bank tower; west deck 3.2 m (stairs north + south, a way under it); east terraces 2.2 / 4.4 m; bridges between. Built with the food pit's helpers and shader (own sheet `CFS`), lamps `CFL` baked in. The glove on the tower points at the open bank and spins for the 5 s before.

Banks: `CFA.banks` = north (ground), deck, top terrace.
