# THE DEPLOYABLE BOOMBOX

## THE CASSETTE (the box you see today)
Colin, Dec 24: "rebuild that now so that thing can fold up too and fold out better". The cube with lids below is the OLD one (perf PLAYER & MOVES, BOOM BOX: NEW / OLD, `jax.bxnew`, reloads).

- **Body and fold**: `src/12zzx_rb8_boombox.js` (hive kit, her paint, 2 draws, about 5,000 triangles). **Everything else** (throwing, the button, the panel, the player, `bbxHear`) is still `src/05s_boombox.js`. In NEW mode rb8 replaces `bbxKit, bbxFoldPose, bbxLive, bbxFoldSfx, bbxMeasure` and wraps `bbgFold, bbgPress, bbgTick`.
- **Folded = a giant cassette tape** (56 x 40 x 13 cm). Its front is two speaker boxes lying face down; the reel hubs are the magnets on their backs; its top edge is the handle; its back holds two horn pods, two feet, the antenna.
- **`bxPose(R, T)`, T 0 .. 2.1**: the feet push it upright (they stay flat on the floor), the handle rises on its rods, the speakers pop and swing out one after the other, get deep like two drawers, the pods tip over the top edge, the antenna swings up and grows, then deck, display, dials, keys, faders; the tape door drops open and shuts; the cones come forward last. Nothing is scaled. Folding = backwards in `BXG.fold` (1.05 s), unfolding takes the BOOMBOX FOLD TIME setting. N or the button while it folds turns it round.
- **Living** (`bxPlay`): cones, pods and the hop of the whole box follow the bass; the display, the lamps round the woofers, the faders and the dial follow the bands; the reels and hubs turn; the play key stays down while it plays, PREV / NEXT press their keys; the song's name is on the display. All its lights are one 256 x 128 canvas (`bxFace`), redrawn at most 18 times a second.
- **Back to her**: it flies at its real size into her hand, then she tucks it away behind her (`BXG.tuck`).
- **Tests**: `node tools/boombox.mjs out throw,play,fold,catch,turn,cost`, `?sb=boombox` (test menu: FOLD, CYCLE, PIECES, PLAY, NEXT), showroom row `boombox`, model only: `tools/hive/view.mjs` kind `boombox`.

# THE OLD ONE, and everything both share

Colin's concept: `images/reference/boombox/boombox_ref.webp`. His words: "build this highly complex audio system... in pieces, so a guy throws a little pad down and the pad unfolds into this boombox. Change the music, hit a button and it folds up into a ball or a cube, and he grabs it again."

Code: `src/05s_boombox.js`. Sandbox: `?sb=boombox&go=1`. Headless frames: `node tools/bbxshot.mjs work/shots`.

