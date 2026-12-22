# SMASH: the night alley's breakables (`src/12xh_smash.js`)

- **Crates** (3, hp 5): bullet 1, hard thrown thing 2 to 3, punch 3; slide, slam, blast, thrown body = all. Chips, then a plank hangs loose, then planks fly off, then it comes apart into its own planks. They bounce, fall flat, lie about 12 s, shrink away. 45 % chance of loot (volts, or health). A crate on top falls and may break when it lands.
- **Cardboard boxes** (hp 2), **rubbish bags** (hp 3): hop, then burst into scraps; now and then 2 volts.
- **Cans and cups**: 26 in the alley can be kicked, shot, blown about. No draw until touched, 12 loose at most.
- Collision goes with whatever breaks. Nothing comes back until the level loads again.
- **Cost:** no new program. A hurt crate is 1 draw, made once at load.
- Perf MISC: ALLEY BREAKABLES. Debug: `JAX.smash.hurt(i, n)`, `JAX.smash.list()`. Tests: `node tools/alleysmash.mjs <outdir>`, `node tools/alleyprops.mjs [name]` (every baked prop + its solid box).

## Props that still only take chips or do nothing
- Windows (62): no reaction. Street lamps (5), wall lamps (2): they don't go out (their light is baked).
- Flat cardboard sheets, cans and cups on the plaza: nothing.
- Air conditioners, pipes, fire escapes, generator, shutter, doors, vending machine body: metal chips only.
- Already reacting before this: dumpsters, trash can, hatch, screens, the kit pieces (propane, tyres, ...), junk, the puzzle's loose crate / drum / box, the crowd.

## Lamps + windows (src/12xj_shootout.js)
- LAMPS: all eight go out when shot (12x `naShoot`): cone, streaks, rain in the light and halo go with them. It never broke; the aim lane was .42 m wide (3 to 5 degrees), so a thumb shot flew level under them. Now 9 degrees, and the shot bends the last of the way. A dead lamp spits sparks for 5 s.
- WINDOWS (62): shot 1 cracks, shot 2 opens a room (lit or dark) with teeth of glass in the frame. Half the lit rooms go dark a moment later, with their light on the wall. A blast within 3 m breaks them at once.
- The assist only looks up when nothing stands in front of her (crate, bag, slackjaw, puzzle thing).
- Cost: 1 draw for all hurt windows, 96 triangles each at most, no new program. The panes are recoloured in the pack.
- With every lamp out the signs, screens + billboard still light the alley; the puzzle's code reads no lamp.
- Perf MISC: SHOOT OUT LAMPS + WINDOWS; NIGHT ALLEY: RELIGHT LAMPS mends all. Test: `node tools/alleylamps.mjs <outdir>`. The naaWindow pane must stay the FIRST piece of the model (its 4 vertices are recoloured).
