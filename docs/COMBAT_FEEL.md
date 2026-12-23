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
