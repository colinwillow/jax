# THE SKY HIVE (`?sb=skyhive`)

A round machine 26 m across, hanging in the sky, with its own gravity. She is shot up to it, takes its three machines apart, and it folds up under her feet and throws her home. A lap is 82 m: 12 s running. Meant to take 2-4 minutes.
Picture: `images/feedback/bigpush/skyhive/01_plan_grey.jpg` (top view + grey 3-D views from her eye). Files: `src/15a_skyhive.js` (the shape), `src/15b_skyhplay.js` (the play). Shape alone, in 3 s: `node tools/skyhive/view.mjs <outdir>`.

## The way through
| | What she sees | What she does | What the hive does |
|---|---|---|---|
| **Launch** | A small platform; the hive hangs ahead and above, three engines burning under its belly. One thick barrel points at it. | Walks into the barrel. | She flies over the top of it and sees all three machines before she lands. |
| **Landing** | A plate with three thick hoses, light running along each to a machine that shows over the edge. | Follows a hose. Any order. | |
| **1 SLAM: the vent** | A mouth with three thick lids standing open, breathing. Three spring pistons, each with a pipe to its own lid. | Slams the three pistons shut. | Each slam shuts one lid. All three: the breath stops. |
| **2 SHOOT: the eye** | A tall eye that turns, looking for her. Its lids are shut from behind and open only when it looks at her. | Shoots it while it is open, three times. | It flinches, then drops into its hatch, which shuts. |
| **3 RIDE + KICK: the arm** | A big arm swings over its mast from the ground on one side to the other, with a platform at its end. At the top it goes by a lit plug. | Steps on, rides over the top, kicks the plug out (two kicks). | The plug flies off on its cable, the arm hangs dead. |
| **The end** | Everything is dark and quiet. | Nothing: she holds on. | It folds inwards in heavy clunks beneath her, then throws her home. |

**Each beat done:** that third's plates sink and tilt, its lights and its hose go dark, its engine stops. What is still lit is what is left to do.

## No words: how it is understood in 5 seconds, and what a wrong try looks like
- **Vent.** Just jumping on a piston pushes it a quarter down and its lid moves with it, then both spring back: the link and the answer ("harder") in one step. *Wrong:* shots clang off; a jump springs back; too slow (10 s) and the first piston creeps up again, its lid opening with it. After a failed round it waits longer. Jumping into the open mouth: the breath tosses her out.
- **Eye.** It is the only thing that looks at her. Shut lids clang and spark; the open eye flinches and flashes. *Wrong:* it charges for a second in plain sight, then spits one slow bolt along the ground: jump it or step aside.
- **Arm.** It never stops, waits on the ground at each side, and the lit plug is what it passes. *Wrong:* a missed kick is only a ride down the other side; it goes back at once. Jetting up to the plug and kicking it is allowed.

## Rules for it
- Small. One verb each, one she already has. No fourth beat, no timer, no health bar, no text.
- Gravity: one ball in the game's own gravity table; solids are upright posts handed over in her frame, so nothing special happens at any pole. Her floor = `skhH(direction)`.
- Phone upright LOW: at most 160 draws, 220k triangles. The whole hive is 2 draws, about 30k.
- Cyan is theirs, pink is ours. No flat rings, glow balls, discs, crowns or camera shake.

## State
- [x] Step 1: this plan, the grey model
- [ ] Step 2: launch, landing, gravity, the vent
- [ ] Step 3: the eye, the arm, the end
- [ ] Step 4: the look, light trouble (little wasps from the pods), four times of day
