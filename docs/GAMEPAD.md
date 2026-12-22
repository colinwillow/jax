# THE GAMEPAD (Xbox-style names)

One table for every button. The same list is in the game: pause menu > CONTROLS, and the perf panel's GAMEPAD MAP row.

## On foot
| button | does |
|---|---|
| left stick | move |
| right stick | look |
| **A** | jump; held in the air = the jetpack |
| **B** | tap = next weapon, held = put the gun away / draw |
| **X** | melee: always her unarmed moves, whatever she holds: the forward launch, then the combo. In the air = the air attack, left stick down + X = the slam. Carrying something = throw it. A missile close by = the EMP (its sandbox only) |
| **Y** | interact, one tap: guns and items, doors, crates, lift / put down, talk, arm a beacon, get into a vehicle. Nothing in reach = nothing |
| **LB** | grenade: tap = quick throw, hold = aim, let go = throw |
| **RB** | reload; again during the reload = the timed tap (while driving RB shoots) |
| **LT** / **RT** | aim / shoot |
| **L3** | tap = dodge, held = sprint |
| **R3** | tap = slide, held = the rocket jump's charge; in the air = aim forward / down / up; down the scope = zoom |
| **D-pad** | up = goggles, up held = throwables |
| **SELECT** / **START** | big map / pause |

## On the blades
The same, except **L3 held** = boost (it is the sprint on foot).

## Driving and riding
Owned by the vehicles code (`12z_drive` and friends); the on-foot buttons are off while she rides. The plan: RT gas, LT brake, X e-brake,
RB shoot, LB grenade, Y in / out, R3 boost. In the mech, a Y tap gets out.

## How it works
- `06_audio_input` readInput reads the pad; `06b_padfoot` gpFoot is the on-foot part. Switch: perf GAMEPAD > PAD ON-FOOT BUTTONS (`jax.padfoot`); OLD brings back PAD LAYOUT + FACE BUTTONS. PAD MELEE (`jax.padmel`): UNARMED LUNGE / BLADE (the saber slash with a gun out).
- Every interaction in the game is a hold with its own clock. A Y tap finds the one in reach (`gpIxFind`), fills its clock and presses `LOAD.padHold` until it goes off, so touch and keyboard are unchanged.
  **A new thing to interact with needs a row in `gpIxFind`**, or a Y tap will not see it.
- Prompts show the key with `gpIxKey()` / `gpIxHint()`. Never write a letter into a prompt.
- Test: `node tools/padfoot.mjs`.
