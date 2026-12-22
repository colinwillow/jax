# JUNK: things to pick up for no reason (`src/12xg_junk.js`)

Eight props: banana, pizza slice, pizza box, lit phone, soda cup, boot, rubber duck, traffic cone. They do nothing in the game and nothing explains them.

- **Where:** ten lie about (`JNKAL`), baked in the alley packs, so they cost no draw until touched. One (two for a dumpster) pops out of each dumpster, hatch and can the first time it opens; no doubles until all eight have been out.
- **Pick up:** hold (thumb / G / pad X), cue GRAB. Her guns go away while she holds it.
- **Throw:** fire, a flick or melee = her throw clip. The grenade button throws it on the aimed arc and spends no grenade. Hold again = put down.
- **After:** it is a clutter kit body (`12xd`): it bounces, settles, stays, and can be shot or blown about. 1 draw each once loose.
- **Heads:** a thrown phone, banana, slice, box or cup calls `gwkGlance(p, 1.6, 3)` when it first lands, if that function exists. It is not a puzzle solution.
- **Anywhere:** `junkGive('duck')` puts one in her hand. Add a prop in `JNKD`: `dim`, `snd`, `grip` [x, y, z, rx, ry, rz], `two` (half the gap for two hands), `fn(K)`.
- Perf MISC: ALLEY JUNK ON / OFF (after a reload). Debug: `JAX.junk`.
