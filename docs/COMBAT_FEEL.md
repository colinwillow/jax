# COMBAT FEEL: fighting somebody in armour

`?sb=dummy` (three targets; the right one fights back) and `?sb=breakaway`. Colin: "I don't know if it was pieces to come off, or more like kickback, or just hit reaction. It needs to be a few more combative."

## The three weakest moments, before (filmed frame by frame, tools/combat_film.mjs)
1. **Bullets**: she stood in her idle clip; a rifle round moved her about 1 cm, and nothing about her showed where it had hit.
2. **The lunge's contact**: she was already flying ~.7 m before the foot reached her (the lunge counts a point ahead of the body), and the hit pause held only the player, so she flew on through it, stiff as a plank.
3. **The slam and the chain up close**: the slam gave one plate and 5 cm; the first link of the chain threw her 5 m, so there was no chain.

## How it works
- `src/12zzx_hitfeel.js`: **one layer on top of any clip**. `hflRig(bones)`, `hflHit(R, place, direction, force)`, `hflPose(R, dt, velocity, feet)`. Each joint is a spring turned by the lever from the joint to the place hit. Feet stay planted (two-bone legs) and step after a push; `hflUndo` must run before the clips do.
- What adds up past her balance (`R.poise` > 3.4) is a **stagger**; a leg gives way to one **knee**; a hard blow on one side **turns** her; the lunge from a distance, the finisher, the slam, blasts and .85 s of super cannon **throw** her.
- **Hit pause**: `hflDt` slows the targets too; her place is held, her body still bends (45 % speed).
- **Plates**: a hit counts for the plate it lands on (`HFL.plate` 1.8 points: a pistol round 1, a rifle round .6; pellets landing together count for more). Dented and crooked, on one lock from half way, then off. Melee takes 2 to 6 chunks at once. The last plate of an arm, a leg, the neck or the body is a bigger bang. Chest + hip plates shift, they never come off.
- **The one who hits**: `hflKick` (per gun, `HFLP.k`) and `hflPunchBack` on the player's own chest, head and hips. Only in these two sandboxes. No camera shake.
- `src/12zzx_hitfeel2.js`: **she fights back** (`FBK`): stance, circling, guard, step aside, blows with a tell, a leap from 2-5 m, a counter out of the guard, a temper at 1/3 and 2/3 of the armour gone. A blow counts when a hand or foot is really at you. The guard: bullets wear it down, the lunge and the finisher break it; a roll or flip through her blow leaves her open.
- `src/12zzx_hitfeel3.js`: your own suit (`PSB`), and the same layer on the bots (`HFBT`).

## Switches (perf panel, ENEMIES)
| switch | default | key |
|---|---|---|
| HIT FEEL NEW / OLD | NEW | `jax.hitfeel` |
| HIT FEEL: HOW HARD, POINTS PER PLATE | 1, 1.8 | `jax.hitfeelv` |
| SHE FIGHTS BACK: OFF / EASY / NORMAL / HARD | NORMAL | `jax.fightback` |
| MY SUIT BREAKS (only `?sb=dummy`, suit on) | OFF | `jax.mysuit` |
| HIT FEEL ON BOTS (the normal game) | OFF | `jax.hitfeelbots` |

## Tests
`node tools/combat_film.mjs <outdir> <scene>` (pistol, rifle, shotgun, mg, sniper, chain, lunge, slam, grenade, rocket, mega) films a scene with a hand-stepped clock and prints a table; `serve` keeps one boot for many films (see its header). `tools/dummy.mjs` and `tools/armour_hits.mjs` are the older checks.

## Numbers after (stepped clock, standing target)
| | first plate | what she does |
|---|---|---|
| pistol 4 m | 2nd hit | jolt, a step back; a knee or stagger as it adds up |
| rifle 5 m | 3rd hit, .3 s | a leg gives way; 28 of 51 plates after 30 rounds |
| sniper 6 m | at once (5 pieces) | thrown back .9 m, down on a knee |
| MG 5 m | 4th hit | pushed back 1 m in 1.5 s |
| shotgun 3 m | at once | half a metre back, down on a knee |
| chain 1.4 m | 6 pieces a link | stays in reach for two links, the third throws her |
| lunge 4 m | 17 pieces | held .12 s on the foot, then thrown 5-6 m |
| slam 1.4 m | 10 pieces | thrown (before: 1 plate, 5 cm) |
| grenade | 11 pieces | thrown |
| super cannon | 3 pieces per .1 s | pushed back, thrown after .85 s (before: nothing) |

Bots (tools/hitbots.mjs): the layer adds 11 cm at the head for a bullet, 25 cm for a blow; .07 ms a frame each. Yard: 84 draws / 150k triangles at most.

## Open
- Filmed frame by frame, never felt on a phone or with a pad. The three levels are first guesses. The sound mix was never heard by ear.
- She guards and dodges only in `?sb=dummy`. A robot with its own skeleton keeps the old flinch. Online rivals too.
- The super cannon hides her while she is inside the beam. The lunge's flight is still the one old `float_back` clip.
- The film tool's rocket scene does not fire: rockets are checked with `tools/dummy.mjs hits`.
- After a merge conflict in index.html, check that the three `12zzx_hitfeel*` parts are still in PARTS.
