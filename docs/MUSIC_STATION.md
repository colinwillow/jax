# MUSIC STATION

Colin's idea, his words cleaned up: "A whole section dedicated to MUSIC: you change the music from the START SCREEN, a cyberpunk retro BOOMBOX STATION, a cool scene."

A second idea he is NOT sure about yet: a MUSIC button on the HUD. She THROWS DOWN a little futuristic pad, and it UNFOLDS into a boombox. Changing the music is then a physical space in the world, not a menu. The inspiration is a game where every menu lives in the world. Mid-fight, a FORCE FIELD / safety bubble pops up around her while she picks a track. Players could abuse the bubble in multiplayer, so it would be a room setting (enable / disable).

## What music the game has now

| # | file | title | by | notes |
|---|---|---|---|---|
| 1 | `audio/music/chopped_classical_funk.mp3` | Chopped Classical Funk | Colin (his own song, Dec 3 2026) | 2:58, the game's only song so far |

**The engine** (10_update `MUSIC`):
- One `<audio>` element is streamed through the AudioContext (gain node `MUSIC.g`, since iOS ignores `<audio>.volume`).
- The playlist loops in order. It starts on the first touch and pauses while the page is hidden.
- The warm-up hushes it (`WARMUP.musicHeld`), and voice lines duck it (`musicDuck`).
- Perf AUDIO has MUSIC ON / OFF (`jax.music`), MUSIC VOLUME (`jax.musicv`) and NEXT SONG.

**Adding a song:**
1. Drop the mp3 in `audio/music/`.
2. Add `{ f, t, by, c: [colour, colour] }` to `MUSN` in `src/10d_music.js`. `MUSIC.list` is built from it.
3. Credit it in audio/CREDITS.txt and audio/AUDIO.md.

## 1. The title BOOMBOX STATION (slice 1: BUILT)

- **Entry.** A **MUSIC** block on the title ring, before OPTIONS.
  - Its plate is `images/ui/menu/plates/music.webp`. Until Colin makes one, the block shows its text and a music-note icon (the ring's normal fallback).
  - The old tile menu shows it too, since both read `MMS.main`.
- **The scene.**
  - The hero stays on her pedestal at the top of the screen, and the ring hides.
  - A neon retro boombox is drawn live, CYANIDE BOOM-01. It has:
    - two **speaker cones** that pump with the song's bass (an AnalyserNode on the music bus) and glow magenta on the hits;
    - a **cassette window** whose reels turn while it plays;
    - a green **LCD** that scrolls the track name, with the time, a progress bar and TRACK n/N;
    - a 10-band **EQ**;
    - a handle and an antenna.
- **Controls:**
  - PREV, PLAY / PAUSE, NEXT.
  - **POWER** (= perf MUSIC ON / OFF) and a **VOL** slider (= MUSIC VOLUME).
  - Keys: ← → skip, Space / Enter play-pause, Esc / Backspace back.
- **The track shelf.** One card per song, with generated cover art (a synthwave sun in the song's two colours, plus its initials), the name and the artist. Tapping a card plays it.
- **The pick persists.**
  - The chosen track is saved (`jax.musict`, by file). The music starts on it next time, on the title and in game.
  - The playlist carries on in order after it.
- **Closing.** BACK or Esc, and the ring comes back.

**Next on the station (not built):**
- **Her vibing.** A head-nod / shoulder-bob idle on the pedestal while the station is open, synced to the bass value the speakers already read (`MUSS.bass`).
- **Track art in the world.** Each song's cover on a holo card that floats over the boombox.
- **A plate image** from Colin (`music.webp`).
- **Play modes.** REPEAT ONE / SHUFFLE (a toggle on the boombox, saved).
- **A real 3D boombox model** on the stage instead of the canvas drawing, if he makes or buys one.

## 2. The in-game DEPLOYABLE BOOMBOX (waits for his go)

- **Trigger.** A MUSIC button on the HUD (small, near the menu chip). On desktop it's a key.
- **The throw.**
  1. She tosses a palm-sized puck forward. It reuses the 09c throw arc, so it lands on her heading about 1.5 m out.
  2. It lands, clicks, and UNFOLDS: panels hinge out, two speaker cones rise, and a neon ring lights on the ground.
  3. The station UI opens as a small in-world panel over the boombox, with the same shelf / PREV / PLAY / NEXT, while the camera eases to frame her and the box.
- **Picking.** The choice is the same saved pick as the title station. Closing it (or walking about 4 m away) folds the box back up. It flies back to her hand, or blinks out.
- **The SAFETY BUBBLE (optional).**
  - Mid-fight, a hex force field pops up round her and the box while the UI is open.
  - It blocks damage both ways: she can't shoot out.
  - It caps at about 8 s, then pops. There's a 30 s cooldown between bubbles.
  - Opening the box with no enemy in about 25 m spawns no bubble at all, so it isn't a free shield.
- **Multiplayer rules:**
  - The music itself is per-player (each phone plays its own pick), so the box is cosmetic to others: they see her throw it and see it unfold.
  - **ROOM SETTING `music bubble` ON / OFF** (the host sets it; default OFF in versus, ON in co-op). When OFF, the box still deploys, but there's no bubble, and taking damage folds it.
  - The bubble can't be opened while carrying an objective (beacon / flag), and never in the last 30 s of a match.
- **Perf panel** (house rule: every switch lives there): MUSIC BOX ON / OFF, BUBBLE ON / OFF, BUBBLE TIME, BUBBLE COOLDOWN.

## Build order

1. **Title station.** Ring block, boombox scene, shelf, controls, the saved pick that plays in game. **Done.**
2. **Station polish.** Her vibing idle, floating track art, play modes, his plate.
3. **More songs** as Colin makes them (only data: `MUSN`).
4. **Deployable boombox, solo** (when he says go): the HUD button, the throw + unfold model, the in-world panel, fold-back.
5. **Safety bubble**, with its caps and cooldown.
6. **Multiplayer.** The box is shown to others over the pose stream, plus the room setting `music bubble`.
