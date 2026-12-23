# WRECKS: robots that go on for a moment

Colin, Dec 23 2026: "instead of it just blowing up immediately, you could have a leg blow off and it falls onto the ground kind of defective ... then you just have to shoot it one more time. It's basically just a fancy way of killing it."

Robots only. They leak cyan coolant, sparks and smoke. No blood. Code: `src/12zzw_wrecks.js` (the system) and `src/12zzw_wreckyard.js` (the sandbox lot, the switches, the test hooks). Sandbox: `?sb=wreck` (menu: ENEMIES, WRECK YARD).

## What you see
| Hit | What happens |
|---|---|
| Leg | The shin or the whole leg flies off. It hops on the other one, topples, then drags itself along, spins round on its back, or keeps trying to stand up. It fires anywhere but at you. |
| Head | The head flies and rolls (kick it). The body staggers blind, fires at nothing, falls on its back. |
| Arm | The gun is gone. It runs at you head down and falls flat. No damage. |
| Body | Blows up as always about half the time, else a limb on the side you hit goes. |

- **One more hit of anything finishes it**: a shot, melee, a slide, a blast, a car, stepping on it, running over it. It squashes, crunches and pops into its own pieces. Left alone, it dies by itself after 4 s.
- For the first .4 s more hits only shake it, else a machine gun would never show it.
- Explosions, the super cannon and cars still blow a live robot to bits at once.

## Rules it keeps
- **The kill is the kill.** On the last hit everything the game does for a dead enemy runs as always (score, drops, doors, spawns, encounters) and it leaves `golems`. Only its body goes on. No other system knows wrecks exist, so they cannot hold a door shut or block a wave.
- A limb hit earlier is remembered, so shots at one leg take that leg.
- At most 6 at once; the oldest pops.

## How it works
- **Cut once at load** (`wkMech`, `wkBake`, about .1 s on the test machine): the model is split by planes at the joints into 10 parts. Loose scraps on the wrong side go back to their own limb (`wkIsles`). Each cut is closed with dark metal, bent teeth, a snapped strut and wires, shown only once that joint has gone.
- **One mesh for all of them**: a skinned mesh with 8 places in it, where a piece is a bone. One draw and its shadow, however many lie about. Coolant drops and puddles are one instanced mesh. Nothing is made or freed while playing. The shaders are warmed at load.
- **Movement**: ten joints on springs, and the lowest point of what is left is put on the floor, so any mix of missing parts stands or lies right. Loose pieces fly with the breakaway cars' body step (`brkBodyStep`).
- **Where the shot landed** (`wkWhere`): the limb the shot passes most through the middle of; the body only when it meets no limb.

## Switches (debug perf panel, ENEMIES)
WRECKS on / off, chance (.5), seconds (4), cap (6). Kept in `jax.wrecks`, `jax.wrk.chance`, `jax.wrk.sec`, `jax.wrk.cap`. By default on only in `?sb=wreck`.

## Checking it
`node tools/wreck.mjs <outprefix> <modes> [DAY|EVENING|NIGHT|DREAM]`, modes in one list: `strip:knL:crawl` (one robot from the shot to the finish), `kinds`, `hits` (real bullets at each part), `ends` (every way to finish one), `mix` (share of real kills that leave a cripple), `cap`, `cost`. In the console: `JAX.wreck`.

## Another enemy
Cut its model into named parts, list its joints (`k`, parent, child, `piv`, `n` = the way out of the child), hand both to `wkBake`, and add its falls to `wkAct`.
