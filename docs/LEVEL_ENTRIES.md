# LEVEL ENTRIES -- how a hero boots into a level

Colin, Dec 7 2026. **An idea, not a task yet** ("we don't need to make them right now... I want to at some point make waves towards building those").
Several ways to get from the title / chamber into a level. Each one is a short cinematic, and each must be skippable.

## 1. THE GATE (title exit -> portal)
- **Off screen at the title, a big mechanical gate stands where the camera is.** It's Stargate-like: rings, segments, heavy machinery.
- **Exit beat:**
  1. The hero shoots the menu buttons in his way (they shatter; build 1255) and walks forward.
  2. The camera rotates round so we see him from behind. Or he turns and walks the other way.
  3. He walks up to the gate and hits its button, or presses his palm on a HANDPRINT panel.
  4. The gate opens mechanically and a portal forms inside it.
  5. He walks through.
- **In game:**
  1. A portal MATERIALIZES and builds itself mechanically: pieces fly in and lock, the ring spins up.
  2. It opens and he walks out.
  3. It DEMATERIALIZES behind him: the pieces unlock and fly off.
- The in-game gate and the title gate should be the same piece (one model, one open / close animation).

## 2. THE DROP (airship / dropship -> skydive)
- A big plane, helicopter or airship flies over the level. He jumps out and skydives down. The player can steer the fall a little.
- **Landing**, one of these (he hasn't picked; make them switchable when built):
  - a jetpack burst at the bottom for a soft land;
  - a superhero landing (one knee and fist down, a shockwave, dust);
  - a smash into the ground (crater, shake, debris).
- Ties to the earlier MISSION CONTROL idea (Dec 3): mission control is an airship you fly in on, drop out of, bring loot back to, and beam up to.

## Rules when this gets built
- One entry at a time: build it, he plays it, refine.
- Skippable after the first view; never a long wait.
- Every switch goes in the perf debug panel (for example ENTRY: GATE / DROP).
- Everything builds on the real systems: the real jetpack, real landing / impact FX, the menu shot and shatter. No one-off copies.
- No glow balls. Portal light comes from moving shapes: rings, arcs, streaks.
