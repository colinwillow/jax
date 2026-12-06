# Loading emblem — motion spec

Colin's brief (on build 973): shapes, not lines. Each group gets its own isolated, designed motion, like motion graphics: elegant, at its own rate. Nothing moves randomly.

The code lives in `index.html` (the `EMB` script next to `#load`). Every number in the table below is a named constant in `EMB.SPEC`, so it can be retuned in one place.

Coordinates are in viewBox units (1000 x 700). The emblem's centre C is at (500, 175).

## LOADING: the choreographed loops

| Group | Shape | Motion | Period | Easing | Phase |
|---|---|---|---|---|---|
| **TRIS**: the 3 corner triangles, as a set | filled triangle shards (side 46) in the big triangle's corners | out along their own axis from C (+42); the whole set then **revolves 360° around the emblem's centre** (world space: each shard keeps facing the centre, like a turning ring), then back in; rest | 4.8 s | in-out cubic (move), in-out quart (orbit) | all 3 together |
| **FRAME**: the big triangle | 3 filled edge bars (10 thick, chamfered ends) | the bars stay still; a bright pulse runs around the perimeter | 2.4 s per lap | linear | — |
| **RING O**: the outer segmented ring | 12 filled wedges, r 104–118, 22° each | rotates clockwise | 16 s per turn | linear | — |
| **RING 1**: the solid ring | 8 filled arcs, r 70–80, 36° each | ratchets counter-clockwise 45° per step (a mechanical tick) | 1.2 s per step | out-back on each step | — |
| **RING 2**: the dotted ring | 20 dots, r 54 | breathes: radius ×0.84 ↔ ×1.12, the dots brightening in a wave | 3.2 s | in-out sine | the wave runs round once per period |
| **RING 3**: the inner ring | 6 filled wedges, r 26–34 | rotates clockwise | 6 s per turn | linear | — |
| **CROSS**: the crosshair | the vertical stroke (line) + 4 filled tick bars at r 40–50 | the ticks push out 7 and back, one after another (N, E, S, W) | 1.6 s | in-out sine | 0.25 per tick |
| **DOT**: the centre | a filled dot + a thin halo ring | a double heartbeat (1 → 1.28 → 1 → 1.14 → 1) | 1.6 s | out | — |
| **ARMS**: the lines | the arm strokes stay lines | a bright pulse flows outward along each arm, from the triangle to the tip | 1.8 s | in-out (the pulse) | L and R together |
| **CHEVRONS** | 3 filled chevrons per arm | march outward one after another, in step with the pulse (+10, then back) | 1.8 s | out | 0.12 apart |
| **DIAMONDS** | 1 filled diamond per arm (+ an inner outline) | a crisp 90° turn per cycle, timed to when the pulse reaches it | 1.8 s | out-back | at the pulse's arrival |
| **TIPS** | filled arrowheads | nudge +6 as the pulse lands | 1.8 s | out | the end of the pulse |
| **CIRCUITS** (below the bar) | lines | sparks run along each trace | 2.4–3.4 s | linear | staggered 0.26 s |

The bar fills with the real load (`window.LOADSHOWN`).

## READY: the lock-in (`EMB.lock`)

Each group eases from its live loop pose to rest, in this order, 110 ms apart:

1. RING 3
2. RING 2
3. RING 1
4. RING O
5. CROSS
6. TRIS
7. FRAME
8. ARMS / CHEVRONS / DIAMONDS / TIPS

Rotating rings snap to their nearest symmetric angle (360°/n), so they never unwind. Each step is a 260 ms out-back with a tick. A soft latch sounds at the end. The chevrons turn to point inward as the arms lock.

## READY: armed and alive (from the latch on)

Colin: "a sci-fi button: loading = spinning up; ready = it has come together, now PULSING, waiting for you to push it." It is never still. Everything locks to ONE beat (`SPEC.ready.beat`, 1.4 s):

- **Glow**: every shape breathes together, brightest on the beat, dimming to 0.74 between beats.
- **Energy wave**: a front leaves the dot on each beat and travels out through the rings to the arms (radius 0 → 460 per beat). Each group flashes as it passes:
  - the rings swell 5–8%;
  - the dotted ring's dots brighten;
  - the ticks, the triangles and the frame bars push out a few units;
  - a pulse runs out along each arm line;
  - the diamonds swell;
  - the tips nudge.
- **Rings tick in unison**, counter-wise, every 2 beats, out-back: O +30°, 1 −45°, 3 +60°. The diamonds turn 90° on the same tick.
- **Chevrons**: they point inward and march toward the centre (the button), outer first, on each beat.
- **Keystone**: the centre dot double-beats on the beat.
- **Frame**: a slower pulse laps the triangle once every 2 beats.
- **Words**: PRESS blinks once per beat; START glimmers every 2 beats.

## FINGER DOWN: open (`EMB.press`)

The open grows while you hold (time-based, about 1.2 s to full) and trembles once fully open. A tick sounds at each quarter of the charge. At full open:

- the rings turn apart: O +30°, 1 −42°, 2 grows ×1.25, 3 −75°;
- the TRIS slide out +46;
- the FRAME bars part +18;
- the ARMS slide out +70;
- the CROSS ticks push out +14.

## RELEASE: the keystone burst (`EMB.release`)

Everything flies out along its own axis, spinning and fading, with 12 small spark dashes. The bar, circuits and stem slide straight out. Then into the title (about 0.76 s).

## Future: HOLD TO CHARGE in the iOS app (Colin, Dec 6)

Built as HOLD TO START in build 1103.
- Tabled in 1105: TAP is the default again because the start sound didn't play.
- HOLD is still on the perf switch (DEBUG: HOLD TO START).
- He loved the animation and wants it back for the native iOS app, with real haptics.

His vision:
- **The thumb on the centre:** the player puts their thumb on the emblem's centre (the keystone dot), and a glow rings the thumb, centred on the touch point. The ring is a lit stroke, not a glow ball.
- **Spin-up in sync with haptics:** as the hold continues, the emblem spins up and expands, in sync with a haptic vibration that rises in intensity and frequency. iOS Core Haptics: a continuous event whose intensity and sharpness ramp with the charge.
- **A charge sound on top:** a whooshing / whirring sound (a rising turbine) layered over the existing quarter ticks and the charge hum.
- **Full charge:** the click and lock, a strong haptic transient, the flash and punch-scale, then advance.
- **Let go early:** the emblem springs back, and the haptic and the sound wind down with it.

Notes for the native build:
- The web version's charge, spring and full-charge logic is in index.html (`EMB.holdT`, `EMB.letGo`, `EMB.onCharge`, `EMB.onFull`). The hold input and the hum are in src/08_select.js (`HOLDS`, `holdHum`).
- The audio-unlock issue that tabled it on the web (no sound before the first gesture ends) doesn't apply in a native app.
