# THE DEPLOYABLE BOOMBOX

Colin's concept: `images/reference/boombox/boombox_ref.webp`. His words: "build this highly complex audio system... in pieces, so a guy throws a little pad down and the pad unfolds into this boombox. Change the music, hit a button and it folds up into a ball or a cube, and he grabs it again."

Code: `src/05s_boombox.js`. Sandbox: `?sb=boombox&go=1`. Headless frames: `node tools/bbxshot.mjs work/shots`.

## Build order
1. **The model as a modular kit** (build 1167, done).
2. **Living parts** (build 1168, done).
3. **The fold.** A cube / puck state, the animated unfold and fold back with mechanical sounds, a scrub slider in the sandbox.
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