## Build order
1. **The model as a modular kit** (build 1167, done).
2. **Living parts** (build 1168, done).
3. **The fold** (build 1172, done).
4. **In game** (build 1175, done, solo; others don't see the box yet).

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

## In game (build 4)
- **Deploy.** Press **N**, or the **♫ MUSIC** button at the front of the HUD.
  1. She tosses the folded cube about 1.7 m ahead. It flies in a tumbling arc.
  2. It lands with a clunk and a bounce, turns to face her, and unfolds. The fold timeline runs over `BBG.dur` seconds.
- **The track panel.** It opens while she is within `BBG.near` m (3.2 m) of the open box.
  - One card per `MUSN` song, with `musCover` art.
  - ◀◀ / ▶❚❚ / ▶▶, plus FOLD and ✕. ✕ hides the panel until she walks off and comes back.
  - It calls the 10d player directly: `musPick` / `musToggle` / `musPlaying` / `MUSIC.i`. Picks are local, per phone. It never ducks the music.
  - `MUSS.boxOpen` is set while the box is open, for a future vibing idle.
- **Fold.** FOLD, N again, the button again, or walking off past `BBG.far` m (14 m) all fold it. The cube then flies back to her hand and is gone.
- **Perf MISC:**
  - BOOMBOX IN GAME: the key and the button (saved as `jax.bbxg`).
  - BOOMBOX MULTIPLAYER: allowed while online (saved as `jax.bbxmp`). When OFF and `NET.on`, the button hides and N does nothing.
- **Not yet built:**
  - Others seeing the box over the pose stream.
  - A throw animation on the hero (it reuses `sfxThrow`).
  - The safety bubble (MUSIC_STATION.md section 2).
- **State.** `JAX.bbx.BBG` (st: off / fly / land / unfold / open / fold / ret).

## The VEHICLE CUBE (build 1239, Colin's kill-streak idea)
- **Charge.** VOLTS she picks up (`LOOT.volts`) fill the charge. `VCB.need` volts make it full (20 by default).
- **The button.** The ▣ button docks by ♫ MUSIC: above it in portrait, beside it in landscape. It fills from the bottom with the charge. When full it lights up (a breathing pink / cyan border, no CSS filter). Key **Y**.
- **Tap.** The cube appears in her hand, and the button reads THROW.
- **Tap again.** She throws it about 3.5 m ahead.
- **The unfold.** It lands with a clunk and a cyan ring line runs out on the ground. The five lids flip open (servo + clunk), the vehicle grows out of the cube with a turn, and the lids sink. Then it's a normal vehicle.
- **BIKE.** The 05m city bike: the one live bike is moved to the cube and shown.
- **JET.** `jetSpawn(pos, yaw)` from the jet lane, called once when the vehicle starts to grow. It's scaled up if it returns `{ root }` or an Object3D. Until `jetSpawn` exists, the bike comes out instead.
- **WORLD VEHICLES** (default OFF). The parked twin bikes are hidden, and the live bike is parked out of reach until a cube brings it. ON restores the old parked bikes.
- **Perf MISC.** VEHICLE CUBE, VEHICLE LOADOUT (BIKE / JET), VEHICLE CHARGE FULL (debug), VEHICLE CHARGE NEED, WORLD VEHICLES.
- **State.** `JAX.bbx.VCB` (st: idle / hold / fly / open).
- **A clear landing spot (build 1244).**
  - **The check.** Where the cube lands, it checks the vehicle's footprint, `VCB.foot` (1.2 x 0.5 m half sizes):
    - level: 5 floor samples within `VCB.level` (0.22 m);
    - headroom: no block or box at 0.3 / 0.85 / 1.4 m over 9 points;
    - not far above or below her.
  - **The search.** If the spot fails, it tries rings every 0.75 m out to `VCB.reach` (4 m), and the nearest good spot wins. The cube then HOPS there: a tumble, then a clunk.
  - **No good spot.** It opens where it is, and the bike SETTLES smoothly to the lowest bike-ground under its wheels while it grows. No pop-drop.

## Memory (build 1279, Colin's iPhone reload on the first MUSIC throw)
- **What the kit costs.**
  - About 2.9 MB in all: the wear map is 512², about 1.3 MB with mips, plus a tiny bone texture; the vertex buffers are about 1.6 MB.
  - It uses 2 programs (body, glow). The glass was folded into the body: one fewer program, draw and buffer. No shadow on the box, so no skinned depth program.
- **Warm.** In play, the kit is built and drawn once, hidden far below, while the play loader is up. The first tap compiles and uploads nothing.
- **LITE.** When the tracked GPU textures are already past `BBX.liteMB` (380 MB), the kit is built without the wear map.
- **The music** was already streamed: one `<audio>` element through a MediaElementSource, never decodeAudioData of a whole track.
- **The chip.** A line reads `box +N MB (tex, geo, 1st throw +N progs, warmed / LITE)`.
- **GOD MODE: ALL VEHICLES** (build 1280, perf ENEMIES & BOTS, default ON).
  - With god mode on, every vehicle cube is always charged and recharges the moment it's thrown.
  - A ✈ JET cube button sits beside the bike one, so both vehicles are there at once.
  - Each button throws its own vehicle; the loadout is left as it is.

## The THROWABLE REVOLVER (build 1285, Colin: "things that are thrown are all thrown the same way")
- **The cylinder.** The grenade button holds the loaded throwable:
  - GRENADES (always);
  - the BIKE / JET cube when it's charged (both with GOD: ALL VEHICLES);
  - the BOOMBOX when it isn't out.
- **The look.** A ring of chambers round the button shows them: one dot each, with the loaded one at the top, lit in its colour. The button wears the loaded item's icon and a badge.
- **SELECT** (perf THROW SELECT: BOTH default / SWAP / SPIN / OFF).
  - SWAP: tap MUSIC, BIKE or JET, and a coloured copy of its icon flies into the grenade button and loads, with a revolver click.
  - SPIN: tap or swipe the chamber ring and it turns one chamber, with clicks.
  - OFF: the old separate buttons.
- **The throw.** It uses the grenade button's own input, unchanged: tap, hold-aim or sling. She does her grenade wind-up and throw.
  - At the release frame (05 updateThrow → thrCubeRelease; the sling via a slingRelease wrap), the cube leaves her hand for the grenade's aimed point instead of a grenade. It then lands, hops clear and unfolds as before.
  - The cylinder goes back to GRENADES after the throw.
  - While a cube is loaded, her hand holds a small cube (pink edges) in place of the grenade.
- **State.** `JAX.bbx.THR`.

## The PEZ stack (build 1303, Colin: "think of that section like a PEZ machine")
- **One column on the left** holds the ultimate powers: MUSIC, BIKE, JET, and future summons via `PEZ.add(buttonId, () => ready)`.
  - Slot 1 sits just above the X-ray goggles button, which stays put above the left thumb's pad zone. Slots stack upward.
  - A new item enters at the next free slot with a pop-in.
  - When one leaves (used, loaded into the grenade spot, or not charged), everything above slides down a notch (an eased CSS transition on top).
  - Buttons never overlap; a too-tall stack runs on upward.
  - Landscape: the column sits right of the power-up grid when the grid is in the way, down to the goggles' foot.
- **Vehicle buttons** are in the stack only when ready (charged, or GOD: ALL VEHICLES). The uncharged charge meter therefore has no button showing right now.
- **The CAMERA button** moves up under the bars, top-left, in portrait (CAMERA BUTTON: HIGH, default / OLD).
- **THROW SELECT** now defaults to SWAP: no chamber ring. The grenade button is the lock-and-load spot. SPIN and BOTH stay on the switch.
- **THROW MODE** (perf): THROW (default), AUTO (the swap throws at once, her quick toss at the aim), SKY DROP (it falls out of the sky onto the aim point).
- **Perf MISC.** LEFT STACK (PEZ / OLD), CAMERA BUTTON, THROW MODE, THROW SELECT.
- **Future (not built):** press-and-hold a stack item to open a sub-menu "bin" (e.g. projectiles), for when the stack gets too tall.
- **SMART left column** (build 1316, his overlap shots):
  - Every live left element is an obstacle: each power-up rail button, the camera, the goggles, the bars and the gun label. The stack's slots go bottom-up in the gaps between them.
  - Out of room: BIKE + JET fold into one VEHICLE slot (tap = the last used, hold = switch, label "BIKE ▴▾" / "JET ▴▾").
  - Still out of room: the column moves just right of the obstacles.
  - Perf DEBUG: "left overlap N px" (0 = clean). LEFT STACK: SMART (default) / PEZ (1303) / OLD.
- **Landscape condensed** (build 1321, his "the box + the column eat a quarter of the screen"). With LEFT STACK: SMART in landscape (body.pezland):
  - The power-up grid becomes one narrow frameless column: no frame, no empty-slot circles, 36 px buttons.
  - The goggles sit right under it.
  - The ultimates (40 x 34) stack in a second narrow column right beside it, bottom-up from the goggles.
  - The left HUD is about 2 buttons wide: 97 px against the old 211 px. Overlap stays 0.
  - Perf DEBUG shows "left width N px" next to the overlap.

## The FOOTBALL THROW (build 1323, Colin: "slingshot only ... a cocked-back football throw pose ... a short line, not the full arc")
- **Input** (THROW STYLE: FOOTBALL, default). On the ground every drag on the bomb button is the slingshot pull: pull back = throw ahead, and the pull's length = the distance. The old push-forward stick is muted. Taps are unchanged (ground = quick toss, air = the drop).
- **Pose.** There's no fork / band / pouch and no arm IK. She holds the grenade or cube in the throw clip's wind-up, side-on, with the torso twisted back (FOOTBALL TWIST).
- **Release.** Her real throw clip plays. The grenade / cube leaves her hand at the clip's release frame, on the pull's loft (slLoft), as the preview showed.
- **Guide** (THROW GUIDE: LINE, default). A short arrow from her hand along the launch velocity (heading + up/down). ARC = the full trajectory.
- Done by wrapping 06 gbDecide and 12d slingTick / slingRelease / slLoft from 05s; THROW STYLE: SLING PROP restores them all.
- **Air + vehicles** (build 1326).
  - THROW AIM (in the air): SLINGSHOT (default) inverts the held stick's vertical, so pull UP = in close / straight down. DIRECT = as before. Done by wrapping 06 gbTarget.
  - The direction LINE also shows for an air hold.
  - JET DROP AIM (default ON): on the jet a tap drops a bomb as before. A HOLD opens a pink ring on the ground where it will land, moved by the drag (SLINGSHOT: pull back = further ahead). Release drops the bomb with the velocity that lands it on the ring (05q's capture listener yields with one guarded check).
  - On the bike the bomb button already runs the normal (pull-back) throw; there's no torso twist while riding.
- **THROW GUIDE: START+RING** (build 1329, default; LINE / ARC on the switch). The first ~1.7 m of the TRUE trajectory from her hand, as a tapering, fading ribbon with an arrowhead, plus a ring where the stepped path really hits (floorBelow / solidAt: a roof, a block, the street), flat on that top. Nothing in between. The jet's held drop shows the same: the bomb's start + its true impact ring.
- **THROW LOFT** (build 1330, perf dial ×1.0–1.8, default ×1.25). The football pull's flight time × lift, so the apex is × lift² above the flat sling loft (×1.56 by default), capped at the old high lob. The preview, guide and real throw all use it.
- **Guide restyle + air turn + pose hook** (build 1335).
  - **START+RING look.** The start piece uses a strip with the old arc's own shader (05 ribbonMat: flowing beads, its colour + clock shared), faded out. The ring is a clone of the old landing reticle. The arrowhead is a soft chevron in the same light.
  - **Air turning.** The held air throw turns the view like the ground pull (past the side edge, toward the throw). So does the jet's held drop.
  - **Pose hook.** Set `THS.poseHook = (pose, dt) => {...}` (`JAX.bbx.THS`) and the built-in torso twist is skipped. `pose = { w, k, held, sling, pull, dir }` every frame from the slingTick slot (after the pose layers).

## HUD clearance (build 1350, his 1344 shot)
- **hudClear(x, y, w, h)** (05s). The floating weapon-box label (05k, one guarded call) is slid clear of every HUD rect, toward the screen centre, near its box. The rects are cached and re-measured at most every 250 ms.
- **The RELOAD button** (09h #arBtn, via an arPlace wrap). A magazine icon (inline SVG). It sits in the right column under the weapon pill (landscape: under the weapon row's right end), stepped below the grenade button + its ring zone, never off the bottom. Perf: RELOAD BUTTON LOW / OLD.
- **Air-throw camera hand-back + the stick pointer** (build 1351).
  - **Hand-back.** The jetpack drop look (push up) followed by the slingshot pull (pull down) left the view stuck looking down: the down-shot camera's linger (CAMLK.downT) + its +0.45 "keep the floor on screen" extra held it, and on a phone the gun's air-aim loop (09 ACF) would hold the pitch too. Now:
    - When the grenade's drop look ends (the gesture changed) or the hold is released / cancelled, the linger and the extra are cleared.
    - ACF is parked while a grenade hold is live in the air.
    - Measured: -58 deg -> -14 deg -> -7 deg -> -4 after release (was stuck at -72).
    - Perf: AIR THROW CAM HAND-BACK.
  - **The yellow DASHED line on the bomb stick** is 06 slingDraw's '.slA': the slingshot's own "the throw goes the other way" pointer, from the knob through the button and on. It's now OFF by default (perf STICK THROW POINTER).

## Left buttons MATCH (1353) and reload NEAR (1355)
- LEFT BUTTONS: MATCH (default). In portrait, JET / BIKE / goggles are 50 px glass circles like the right column, with SVG icons and no CSS filter. They stack bottom-up from the right column's lowest button (BIKE lowest), 62 px apart. MUSIC sits beside the camera. PILLS = the 1316 layout. Landscape keeps the condensed columns.
- RELOAD BUTTON: NEAR (default, 1355). The magazine tucks beside the bomb button, under the gun pill. It tries right, then left, then below, never over the pill, the map or the revolver ring. LOW = 1351 (under the column, clear of the bomb ring); OLD = above the pill.

## HUD BUTTONS: PAIRED, the cookie-bite buttons (1367)
- The weapon is one 54 px circle over the old pill. The pill stays in the layout with one slot, so everything anchored to it still finds it.
- The SUB-WEAPON is a 36 px circle on the lower-left diagonal. Its outline has a bite cut by an SVG mask: the big circle plus a 4 px gap, subtracted. The mask sits on an untransformed wrapper group, because a mask resolves in the masked element's own space.
- Tap the small circle: it slides and grows into the main seat while the main shrinks into the small seat (WPAIR.ms), then 06 swapTo runs.
- Tap the main circle: the small seat steps to the next carried gun.
- RELOAD nests on the other diagonal the same way (portrait: upper-left; landscape: under the circle).
- The bomb steps clear (portrait: under the cluster; landscape: left of it).
- OLD = the pill. SVG only, no CSS filter.

## THROW POSE CLASSIC, palmed ball, guide offset + curve
- THROW POSE: CLASSIC (default) = the 1329 wind-up: the clip's own wind-up plus the small FOOTBALL TWIST. QB (1337) is behind the switch. Colin judged the pre-QB pose "pretty much perfect".
- BALL GRIP: PALMED (default). The ball sits out along the right hand's measured palm normal, (index->pinky) x (wrist->knuckles), by its radius. Each finger and thumb joint curls toward the ball's surface (an angle search per joint: its child onto the sphere, never into it). Every rig works. OLD = centred in the fist. The guide starts from the palmed ball.
- GUIDE START OFFSET (default 0.5 m): the strip begins that far along the launch and fades in.
- GUIDE ARC LENGTH (default 35% of the flight): the real bending arc, tapered, with the chevron at its end. The landing ring is kept.

## PERFECT RELOAD FX
- While the boost lasts (09h AR.boost > 0), her rounds swap to a shelled tracer (05s arShot wrap). The hot core sits inside a cyan outline shell: one merged geometry, one additive shader. The shell draws only its face edges as a cyan frame, with light bands running down its length. No sprites or halos, one draw per round as before.
- The grid warp (03b) kicks in. If GRID WARP is OFF, the mode is forced to PRX.mode (default SHEET, the cheapest that reads: lines bend under her shots) without saving it. WARP.gain is multiplied by PRX.gain (2.2), and the boosted rounds paint cyan (U.col). When the boost ends, the mode and gain go back.
- Perf switches: PERFECT RELOAD FX ON / OFF, PRX WARP MODE (SHEET / REVEAL / MIX).
- Debug: JAX.bbx.prxShoot(n, spread, pitch, slow), JAX.bbx.prxDemo(scale).
- WEAPON WARP CHARACTER (ON default): whenever the grid warp is live (his mode, or the boost), each round paints its gun's colour (U.col, unless a power-up gave one) and wakes the sheet its own way:
  - pistol cyan (stock wake)
  - uzi / arc / auto rifle a busy jittering ripple (yellow / cyan / green)
  - rifle a thin white-blue slice along the path
  - minigun red thumps
  - shotgun wide orange impact rings
  Each round leaves an impact ring sized per gun. Rockets keep their blast rings.

## GRENADE COOK in the slingshot
- 09c cookHeld refused a sling pull, because the old 12d prop held the grenade in a pouch. The football throw holds the ball in her hand, so GRENADE COOK (slingshot) ON (default) makes the pull cook like every other hold:
  - the fuse starts at the pull-back;
  - the hand band (green -> yellow -> red) and the speeding tick show it;
  - the rest carries into the throw (05 updateThrow -> cookApply);
  - held to the end = 09c cookOver (HURT: it goes off in her hand; or SAFE THROW, per COOK OVERCOOK).
- OFF: the fuse starts at the release, full. The press's first frame, before the pull reads as a sling, used to arm a silent cook; OFF clears it.
- Headless: a 1.8 s cook threw with 1.0 s left (of 2.8); OFF threw with 2.75; a hold past 2.8 s went off in her hand.
- v2 (his, on 1380: 'the cyan outline doesn't read, the tracers are already white-ish'):
  - The boosted round is a hot core inside a thick outlined DART: a four-sided shell, pointed at the front and flared at the tail. Its facet edges and tail rim are drawn as thick lines; its faces stay empty.
  - Its colour is MAGENTA, the reload bar's PERFECT zone (#ff3ad2). PRX COLOUR switches between MAGENTA and CYAN (1380).
  - The grid paint follows the colour. Each boosted round also pushes the sheet out round it: its negative space, like the Geometry Wars reference.

## WARP CAP (after his 1389 spikes + context loss)
- His case was heavy MG + a perfect-reload boost into explosions. Measured headless on 1388: REVEAL nodes reached 8.6 m tall and 13.6 m sideways; forced SHEET reached 2.8 m / 10.5 m.
- The fix (05s):
  - every sheet node is clamped after each spring step (<= 0.3 m tall, <= 0.4 m sideways, velocities capped);
  - a kick budget of 10 wsBlast a frame (past it each kick is scaled k/n, past 3x it is dropped);
  - the boost no longer multiplies WARP.gain, so it no longer compounds with blasts;
  - the per-round kicks are rate-limited (dart push 10/s a round with no shock ring; minigun thumps 8/s), and at most 6 rounds a frame kick.
- After: max 0.3 m / 0.4 m in both modes, peak 5-7 kicks a frame, none dropped.
- No warp reallocations: the sheet buffers are fixed DynamicDraw (REVEAL ~1.3 MB a frame re-uploaded, SHEET ~0.67 MB), and the geometry count stays flat.
- The forced boost mode stays SHEET: lighter than REVEAL (1 sheet vs 2, about half the upload, ~1.6 vs ~3.3 ms headless).
- Perf: WARP CAP ON / OFF.

## WARP IDLE SKIP (perf pass: REVEAL cost 12.5 ms a frame on his phone)
- Changes (WARP IDLE SKIP ON by default; OFF = the old path):
  - In REVEAL her running wake is no longer fed to the sheet. REVEAL never drew it (it stamps no reveal), but it kept the ground sheet stepping, rebuilding and re-uploading all the time she moved.
  - A settled sheet or field skips its scroll as she crosses a cell. At rest the shifted grid is identical, so there's no wake-up, no full rebuild and no upload.
  - Phones (coarse pointer, or jax.w30=1): the sheets' rebuild and upload, and the field's step, run at 30 Hz. The springs still step at 60.
  - The WARP CAP clamp (1391) now only runs on a sheet that stepped. It was looping over every node every frame.
- Headless REVEAL, warp ms per frame / upload per frame:

  | Scenario | Old path | New | New, 30 Hz |
  |---|---|---|---|
  | Idle | 0.47 / 13 KB (1.07 with the 1391 clamp loop) | 0.35 / 11 KB | 0.37 / 12 KB |
  | Walk | 2.5 / 584 KB | 0.13 / 2 KB | 0.12 / 2 KB |
  | Fight (MG + blasts) | 4.1 / 700 KB | 4.0 / 637 KB | 2.7 / 327 KB |

- Debug: JAX.bbx.WPROF (per-part ms, uploads, field wake sources), JAX.bbx.WIDLE.

## GOGGLES SPOT: LOW
- His complaint: the X-ray goggles were at the top of the left side, out of reach.
- Cause: in portrait, the 1353 MATCH stack put the goggles last (top) and hopped the stack over the power-up rail. Under the rail there's only room for one 50 px slot above the right column's floor, so JET and the goggles both clamped at the ceiling (y≈192) and overlapped by 50 px.
- LOW (default): the goggles take the lowest left slot (level with the grenade). What doesn't fit under the rail goes in a second column beside it, bottom-up from the same floor: BIKE level with the goggles, JET above it. Measured overlap 0.
- TOP = the 1353 order.
- Landscape is unchanged: the goggles sit under the rail column at ~65% height, where the original layout had them.

## AIR THROW AIM: ANGLE
- His bug: thrown in the air (jetpack / jet feet), the arc launched angled DOWN when high up. Every airborne throw lobbed at a GROUND point (05 throwVel(hand, target)), so altitude tilted the launch.
- ANGLE (default): in the air the drag sets the launch PITCH relative to the horizon, independent of altitude.
  - The target's horizontal distance from her (what the drag already sets) maps to the pitch: GREN mid = straight out (0 deg), max = up 35 deg, toward 0 = straight down.
  - The speed is the ground throw's arm to mid.
  - The preview (05 drawGuide) runs that launch for its real flight; the landing marker sits where it actually lands (stepped: gravity, blocks, ground).
  - The release throws the same launch.
- On the ground nothing changes. GROUND POINT = the old behaviour.
- Measured, neutral drag, release pitch: ANGLE 0.0 deg at 2 m and 0.0 deg at 15 m (preview 0.0 at both). The old mode gave +39 deg at 2 m and -27 deg at 15 m.

## LEFT COLUMN: ONE + no weapon fold button
- His notes: on 1403 'the JET sits one column over -- nothing should really be sticking out'; and on the '-' over the weapon buttons, 'I don't know why you would minimize two buttons into one... it's just extra stuff'.
- LEFT COLUMN: ONE (default; TWO = 1403). Every left button is in one aligned column at the safe edge. Bottom-up from the floor (portrait: the right column's lowest button; landscape: near the bottom):
  - the goggles, BIKE, JET (+ other summons; in landscape also MUSIC, as the camera is hidden there);
  - then the power-up rail, moved up to sit right on the stack. Its visible height snaps to whole power-ups and it scrolls for the rest (at least two show);
  - then the camera on top (portrait, MUSIC beside it as in 1353).
  - Only if even that can't fit do BIKE and JET fold into the one vehicle slot (1308).
  - Measured: overlap 0 in both orientations. The rail shows 2 of 3 power-ups and scrolls for the third.
- WEAPON FOLD BUTTON: OFF (default). 08 #railfold is hidden, and a rack already folded is unfolded once. ON = back.

## BOOST ROUND: FLAME
- His note (1388): 'the outline reads as an outlined rectangle, a blockout; put a bit of heat behind them, a fire streak, so they feel powerful'. His reference is the Geometry Wars grid, where the round's wake carves a rounded flame-shaped negative space.
- FLAME (default; OUTLINE = the 1388 dart):
  - Core: a lathed spindle with a pointed head, rounded body and soft tail, white-hot shading to the boost colour.
  - Heat streak: two crossed tapered planes with a flame shader, widest just behind the core, thinning out, flickering, white -> the boost colour -> gone. No sprites, no dots.
  - Grid wake (prxArc, 20/s a round): the sheet is parted round the round's last 2.4 m, narrow at the round, widening into a rounded arc and closing. It stays inside the 1391 cap.
- One ShaderMaterial for both looks (aLay picks the part), so it's one program, compiled at boot. Both geometries are pre-warmed hidden.
- Perf: the forced SHEET warp used to compile its line + fill materials on the first boosted shot, mid-fight. Two tiny hidden sheets (the fill both un-patched and GI-patched, the two variants the real one compiles) are now warmed at boot. Measured: 0 new programs on the first boosted shots (it was +2).

## PERF PANEL SEARCH
- His ask: '~1000 switches across the sub-menus, I can't find anything' (e.g. HELPER ROBOT (DEV) in PLAYER & MOVES).
- #psrch is a text field pinned (sticky) at the top of the perf panel.
  - Typing filters live across every section and sub-menu: case-insensitive, matching the label, its current value text and its section name.
  - The matches are the real controls, left in place, so a tap works as before. Every other row and the section heads are hidden. Sub-menus holding a match are opened for the search only.
  - Each match carries its section as a small grey breadcrumb.
  - Empty = the normal panel. The x (or Escape) clears it. The query is kept for the session (sessionStorage jax.psq).
- 16 px text, so no zoom on focus. While the keyboard is up, the panel is sized to the visual viewport so it scrolls above it. Typing never reaches the game's keys.
- The index (~1450 control rows) is built when the panel opens. No CSS filter.
- Headless iPhone 13: 'robot' -> 9 matches over LOOK / PLAYER & MOVES / ONLINE / AUDIO; 'helper' -> 6; 'grenade cook' -> 1. Tapping HELPER ROBOT in the results toggles it OFF -> ON.

## RELOAD TAP vs JUMP (09h arPre)
- His note: while a reload ran, every right-pad tap went to the reload, so he couldn't jump until it finished.
- Now only the FIRST tap of a reload is the attempt (perfect / good / jam), and that touch is eaten so it never also jumps. Every later tap in the same reload is a plain jump. With ACTIVE RELOAD off, no tap is eaten. Swipes / flicks / holds never were.
- Perf RELOAD TAPS AFTER THE TRY: JUMP (default) / EATEN (the old behaviour).
- Headless touch taps on iPhone 13 during a reload:
  - JUMP: tap 1 = the try (JAM, still on the ground); tap 2 jumped (y 1.7 m); tap 3 jumped again.
  - EATEN: all three eaten, no jump.

## BOOST LOUD (his, on 1446: 'can't tell the perfect-reload rounds apart in a firefight')
- Each boosted shot:
  - the round x1.8 thick / x2.4 long (the heat streak ~2.6 m), with a brighter white-hot core;
  - a MAGENTA muzzle flash: the gun light tinted and bigger, held magenta for its moment (05g mgTick resets it white every frame), plus a small magenta burst at the muzzle;
  - a low thump layered on the shot (rate-limited).
- Each boosted hit: a magenta + white burst and a x1.5 grid ring.
- While the boost lasts: the weapon button (PAIRED circle or the pill) pulses magenta (body.prxb, a CSS stroke / border pulse, no filter).
- Reuses the puffs, the gun light and the sound: no new material, no new program. Measured: programs unchanged across the first boosted shots, day + night.
- Perf: BOOST LOUD ON / OFF (OFF = 1446).

## THE LOOT CRATE
- Asset: his models/powerups/crate.glb -> tools/crate_prep.py -> crate_1k.glb (texture 2048 -> 1024 webp; 151 -> 88 KB). Body + LID (a child, its pivot on the hinge). The planes have no thickness, so the materials are DoubleSide.
- Placement (CRATES ON, default):
  - the 6 start guns (05g LOAD.start) go in crates, spread x1.7 so the crates don't touch;
  - 4 power-up crates go in a ring round the start;
  - every gun beacon (05k gbSpawn) spawns a crate holding its gun; the beacon gets the gun back once it has risen, so its respawn logic is unchanged.
  - Seated with groundUnder.
- OPEN:
  - Near a closed crate (< 1.9 m) it glows. The equip hold (right thumb down + still, G, or gamepad X) for 0.35 s opens it.
  - She turns to it and KICKS (a procedural leg flick on RightUpLeg / RightLeg after the clips). It SHAKES, and the lid swings ~112 deg on its hinge with an overshoot.
  - The item RISES ~1 m out of it as a HOLOGRAM: one shared scanline shader (cyan -> magenta, fresnel, flicker), x1.5 scale, the drop's own slow spin.
  - The normal pickup takes it: a gun with the equip hold / slide, a power-up by walking in (the hologram switches off as it flies in).
- BREAK: each crate is a PROP (id 'crate'), so shots / melee / blasts reach it. 09 smashProp (wrapped) -> lcrBreak: the lid + body fly off as tumbling double-sided pieces, plus debris + dust, and the hologram item is there. There's no random loot roll for these.
- Emptied crates fade out after 20 s.
- Pre-warmed: the crate (one clone at y -60) and the hologram material, so no new programs on the first open (measured).
- Debug: JAX.bbx.crateAt(item, dist), crateOpen(C), crateBreak(C), lookCam(...).

## HUD LAYOUT: CORE BAR (his, on 1491)
- CORE BAR (default): ROBOT (05w #hbsum), GOGGLES, JET, BIKE in one row at the bottom middle, centred between the safe edges, just above the home bar. The pads float (a touch on either half becomes that stick), so the bottom middle is the least-used strip.
  - One style in both orientations: 46 px glass circles, the same SVG icons. JET + BIKE sit together, ready to fold into a BACKPACK slot later.
  - The LEFT COLUMN is the power-up rail (all of it) + MUSIC + the camera.
  - OLD = the 1421 one-column layout.
- SAFE AREAS: --sal / --sar / --sat / --sab were never defined, so every JS-placed HUD item ignored the notch. A probe with env(safe-area-inset-*) padding now writes them in px on :root (resize / rotation / every 2 s). The debug override is JAX.bbx.SAFE.ov.
- Readouts:
  - The '30' badge he saw floating in portrait is the FPS mini pill (not ammo). Collapsed, it now sits under the map with 'fps' on it.
  - The duplicate 'fps . worst . res' line (ghosted behind the bars) shows on the title only.
- Fix: a module-order bug while building this. HUDL used LS before LS was declared, which aborted the rest of the module at load. Caught headless (TDZ errors on player / PSEC / gltfLoader) before shipping.
- Tested with Chromium's safe-area override (CDP Emulation.setSafeAreaInsetsOverride), iPhone 13: portrait (t47 b34), landscape notch-left (l47 b21), notch-right (r47 b21). Overlap 0 between the HUD buttons, nothing outside the safe area. (The debug FPS chip overlapping the bomb in landscape is the debug overlay only.)

## PICKUP LOOK: CONE
- His note: 'the hologram BOX around them that's always been there, I don't love it -- just the gun floating, a little beam up from the ground, more like a cone, or just some particles'.
- PICKUP LOOK: CONE (default) hides the gun beacons' holo plinth (05k: base rings + laser lines + wireframe cage + scan plane). Per live beacon it draws instead:
  - a soft light CONE: narrow at the floor, opening up to hip height, fading at its top, brighter at its rim, a slow scanline climbing it, tinted by the gun's tier colour (05k GB.tierCol);
  - 8 small rising streaks inside it.
- No ground disc. The long sky column of the rare guns is kept.
- PARTICLES ONLY = the streaks alone. OLD BOX = the 05k plinth.
- Cheap: two InstancedMeshes, one material each, all motion in the shaders. Measured: no new programs with CONE (the OLD box itself compiles its 4 materials when first shown).
- Power-ups don't use that box (they float as orbs); the crates' risen items are untouched.

## CANVAS FILL (his 1509: a dark band across the bottom of the portrait screen)
- Not reproducible headless (it needs an iPhone home-screen app), and nothing in the canvas / viewport sizing changed between 1505 and 1509.
- The band is the root background (#0b0a14) showing under a canvas sized to innerWidth x innerHeight (00 rszApply) when iOS reports innerHeight short of the full window.
- Guard: in a home-screen app only (navigator.standalone / display-mode standalone or fullscreen), a probe of the large viewport (100lvh) is checked twice a second, and a canvas shorter than it is resized to fill (camera aspect too). Browser tabs are left alone.
- Perf DEBUG: CANVAS FILL ON / OFF, plus a line 'canvas WxH . window WxH . lvh . home-screen / browser . refills N', so his phone shows what happened if it ever comes back.
- Headless check with standalone forced: a canvas shrunk by 60 px was back to full height within 0.5 s.
- v2 (his: the home-screen app launches with a bar at the BOTTOM, a bar at the TOP, or truly full screen):
  - The cause: 00 rszApply sized the canvas from innerWidth / innerHeight, which iOS can report before the standalone window is final (minus the status-bar or home-indicator strip).
  - In a home-screen app the main canvas (class maincv) is now laid out by CSS: fixed, left / top 0, 100vw x 100lvh, !important over the renderer's inline px. It's never sized from an early innerHeight.
  - The renderer + camera are sized from the canvas's own box (or the lvh probe / visualViewport if larger). Re-measured on load, pageshow, visibilitychange -> visible, resize, orientationchange, every 250 ms for the first 3 s, then twice a second. rszApply is routed through the same measure.
  - Any scroll offset is zeroed (the TOP case). The HUD keeps the safe-area insets for its buttons only.
  - Perf DEBUG line: 'canvas WxH at y N . window . lvh . gap top N / bottom N px . resizes'.
- manifest.webmanifest: "display" fullscreen -> standalone (what iOS actually runs; fullscreen isn't honoured there and falls back), plus "display_override": ["fullscreen", "standalone"] so Android Chrome keeps fullscreen.
- v3, APP FILL (his 1538: a ~59.7 pt band at the bottom of the LOADING / select screens = safe-area-inset-top). This is the WebKit standalone bug: on some launches the layout viewport (innerHeight, 100vh / 100lvh / 100 %, fixed bottom:0) is SHORT by the status-bar inset. 1519's poll could not see it, because innerHeight / lvh themselves were the short numbers.
  - An inline head script (index.html, before anything else) sizes the app from the SCREEN in a home-screen app: --appW / --appH from screen.width / height, orientation-aware, plus class appfill on html. It runs only when innerWidth matches the screen width, so an iPad split window is left alone.
  - html / body / #load / #select / the game canvas use them (CSS !important).
  - Re-fit on resize / orientationchange / pageshow / load / visible, and every 250 ms for 6 s.
  - In-game: renderer.setSize (every caller: boot, the dynamic resolution) and camera.setViewOffset (title framing / lens shift / cine) were fed innerWidth / innerHeight. Both are wrapped to the app's real size while it's on; setViewOffset re-sets the camera ASPECT every frame, which undid the first try.
  - The core bar's bottom uses the app height.
  - Perf DEBUG line: canvas + gap top / bottom, innerH, screen WxH, vvH, lvh, env top / bottom, appH (fits N), home-screen / browser.
  - Headless, home-screen forced, the viewport stuck 47 px short of an 844 screen: #load 844, html 844, canvas 844 at y 0, aspect .462 = 390 / 844, 0 resizes (no thrash). Browser mode is unchanged (797). The 1519 launch scenarios (cold / resume / rotate / lock-unlock / scroll) all still OK.

## BOTTOM DOCK (his, on 1530: 'along the bottom bottom... the bottoms flat against the wall, side to side')
- BOTTOM DOCK: ON (default) puts the core row (robot / goggles / jet / bike) ON the bottom safe edge: y = app height - env(safe-area-inset-bottom) - 46, using the app height from APP FILL.
- Each button is a 58 x 46 tab: rounded top (16 px), flat bottom with no bottom border, a baked top sheen (gradients + an inset highlight; no CSS filter). They sit side by side with 4 px gaps, so the row reads as one strip built into the edge.
- Same icons and ready / hold states.
- Portrait and landscape both bottom centre (between the floating sticks' halves). OFF = the raised circles.
- Emulated safe areas (portrait b34, landscape notch left / right b21): flush on the safe edge, overlap 0, nothing outside the safe area.

## ARENA CAM BUTTON (his, on 1630: "we literally have a camera button")
- ONE (default): in the ball arena (?sb=arena) the arena's own NORMAL CAM pill (05y #ballcam) is hidden. The EXISTING camera button (#cam) swaps NORMAL (the close regular cam) <-> BALL CAM with one tap.
  - It calls 05y bcamSet, still saved as jax.ballcam.
  - Its icon follows the mode: the camera for NORMAL, a ball for BALL CAM (same filled style).
- The arena forces the close cam without overwriting the saved jax.cam.
- Landscape normally hides #cam (11b: the view lives in SETTINGS). In the arena it stays, placed just right of MUSIC at the same height.
- Outside the arena nothing changes: top / close / auto. PILL = the old pill back.
- Gamepad: no pad button cycles the camera today (06 pad map), so there is nothing to mirror.

## RELOAD BAR SLIM (his, on 1636: the reload bar is "too fat")
- SLIM (default): the timed reload bar (09h #arBar) keeps its exact width (the timing window, 204 px incl. its side borders) and is half as tall: 20 -> 10 px outside.
  - The body is 8 px with 1 px top/bottom borders.
  - The good zone sits inside the body. The PERFECT zone (+-3 px) and the marker (18 px, 4 px wide) still stand proud of it.
- Opacity: the whole bar at .8, applied by multiplying 09h's own opacity in a wrap of arBarDraw, so its lead-in fade still plays.
- The sizes are stylesheet !important over 09h's inline styles, so its PERFECT / JAM flashes are untouched. No filter.
- Touch: the bar was never the touch target (pointer-events none: the tap is R / anywhere), so the touch area is unchanged.
- OLD = the 16 px solid bar.

## ONE VEHICLE BUTTON (his, Dec 12: one VEHICLE button like the helper robot's)
- ONE (default): #vcbbtn is the only vehicle button; #vcbjet is hidden, so the bottom bar drops a slot and re-centres. It works like 05w's helper button.
- Timing uses the events' own timestamps (the finger's times, not when a slow frame handled them):
  - TAP (< .3 s, not slid off) = deploy or fold.
  - HOLD (>= .4 s, a fill ring) = the icon fan.
  - In between = nothing.
- TAP, nothing out (state v1toss):
  - Her throw clip plays (P.throwT = 0, no aim). The cube leaves her hand at ~.12 s and arcs low to BESIDE her.
  - The spot is the first clear one of her right, left, ahead, behind. It is checked with a footprint per craft (bike 1.2 x .5, jet 1.7 x 1.25) and never closer than 1.35 / 2.1 m (a vcbSpotOK wrap).
  - vcbTick's own landing / hop / unfold / spawn takes over from there.
- TAP, one out (v1wait -> v1fold): if she's riding, she hops off first (bikeOff / jvEject, .45 s).
  - The vehicle shrinks and spins down into the cube and the lids close.
  - The cube zips back to her hand and the vehicle is gone: the bike parked (VCB.spawned = false), the jet JETV.on = false + hidden.
  - The cube comes back charged.
- HOLD: BIKE / JET chips fanned UP over the button (clamped above the bar). Slide + let go = the selection (VCB.pick, jax.vcbpick). If the other kind is out, it folds and the new one comes out.
- Button: shows the selected craft's icon; lit cyan while it is out.
- Keyboard Y = the tap. There is no gamepad vehicle binding (06 pad map), so nothing to repoint.
- TWO = the old bike + jet buttons with the aimed throw.
- Headless note: swiftshader runs ~1 fps, so the browser stamps a 90 ms touch ~1.2 s apart. The proof (work/veh1.mjs) stretches the thresholds in the test only.

## THE CUBE'S MOTORCYCLE NEVER APPEARED (his, on 1777: "it goes out and then there's nothing there ... been like that for a while") -- fixed
- Cause (measured):
  - The bike exists only with CITY BIKES on (05m bkCityBuild, jax.citybike) or on ?sb=bike, and its tick (10) runs only then.
  - With CITY BIKES: OFF (or any ?sb= page) BIKE.root stayed null. vcbVehicle returned early, so the cube opened on nothing, and VEH1 even marked a BIKE as out.
  - The jet worked because jetSpawn builds the jet on demand.
  - With city bikes on, the bike was always there (headless: 16 meshes, 5 drawn = the new model, beside her).
- Fix: vcbBikeEnsure() at every bike toss (VEH1 tap, vcbPress, thrSwapIn) switches the bike on and builds it on demand. Its parked twins stay hidden (vcbWorld), so no city bikes appear.
- Proof (work/bkprobe.mjs, CB=0): fresh load, no bike object -> first toss builds it and it unfolds beside her -> fold (gone) -> second toss (back).
- The JET icon (PZI.jet) is now the JET BIKE, side on: hull + nose, saddle, bars, tail fin, a booster pod on its arm, hover dashes. Same outline style as the motorcycle icon; no filter.

## ONE RIDE-PROMPT WRITER + THE BAR FLUSH (his, on 1793)
- Stuck FLY ring, cause: the RIDE / FLY hold ring (05m bkP) had two writers, each inside its own vehicle's tick: bkPrompt (bikePost) and jvPrompt (jetPost).
  - The cube's fold sets JETV.on = false, which stops jetPost, so the jet's last 'flex' stayed up.
  - With the bike's tick off (city bikes off), nothing else cleared it either.
- Fix: ridePrompt() in 05s is the one writer, every frame (its own rAF).
  - It reads what exists: the craft built, its tick live (bike on / city; JETV.on), visible, parked / not ridden, near (re-measured < RIDEP.r m) or riding + holding.
  - bkPrompt keeps only bkDbBtn; jvPrompt is a no-op. The fold also clears near / hold.
  - Text: RIDE / GET OFF for the bike, FLY for the jet bike.
- Proof (work/ridep.mjs): jet and bike each go out -> ring -> ride -> off -> fold -> no ring; then out -> fold while standing by it -> no ring.
- BOTTOM BAR EDGE: FLUSH (default): the dock's flat bottom sits ON the screen edge (y = app height - tab height), over the home-indicator strip. A tap there is a tap; only an upward swipe is the system's. SAFE = 1548's spot above the inset.

## GATE CHARGE-UP LIGHTS (his, Dec 13) -- src/05zg_gatelights.js (own part, after 05zb_rafters)
- Wired from outside: it wraps 05za conPadTick (theirs first) and only READS CON.g / CON.gateF / CONGATE / CON.arm / CON_DEST / conDiveDest. Nothing in 05za changed (the Construct worker was told the names it reads).
- 6 LAMPS up each side on the ring's inner lip, pulled clear of the chevrons. Arming a destination lights one pair at a time bottom -> top (1.2 s), each step a click + a rising tone.
- All lit = the RING (a face band + the inner edge, brightest at the hole) lights and PULSES (1.8 s), with a SPILL and RAYS:
  - The spill: a strip laid on the sampled plinth / steps / hall floor; the shader shapes the opening's fan, fading, with streaks.
  - The rays: 9 thin wedges out of the opening, fading.
- Colour = the destination's (CON_DEST.col).
- Disarm (CHARACTER pad / CON.arm null) = down top -> bottom. A new destination while lit = down, then up in its colour. A skydive destination never charges (the gate stays shut).
- Cost: 4 draws (lamps opaque, ring / spill / rays additive), no lights, compiled at build.
- Perf LOOK: GATE LIGHTS: ON / OFF. Debug JAX.gate { GLT, arm(id), disarm(), pin(n) }.
- Gotchas hit: `half` is a reserved word in GLSL ES 3.0 (the spill didn't compile); the ring used vI undeclared. Both fixed; the console shows no shader errors.

## RELOAD BTN (his, Dec 13: "I never even realized that little tiny thing was a reload button ... it's so hard to hit")
- LOW (default): 09h's #arBtn (its show / hide + tap unchanged) becomes a full-size ring button.
  - Size and style: 52 px (the grenade's size), the gun button's ring style.
  - Position: in the gun's column (centred on its x), 10 px under the lower of the grenade and gun buttons, clamped over the bottom bar and the bottom safe area.
  - Icon: a circular arrow round a magazine.
  - Progress: the reload fills its cyan ring (every frame, from AR.st).
  - It leaves the paired weapon button's nest (no bite).
- Measured (iPhone 13, emulated insets):
  - Portrait: centre (351, 494), no overlaps, bottom 520 (the bar at 618).
  - Landscape: centre (627, 188), no overlaps.
- The right thumb pad is dynamic (its origin is the touch-down), so the button simply takes its own patch, like the grenade above it.
- The perfect-reload timing bar is unchanged. OLD = the small capsule.

## HUD SURGE + BREAK-OFF (his, Dec 14: "really dynamic, and shows you, man, you just got hit")
- One shared effect: hudPulse(el, 'hit' | 'gain', strength). An element first = the new surge; the 11b form hudPulse(kind, s, el) still runs its LIT neon layer.
- The SURGE: a pre-made gradient band in a clip layer, moved with transform; the glass wash is opacity only.
  - On the top panel the layer is masked by the panel art (it lights the glass, not the empty corners). A div holds the layer itself; an svg / img gets a short fixed overlay.
  - hit = white-hot core with red edges + a red wash; gain = cyan / green.
  - Hits within 120 ms merge (proof: 3 hits in 4 ms = 1 surge + 2 merged).
- HIT on the health bar (an hpDraw wrap): the panel surges, and its strength scales with the damage.
  - Each lost chunk (an hpChunkFall wrap) is a clone over its slot: green -> RED (cross-fade + swell), cracks out, falls with gravity + spin, fades. Gone ~.6 s after the break, with 3 shards.
  - Big hits (>= 20% of max) shake the whole panel, scaled by the damage.
- HEAL: a cyan surge; the new chunks pop 0 -> 1.1 -> 1 (staggered) with a glint.
- GAINS: POWER / VOLTS values, the power-up rail button, and the weapon button on an ammo pickup (sfxAmmo wrap).
- No CSS filter / drop-shadow / backdrop-filter; no loops (WAAPI per event; nothing running between events).
- Perf LOOK: HUD PULSE (the surge) ON / OFF, HUD BREAK-OFF ON / OFF (OFF = the old fall).
- Test (work/hsg.mjs): the animations are frozen at set times for the strips (headless is too slow to grab them live).

## INTERACT SPOT (his, Dec 14: the TALK ring "appears wherever my right thumb last was ... on top of the grenade button")
- FIXED (default): every press-and-hold interact prompt sits at ONE spot: the hub NPC TALK ring (12g hubTalkP; hubTalkTick wrap), PICK UP (05g eqP; eqPromptTick wrap), RIDE / FLY (bkP, ridePrompt).
- The spot is the right thumb's natural rest (74% / 73% of the safe area in portrait, 74% / 66% in landscape), or the nearest point to it where the ring (64 px + 12 px) clears every HUD button:
  - grenade, the gun (+ the paired button's sub circle), the reload button at its LOW place even while hidden
  - the bottom bar, the maps, the rails, the camera / music / vehicle buttons
  - It stays on the right half, inside the safe area.
- Recomputed on resize / rotate and once a second, never per frame.
- Only where the ring is DRAWN: the hold (thumb still anywhere on the right pad, G, the pad's bound button / LOAD.padHold) is unchanged.
- Measured in the hub next to an NPC (iPhone 13, emulated insets): portrait (225, 495), landscape (506, 244), overlapping nothing.
- FOLLOW THUMB = the old (the last touch-down).

## FILTER BUTTON (his, Dec 14: flip the look filter while playing and see what it costs)
- A small round button top-left, right of the health / power panel; under the panel if the map leaves no room. Camera / music style, a TV glyph, the mode in small text, crossed out when OFF.
- TAP = 05zh KL.flt.mode OFF <-> the last on-mode (jax.fltlast; first time TOON). It is the SAME value the perf LOOK > FILTER row writes: it saves jax.flt and refreshes VFL.rows, so the menu row follows.
- An fps chip under it: the last 0.5 s average, from one rAF counter, plus the mode.
- Hidden in RECORD MODE (html.recmode), FILM (body.film), select (body.selecting). No filter / shadow / backdrop.
- Perf LOOK: HUD: FILTER BUTTON ON / OFF.

## HUD LAYOUT RULE (his, on 2066 territory: "No UI or HUD elements should overlap ... the winning bar ... not in the centre ... Why would there be two maps?")
- HLAY: a HUD panel registers (hlayReg({ id, prio, vis, size, anchor, region, apply })).
  - Every 300 ms + on resize, the solver places each visible panel (by priority) at the free spot nearest its anchor (4 px grid, y weighted x3), inside the safe area.
  - It stays clear of every fixed HUD piece (hlayObst):
    - health panel + weapon label, map frame / minimap
    - gun, grenade, reload (LOW place), paired-gun circles
    - bottom bar, camera, music, rail, vehicle / goggles / robot / skates
    - the shield bar, the mode label
  - It also stays clear of the panels already placed.
- Registered:
  - SCORE BAR: 12h #terpill + its colour strip as one slim panel; the anchor is the top centre. Landscape: in the top band. Portrait: no room there, so just under the band. The mode label folds into it (a ::before tag; #sblabel hidden while it shows).
  - FILTER button + its fps chip: one group, chip beside the button.
- ONE MAP: territory's tiles are drawn INTO the square minimap as its ground (secMapFill wrap, world space, under the dots); 12h's own tile panel is hidden (terBarMap wrap). Cube paint's 3-D trackball (or the FLAT net) takes the minimap's slot inside its frame (cpMapTick wrap; the minimap hidden under the frame).
- ONE FPS: with the filter button showing, its chip is the readout and the debug fps mini-pill hides (fpsChip wrap; the full debug panel is untouched).
- 12h / 12i are unedited: all wraps from 05s.
- Perf LOOK: HUD LAYOUT RULE ON / OFF (OFF = the old placements).
- Measured (iPhone 13, emulated safe areas), territory + cube paint, both orientations: no overlaps among the HUD pieces (the cube sits in the map frame by design).

## (2067 follow-up, his) the FILTER button in the LEFT group, the FPS pill back on the right, nothing mid-top but the score bar
- The FILTER button registers ('filter', prio 1). It is one more button in the camera / music group: anchored right of MUSIC (or of the camera), centred on its row, with MUSIC's size + look (radius / fill / border copied; lit = the cyan). It has no fps of its own (#fltfps hidden).
- The FPS PILL is THE readout again (08 FPSC mini, tap = the debug panel). The 2067 hide is gone. It registers first ('fps', prio 0), anchored at its old spot (right-aligned under the map frame); coreReadouts takes the solver's spot (--fpsT / --fpsR). In landscape it steps off the gun to the left.
- The score bar ('score', prio 2) keeps the top centre (landscape: in the band; portrait: flush under it, y 151-172).
- Solver: the grid now runs THROUGH each anchor, plus candidates flush against every obstacle edge (exact fits); pad 2 px.
- Measured (iPhone 13, emulated safe areas), city + territory, portrait + landscape: no overlaps.

## THROWABLES PICKER (his, Dec 18)
- A bottom-bar slot (#thrpick, one more core-bar tab; HUDL.ids at load) shows the loaded throwable's icon + count.
- HOLD (.4 s, a fill ring) or a tap opens the picker: glass chips above the bar, one per kind with its count:
  - GRENADE (AMMO.grenade or ∞)
  - PLANT BOMB, only where its system runs (12m NAT.on, the nature sandbox), ∞
  - SPIDER / DRONE / TURRET (05zm deploy balls)
- TAP a chip (or slide + let go) = 05s thrSwapIn: it flies into the GRENADE button and loads into the cylinder (THR.K + a thrItems wrap: listed while its count > 0).
- The grenade button / gesture then throws it exactly like a grenade. At the release frame (05 updateThrow -> the thrCubeRelease wrap; the sling too):
  - a deploy ball goes through 05zm ballSpawn from her hand with the grenade's own velocity (throwVel);
  - the plant bomb goes through throwGrenade (12m turns it into the pod).
- It stays loaded until its count runs out, then falls back to GRENADES.
- Counts: TPK.ammo (spider / drone / turret 3 each to start); throwAmmoAdd(kind, n) for pickups.
- Gamepad: HOLD the d-pad UP = the picker; LEFT / RIGHT (or the left stick) choose; let go = load. swapTo is held off while it is open. No pad button used the bottom bar before.
- Glass style, baked shadows, no CSS filter.
- Proof (work/tpk.mjs, CDP touch, portrait + landscape): tap opens; tap SPIDER loads (the grenade button wears it, count 3); grenade-button taps spawn spider balls (3 -> 2 -> 1 -> 0); at 0 it falls back to grenades.
- (Dec 18, the look worker: plant bombs EVERYWHERE)
  - PLANT BOMB is offered wherever 12m says it is ready: JAX.nature.plantReady() is true and JAX.nature.throwPod(from, vel) exists.
  - It is thrown through throwPod with the grenade's own launch velocity, and counts down from TPK.ammo.ivy (5).
  - In the nature sandbox (NAT.on) it stays the grenade itself, unlimited.
  - Tested with a mocked API: offered with 5; one throw = one throwPod call (her hand, the grenade velocity), count 4.
  - (2175's API, final) the gate is JAX.nature.plantReady existing (12m is always loaded; the growth wakes on the first pod); the throw is throwGrenade(hand, vel, 'plant'). Tested against the real 12m in the city: offered with 5, one throw -> 4, no errors.
- (his, on 2178: "the circles run off the right edge, DRONE and TURRET OVERLAP ... designed better") THE TRAY:
  - One glass panel of small chips (46 x 54 rounded tiles: icon, short name, count) in a grid.
  - Every layout from one row down to 4-per-column is placed by the HUD layout solver (hlaySolve: inside the safe area, above the bottom bar, clear of the gun / grenade / reload (LOW place), maps, panels); the one whose bottom-centre lands nearest the slot wins. More throwables = more rows, never overlap.
  - The loaded one: its colour border + fill + a check badge.
  - Measured (5 kinds):
    - narrow 320 px: 2 x 3, x 101-213, y 324-512 (the bar at 522)
    - wide 430 px: 5 x 1 over the bar
    - landscape: 5 x 1 over the bar
    - 0 chip overlaps, 0 off screen, 0 HUD buttons covered.
  - The old cause: each 62 px circle was clamped to the screen edge one by one, so the last two landed on the same spot.
- (his: "the little icon flies in from the UPPER-LEFT corner") The fly-in now starts at the tapped tile. Its rect is read BEFORE the tray closes (a hidden element reads 0,0, the old start) and passed to thrSwapIn as a fixed rect. The flying disc carries the item's own icon; grenades fly in too. Measured: tap at (261, 455) -> the flight starts at (263, 457).

## CRT CURVE AMOUNT + the blend through the lens (filter fix)
- Bug (his, TOON+CRT, FILTER BLEND 50 %, CURVE on): the blend mixed the BENT filtered frame with the UNBENT original, so the corners showed doubled edges.
- Fix (look.js fltPass): the lens warp runs first; the blend's unfiltered sample `C(bu) * bE` goes through the same bent uv and edge fade. One lens over the whole result.
- New row in the perf / filter panel, CRT CURVE AMOUNT: OFF / 25 / 50 / 75 / 100 % (`jax.fltcurvea`). It scales the shader bend (`uCurve` 0..1) and the CRTOV overlay's tube corners.
  - With no saved amount: CURVE on = 100 %, CURVE off = OFF.
  - It is independent of FILTER BLEND.
  - `F.curve` (and `jax.fltcurve`) stays in sync as amount > 0.

## DEBUG PANEL CATEGORIES (src/08k_dnav.js)
- The perf panel (behind the build badge) is a two-level menu: category tiles, then sub-category tiles, then the rows. A sticky back arrow + breadcrumb (DEBUG › WORLD 1 › CUBE, each crumb tappable) sits under the search. The open place is kept (`jax.dnav`).
- Only re-filing: every row keeps its element, storage key and handler. Where a row goes:
  1. its declared path, `perfRow('CAT/SUB', el)`;
  2. else the first `DNAV.rules` regex on its label;
  3. else its old section's default (`DNAV.fb`);
  4. else OTHER › MISC.
- An empty status chip follows the row before it.
- Top level:
  - PINNED: long-press any row or tile to pin it, again to unpin (`jax.dnpins`).
  - RECENT: the last 6 rows tapped (`jax.dnrecent`).
  - The tiles show the row's live text. Tapping a plain switch's tile toggles it in place; a row with its own +/- or sub-menu jumps to it and flashes.
  - Then CATEGORIES, then NUMBERS.
- PLACES holds every sandbox as a jump button, grouped WORLD 1 / CITY / ARENAS / NATURE / WORKSHOP / OTHER.
- Search (05s psrch) runs across every sub-category. Each match carries its CAT › SUB crumb; the crumb text matches whole rows only, never their +/- buttons.
- The title's DEBUG pill opens MENUS › TITLE.
- Debug: `JAX.dnav.state()` (path, pins, recent, row counts per sub), `JAX.dnav.go(['WORLD 1','CUBE'])`.

## DEV PLACES IN FOLDERS (src/10_update.js sbOpen)
- The DEV list on the start menu is now folders: WORLD 1 / CITY / MODES / ENEMIES / VEHICLES / NATURE & LOOK / MECHANICS / ARCHIVE (`SBFOLDERS`).
- Each sandbox's folder and its short plain line come from ONE table, `SBF` (keyed by the SANDBOXES q). A folder's rows are listed in that table's order; the long notes stay as the row's title.
- Top level: a SEARCH box (name, line, notes and query, across every folder; each hit tagged with its folder), RECENT (the last 5 opened, `jax.sbrecent`), then the folder tiles with counts. Inside a folder there's a BACK at the top.
- Gate: `tools/check.sh` fails if a SANDBOXES q has no SBF row, or if an SBF row names an unknown folder.
- The perf panel's PLACES uses the same folders.
- Fixed the stale W1 SPHERE notes: it's the 12 m round block planet + the spinning-bands puzzle now, not the 40 m sphere.
- (2393) Every sandbox row is DIRECT by default: its bare URL, or a reload (iOS tab reload, refresh; go=1 is stripped after boot), boots straight back into it instead of the title. Opt out with `direct: false`; `title: 1` rows (the chamber) stay on the title.
