# WRECKS: robots that go on for a moment

Colin, Dec 23 2026: "instead of it just blowing up immediately, you could have a leg blow off and it falls onto the ground kind of defective ... then you just have to shoot it one more time. It's basically just a fancy way of killing it."

Robots only. They leak cyan coolant, sparks and smoke. No blood. Code: `src/12zzw_wrecks.js` (the system, the mech), `src/12zzw_wreckspider.js` (the spider, the horde's crawlers) and `src/12zzw_wreckyard.js` (the sandbox lot, the switches, the test hooks). Sandbox: `?sb=wreck` (menu: ENEMIES, WRECK YARD).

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

## The spider
- **Alive, it loses the leg you hit** (three hits kill it, as before). It gets slower and sinks toward the gap each time the missing leg should be carrying it, so every combination limps its own way.
- **The last hit**: half the time it blows up as always, else a cripple with two to four legs gone that scuttles in circles, hauls itself at you with one leg jammed, tries to stand and collapses, or lies on its back pedalling and nearly rolls over. Shot off a wall, it drops.
- Lost legs lie in the same wreck mesh, so a living spider that sheds a leg costs a place there, not a draw.

## The horde's crawlers
They still die in one hit. About 40 % flip on their backs or spin in a tight circle, a leg short, for 1.7 s (12 at most); anything pops them. They are drawn as extra copies in the horde's own mesh: no extra draw. The flyers just burst.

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
WRECKS on / off, chance (.5), seconds (4), cap (6). Kept in `jax.wrecks`, `jax.wrk.chance`, `jax.wrk.sec`, `jax.wrk.cap`. Default ON everywhere (build 2).

## Checking it
`node tools/wreck.mjs <outprefix> <modes> [DAY|EVENING|NIGHT|DREAM]`, modes in one list: `strip:knL:crawl` (one robot from the shot to the finish), `kinds`, `hits` (real bullets at each part), `ends` (every way to finish one), `mix` (share of real kills that leave a cripple), `cap`, `cost`, `spider:h1:drag` (h = whole leg, k = from the knee; drag, circle, stilt, flip), `shoot` (real bullets at spiders), `horde`, `city` (the normal game), `cityprogs` (shader programs before and after the first kills: 2 and 2; the `cost` / `city` counter renders to the canvas and so makes 2 more by itself). In the console: `JAX.wreck`.

## Cost (headless, LOW, Dec 23)
- Normal city, 6 cripples and 10 pieces: +4 draws, +33k triangles, .9 ms of game code per tick on the slow test machine.
- Worst case, all 12 of a mob downed at once with 62 pieces: +2 draws, +65k triangles. The same mob alive: +227 draws, +81k. The same mob blown up the old way: about +148 draws, +18k.
- 5.3k (mech) and 5.6k (spider) triangles per wreck; a living spider is 4.5k.

## Another enemy
Cut its model into named parts, list its joints (`k`, parent, child, `piv`, `n` = the way out of the child), hand both to `wkBake`, and add its falls to `wkAct`.
