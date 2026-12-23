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

One instanced mesh (the track chip's shape + paint) draws all: ground, air (and backs, if switched on). The notes are the track's (`chip_note` up the scale, `chip_jack` on every tenth); 12 or more in one go end with the drawer (`cv_tally`) and a big +N. Pulled chips land .034 s apart, so a scoop pays out one by one.

What you carry is a number on the HUD, not a tower on your back: see The counter.

## Bots

`botPlan` / `botSense` are wrapped: (1) bank, if it is open, they can still make it, and they carry enough (`need`: 7 / 11 / 16 / 26 / 40, dealt again after every K.O. = the greedy ones), (2) chips near them, worth against distance, (3) the richest with 14 or more, wherever that is, (4) the usual fight. `cfWay` takes them up the stairs to the deck.

## The yard

42 x 34 m. Metres from `CFA.O`, x east, z south. Plinth 2.2 m with the bank tower; west deck 3.2 m (stairs north + south, a way under it); east terraces 2.2 / 4.4 m; bridges between. Built with the food pit's helpers and shader (own sheet `CFS`), lamps `CFL` baked in. The glove on the tower points at the open bank and spins for the 5 s before.

Banks: `CFA.banks` = north (ground), deck, top terrace.

## THE SLOTS (build 2; `src/12zzw_chipslots.js`)
Through the south gate, only between rounds: the start card and the end card have a button THE SLOTS; the bar in there has FIGHT to go back.
One machine, **BIG MEH** (a face; its eyes wake up for a pull), and the bored robot behind his counter (`roboCook`, `roboHead`).

**Hard limits (the brief).** Chips are only earned by playing. No real money, no buying, no cashing out, no store. The odds are on the screen while you stand at the machine, and on the wall: the same table the machine deals from (`CFSL.odds`). Every pull gives something back. A pull that wins nothing shows three DIFFERENT pictures, never two alike (no near misses). Nothing daily. Sandbox only until Colin decides.

**The pull.** Drag the red knob down (or hold E, or X on a pad): the lever follows, clicks on its teeth, springs back if let go early. Past the end the pull is dealt, the reels stop one after another, and the winnings pour out of the tray as real chips to pick up.

| | chance | pays |
|---|---|---|
| three 7s | 1 % | 100 |
| three skulls | 5 % | 30 |
| three crowns | 12 % | 15 |
| three bolts | 25 % | 8 |
| three lucky cats | 12 % | a prize (a duplicate: 10 chips) |
| no two alike | 45 % | 3 |

A pull costs 10. On average 7.7 chips come back, plus the prize; with every prize owned, 8.85.

**Wallet.** What you banked in a round is added to it, kept on the device: `jax.chipfight.wallet`. Won things: `jax.chipfight.prizes`.
**Prizes.** The 16 stickers and every colour that is not a piece's first one, for CYAN / BASE. WEAR IT writes them into her saved look (`jax.outfit.cyanbase`), the one the dressing room uses. The dressing room itself is not locked: everything there is still free to try.
Debug: `JAX.chipfight.slots` { open, give(n), force(row of the odds), show(prize id) = its card, deal(n) = simulate n pulls }. Perf panel, CHIP FIGHT: SLOTS: GO THERE, SLOTS: 100 TEST CHIPS.

## The look of a chip (build 3)
**What was wrong:** the first builds borrowed the track's scrap chip, a bitten-off armour washer: nine jagged corners in bone white. The ink pass only traced that ragged shape; the CRT filter was not the cause (looked at one chip filling the screen, filter on and off).
**Now** (`CFCHIP`, `cfChipMat`): an 18-sided disc, thick, drawn wholly in its shader, so there is no picture, mip or alpha edge: coloured rim, six light blocks, thin even ink, one skull. Pink 1, green 5, cyan 25, gold 100. 72 triangles, one draw for all.
**The counter** (`cfHud`, `CFAIR`; Colin: "you just have the coins on your HUD"): one plate, a chip + a big number. A picked-up chip goes into her, then a drawn one flies to the plate (.42 s, at most 18 at a time, moved by transform only) and the number ticks, bumps and plays its note when it lands. `me.n` is right at once; the screen shows it minus what is still in the air (`cfAir`). A K.O. that costs chips: the plate jumps and goes red, the number runs down in half a second, "-41" falls off it (`cfLost`). A plain hit takes no chips, so it does nothing here. The slots' bar uses the same chip and flight.
**Who is rich** (`cfTags`): a small chip + number over each rival's name plate, in the scene, so walls hide it. The leader (`cfLead`: most banked; before anyone banked, who carries most) has a small crown, the same name as LEADS on the HUD.
**On the back** (`CFTW`, `cfBacks`): perf CHIPS ON BACK: OFF (default) / SMALL = at most 10 tiny chips behind the shoulder, on a spring.
**Stickers** on the cabinets (`CFK`), the reels and the room come from the shared table (`12zzr_paints`).
**Prize card:** clothes are shown on a turning CYAN, eight frames made once by `tools/outfits/prizes.mjs` (`textures/chipfight/`, 57 strips, 1.9 MB in all, about 35 KB fetched per prize). Run it again when a garment changes or a new one is added, else its card has no picture. **What can be won:** the 16 stickers and every garment's OWN colours after the first; not the shared fabrics (TOXIC to CONCRETE, free in the paint shop) and nothing in `OFGONE`.
**At the machine:** she steps to the left of the tray for a pull, the pile lies a moment and then comes to her; the odds fold to one button after the first pull (a tap opens them).
