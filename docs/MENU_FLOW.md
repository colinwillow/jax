# Main menu flow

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
