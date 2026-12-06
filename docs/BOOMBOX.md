# THE DEPLOYABLE BOOMBOX

Colin's concept: `images/reference/boombox/boombox_ref.webp`. His words: "build this highly complex audio system... in pieces, so a guy throws a little pad down and the pad unfolds into this boombox. Change the music, hit a button and it folds up into a ball or a cube, and he grabs it again."

Code: `src/05s_boombox.js`. Sandbox: `?sb=boombox&go=1`. Headless frames: `node tools/bbxshot.mjs work/shots`.

## Build order
1. **The model as a modular kit** (build 1167, done).
2. **Living parts** (build 1168, done).
3. **The fold** (build 1172, done).
4. **In game.** Throw the pad, it unfolds, pick a track, fold it up, pick the cube back up. Multiplayer enable / disable in perf.

## The kit (build 1)
- **One rigid-skinned SkinnedMesh per material, sharing one skeleton.** Every vertex rides one bone at weight 1, so each piece moves on its own pivot and the whole box still draws in **3 calls**:
  - body: worn pink armour, plum gunmetal and cones (vertex colours x a painted wear map, box-projected);
  - glow: unlit pink + cyan rims, strips and icons;
  - glass: the screen and the cassette window.
- **About 7.7k tris.** It builds in about 30 ms.
- **The pieces (bones).** `pad`, `core`, `wooferL/R`, `tweeterL/R`, `sideTw`, `sideBlock`, `podR`, `screen`, `cassette` (`reelL/R`), `badge`, `faders`, `handle` (`armL`, `armR`, `bar`), `ant0`, `ant1`, `ant2` (telescoping), `cableL/R/F`.
  - Pivots and explode offsets live in `BBX_RIG`.
  - `bbxPose(kit, k)` explodes the kit.
- **Panels.** Every panel is a chamfered extrusion with a bevel.
- **Glow.** It comes from shaped geometry only: lathed rims with a hot core line, strips and outlines. No glow balls or sprites.
- **Perf MISC switches.** BOOMBOX TURNTABLE, BOOMBOX VIEW (TURN / FRONT / FREE), BOOMBOX PIECES (ASSEMBLED / EXPLODED), and a link to the sandbox.
- **Debug.** `JAX.bbx`.

## Living parts (build 2)
- **The sound source.** `bbxHear(dt)` reads it.
  - While a song plays, it reads the 10d analyser (`musAn()` / `MUSS.fd`).
  - Otherwise, with BOOMBOX DEMO BEAT on, a made-up 120 bpm groove drives it, so the sandbox is never still.
  - Otherwise it's silence.
- **What moves.** `bbxLive(kit, dt)` drives it:
  - The woofer and side-tweeter cones (own bones `coneL/R`, `stwCone`) pump out on the bass.
  - The 16 EQ bars (bones `eq0..15`, pivot at their foot) follow 16 log-spaced bands.
  - The cassette reels turn while it plays.
  - Every glow line pulses on the beat. That's one `uBeat` uniform, so it costs no extra draws.
- **Perf MISC.** BOOMBOX LIVE (off = a frozen EQ shape) and BOOMBOX DEMO BEAT.

## The fold (build 3)
- **The cube.** Folded, it is a 36 cm armoured cube.
  - Five lids are bones `lidF/B/L/R` plus `lidT`, which is hinged on the back lid. Their rest pose is shut.
  - The front has a dark plate with the triangle logo, the top carries the logo too, and there are cyan corner lights and pink edge lines.
- **`BBX.f`.** It runs from 0 (the cube) to 1 (the boombox). `bbxFoldPose(kit, f, explode)` poses every bone from `BBX_FOLD`. Each piece has a `[from, to]` window and a folded pose (offset / euler / scale) that it eases out of.
- **The unfold order:**
  1. The lids flip flat, then sink under the pad.
  2. The pad spreads.
  3. The chassis grows up.
  4. The woofers slide out.
  5. The side pods and tweeters swing up.
  6. The screen rises.
  7. The deck, badge and faders slide out.
  8. The handle rises.
  9. The antenna swings up and telescopes.
  10. The cables uncoil.

  Folding plays it backwards. `BBX.fT` is the target, and `BBX.fDur` is the full run in seconds.
- **The sounds.** They are synthesized with no files.
  - A servo whirr plays as each piece starts moving (it sweeps up on unfold, down on fold).
  - A clunk plays as each piece lands.
  - A latch click plays as the lids shut.
- **The sandbox bar.** It shows FOLD, a scrub slider and UNFOLD, plus CYCLE (fold / unfold on a loop).
- **Perf MISC.** BOOMBOX FOLD (OPEN / CUBE), BOOMBOX FOLD CYCLE, BOOMBOX FOLD SOUND, BOOMBOX FOLD TIME.
- **Cost.** About 8.2k tris with the lids, still 3 draws.
- **Frames.** `node tools/bbxshot.mjs work/shots TURN:a.png:0 TURN:b.png:0.5` (the third field is f).
