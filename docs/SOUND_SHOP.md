# The sound shop: the pistol's shot and the car's engine, picked by ear

`?sb=sounds` (dev list: MECHANICS, SOUND SHOP), the pause menu's GUN + CAR SOUNDS, or the perf rows under AUDIO. Tap = hear it, USE THIS = saved for the whole game. CLASSIC (today's sounds) is the default for both.

| What | Where |
|---|---|
| The page, the shot, the engine player | `src/12zwb_soundshop.js` (`SSH`) |
| Gearbox, throttle, tyres, boost (shared by every engine) | `src/12zw_drivesnd.js` |
| How the files are made | `tools/sfx_soundshop.py` (`pistol <takes>` / `engine`) -> `audio/opt/*.jxa` |
| Rendered without the game, levels, reels | `tools/soundshop_bench.mjs`, `tools/soundshop_reel.py` -> `audio_feedback/soundshop_*.mp3` |
| What plays while she stands still | `tools/idlesnd.mjs <title, city or a sandbox> [seconds]` |

Saved as `jax.snd.pistol` and `jax.snd.eng.<buggy, rambler, hero, truck>`. Only the chosen files are fetched and unpacked (a shot about 80 KB, an engine about 1 MB); trying one lets the last one go.

## The pistol
- Rejected earlier: the "pew" synths (`gs_*`, build 827), the sci-fi types (`gn_*`), two .22 recordings. Nothing like them here.
- THUP a tube, POP a cork, SNAP a taped drum, PUNCH a bag, KNOCK a log with a dull wooden tick. Four takes each, never one twice running.
- Under .25 s, under 1 % of the energy at 2-5 kHz (CLASSIC 18 %). In a fast run they sit about 2 dB under CLASSIC, 4 to 5 dB through a phone's speaker.
- The faster she shoots the softer it gets, to -2.5 dB; back after .4 s.
- Every use of the `shot` sound follows it (the duals, other players, the menu's shots). USE THIS also turns the old SYNTH gun set off.

## The engines
- Two loops each, made on a circle (no seam), crossfaded at the same firing rate. `SSH.EN[k].f` must match the numbers in the tool.
- Holding a steady speed steps the engine back over about 1 s; the gas opens the tone; a slow random wander on pitch and level.
- Letting go after a pull: LAZY V8 a few soft pops, TURBO a flutter, SQUID two bubbles.
- The boost, the tyres and the suspension are the same for every engine. The motorcycle keeps its own.

## The metal tink (perf AUDIO: METAL TINK, OFF = all of this)
Standing still for 60 s, logged with `tools/idlesnd.mjs`, these were bright, short and played by themselves:
- `imp_knock`, every thud, kerb and falling plate, and what the old ping had been turned into: its files were 6 kHz ticks. Now `knock_soft_1..3`, a wooden knock at 340 Hz. One hit in six of `imp_metal` was a bare 6.7 kHz tick: out for good.
- Loot drops: each bounce, anywhere in the city, a stone chip pitched up to 4.6-9.6 kHz. Now a low tok, only near her.
- Rain on metal (awnings, dumpsters) rang at 1.3-3.6 kHz: the dull patter now. Wet cars dripped the two brightest drops: out.
- The walker hive's door clanged every half minute at any distance: a thud, only near it.
- The title's own machinery (hero forming, name plate) pinged at 1.9-5.3 kHz: a dull tok.
