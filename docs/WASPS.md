# THE LITTLE WASPS (12zzx_waspkit, 12zzx_wasps)

A swarm of little guys in place of the big wasps, and what the wasp tower fires. Design sheet: `images/reference/bigpush/wasps/little_wasp.webp`.

## What they are
- Theirs are cyan, 44 cm (`LWK.S`). Hers wear her paint, about 27 cm (`LWK.mine`): they have to come out of the tower's tubes.
- Each comes as a finned SEED POD: it sails up, slows, unfolds in half a second (three petals lift and lie along the tail, wings, sting, feelers and legs fold out), shakes itself, joins the others. A pod can be shot.
- One hit = gone, into its own plates. A swipe takes all in the arc before her (2.15 m, up to 2.9 m high), a blast takes what it touches and scatters the rest.

## Theirs
- `spawnWasp` makes `LWK.group` (3) little ones for each old big one: one threat, one reward, one count for the caps (`lwCount`, `lwOf(home)`), so hives, the city, encounters and ROBUGS keep their numbers. Mates come .13 s apart (`lwQueue`). `spawnWasp(x, z, home, 1)` = this one alone (the net mirror).
- A cloud per home (`lwCloud`, `lwWill`): it circles her, bunches and loosens, lingers where she looks and hurries round behind her.
- `lwDirect` picks who dives: never more than 2 at once in the world, only one she can see. Tell: it leaves the cloud, stops, bends its sting, blinks for .7 s. Then a straight dive.
- Three stings = one hit on her.
- Sound: never two within a twelfth of a second (`lwSnd`), no hum.

## Hers
A wasp place of the tower (12zzx_hiveball `hvbBird`: flight, orders, targets, health) leads three. `lwMine` fires them from the tubes, `lwSend` sends one to sting where a bolt was fired before. Health lost = wasps lost; new pods bring them back.

## Drawing
One InstancedMesh a side and distance, one material. The poses are baked once into a small float texture (27 bones, rows: unfold, wing beat, tail bend, break); the vertex shader reads it, so nothing is posed on the CPU. Near 1772 triangles with ink, far 480. The boot's warm-up compiles it (`pickWarm`).
40 of them: 2 draws, about 17 to 22k triangles on LOW, about .1 ms of JS a frame in the test browser (no phone measured).

## Aim
`lwAim` / `lwHold` / `lwHeld` in 09_combat (ground and air assist) and 05m_bike (bike and cars): in a cloud the one nearest her line counts, and the one she is on keeps a lead of a few metres. Measured under 12 of them, 10 s, standing still: from the bike 37 changes of target without the hold, 5 with it; on foot 32 and 18 (on foot the side aim is hers, so a wasp that leaves her line is let go).

## Switch and tests
- DEBUG > WASP SIZE: LITTLE / BIG (off by default, `jax.bigwasps`). LITTLE does not load the big one's model.
- Showroom `?sb=showroom&piece=littlewasp`. Sandbox `?sb=hiveball`: +WASPS = a swarm of 12.
- `node tools/wasps.mjs <out> unfold,swarm,kill,melee,cost,tower,bay,spawn,count,aim,ride` (one boot); `node tools/hive/wasp.mjs shots.json out.png` draws the model alone in seconds.
