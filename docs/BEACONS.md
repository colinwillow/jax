# BEACONS -- securing the map (Colin, Dec 5 2026)

Status: DESIGN, not built. Colin's idea, with expansion ideas he asked for. Nothing here is signed off; he picks what stays.
Build rule: each piece is designed and built on its own in a sandbox first (look pass + play pass), then it goes into the world.

## The idea (his words, condensed)
Clear an area: kill all of its bases. Then go to the area's BEACON and ARM it. Arming sets off a pink / magenta EMP-style
electromagnetic pulse that SECURES the area (or raises a force field). Each armed beacon shoots a BEAM up and puts up a piece of a sort of
IRON DOME that keeps the bots out; the minimap updates; maybe ships fly in. A little RADIO voice says "area secured". There's a cool
effect every time. In multiplayer the same beacons make a hold-the-zones mode ("who can hold an area the most / longest") --
the Call of Duty DOMINATION / King of the Hill / Battlefield CONQUEST family.

## How it fits what exists
- Bases: docs/HIVES.md (every kind's base + its own kill method, roster caps, conduits). The beacon is the PAYOFF for clearing them.
- The sector loop (05d HIVE): a sector already has a CENTRAL BEACON / centrifuge holding a power crystal that opens when its hubs die.
  OPEN QUESTION for Colin: is the armed beacon that same machine (take the crystal, then arm it), or a separate pylon?
- Pink / magenta = the good side (project colour factions note; still undecided). The pulse + the dome are pink.
- Not the same as the existing GUN BEACONS (05k: loot spawns). Name clash to resolve in code (e.g. SECBEACON / `SEC`).

## 1. The beacon (dormant -> ready -> armed)
- DORMANT while any base in its area lives: dark, sealed, a ring of segments around it. A CONDUIT runs from it to each base
  (the HIVES coloured-line language). Each base killed lights ONE segment and its conduit goes pink -- progress at a glance.
- READY when every segment is lit: it hums, a soft pink rim pulse, a marker on the HUD / minimap / goggles.
- ARMING is a short skill moment, not a hold-and-wait: 3 quick inputs as 3 rings lock into place, each with a tactile click / latch
  (the same tactile kit as the title + loading emblem: latches, cocks, ratchets). Interrupted (she's knocked down) = rings spin back.
- ARMED: the pulse (2), the beam + dome panel (3), the radio line (5). It stays lit and becomes a SAFE ZONE (4).

## 2. The pulse (the big moment)
- A magenta EMP SHOCKWAVE rolls out across the area (ground ring + a vertical wall of shimmer, fast then slowing, ~1.2 s).
- Every leftover bot in the area SHORTS OUT: sparks, drops, dies through the normal death path (deathFx; flyers fall).
- The area REACTS: neon signs flicker and turn pink, street lights blink back on, a brief hit-stop + a camera shake, a deep
  bass whump under bright crackle (no glow balls; shaped moving light only).
- Reuse: the EMP sandbox's pulse (09e) and the ring FX (03c RFX) where they fit.

## 3. The beam + the dome
- The beacon fires a BEAM straight up; where it meets the sky it STITCHES hexagon panels into a dome over that area
  (panels flash in from the beam outward, then settle to a faint pink hex shimmer).
- One area = one patch of dome. The city slowly fills with dome as you go: visible progress in the sky.
- Under finished dome: bases can't respawn, bots can't spawn or fly in. The area gets calmer, quieter.
- The SKY LIFE creatures (00d, his squid) can BUMP the dome -- sparks crawling across the panels where a tentacle touches. Sells
  the dome as a real thing and makes the sky busy. Cheap: one shader on the panels, a contact point per creature.

## 4. Why securing matters (the loop)
- SAFE ZONE: ammo / grenade crates drop in by a small ship, the jetpack recharges, health tops up. Maybe the title's PRINTER
  machine lives here (swap heroes / guns at a secured beacon).
- FAST TRAVEL: armed beacons are jump points (jack in / out between them).
- COUNTERATTACKS: now and then the machines try to take a beacon back -- a wave rushes it, its dome patch flickers, the radio
  warns, and she races over to defend. Keeps a cleared map from going static. Lose it = the segments go dark again.
- MAP: the minimap fills pink as areas are secured (territory spreading).

## 5. The radio
- A calm voice / callsign over a short radio crackle: "Sector four secured." After chaos, the calm line is the reward.
- Also: "Beacon under attack", "Dome breach, sector two". Short, few, never chatty (show, don't tell).
- Voice: synthesised / a voice pack from the existing qv_* sets, or a recorded line Colin picks.

## 6. Multiplayer: DOMINATION
- 3-5 beacons on a match map. Stand in a beacon's ring to arm it for your team (contested = it stalls); it flips with the same pulse.
- Score ticks for every beacon held; first to the target or most at the time limit wins.
- The DOME is the scoreboard: the sky fills with each team's colour over the beacons they hold.
- BOTS still roam as a third side that attacks whoever holds a beacon -- chaos even with few players (fits the bot-filled quick match).
- Comeback: a team that's behind gets a short window where its EMP can knock out one enemy dome panel.
- Transport: the ROBITS relay already planned for multiplayer; the host is the authority on beacon state.

## Build order (one build each; each in isolation first)
1. **Beacon sandbox** (`?sb=beacon`): one beacon + two stand-in bases with conduits; segments light as bases die; READY state.
2. **Arming**: the 3-lock skill input + the tactile sounds; interruption.
3. **The pulse**: shockwave, bots short out, neon turns pink, hit-stop + shake + sound.
4. **Beam + dome patch**: the beam, hex panels stitching in, the faint shimmer; no-spawn under the dome.
5. **Radio**: the crackle + lines.
6. **Safe zone**: crate drop, recharge.
7. **Into the world**: beacons placed per sector (data rows), minimap fill, the goggles view.
8. **Counterattack** waves.
9. **Sky life bumping the dome.**
10. **Multiplayer DOMINATION** (when the multiplayer mode work starts).

Every switch (pulse strength, dome on / off, arming style, counterattack rate) goes in the perf debug panel.
