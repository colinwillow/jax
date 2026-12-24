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
| **D-pad** | the quick bar (below) |
| **D-pad DOWN, held** (LEFT with the bar at the left edge) | on foot beside a car, with the bar tucked: put the car away in its crate (`12zzs_carcrate`) |
| **D-pad DOWN, held** (LEFT with the bar at the left edge) | on foot, the bar tucked, NO car beside her, and she owns thrown robots: the command view (`12zzx_swarmcmd`). In it: D-pad = step through the robots, A pick, LB all / none, X attack, Y defend, RB follow, RT send to the pin (or the enemy at it), left stick moves the view, right stick up / down zooms, B leave |
| **L3 + R3 together** | the SUPER, when a cell sits on the hip (again while it runs = its second move). Key: U. Touch: the canister button. `docs/HERO_KITS.md` |
| **SELECT** / **START** | big map / pause |

## On the blades
The same, except **L3 held** = boost (it is the sprint on foot).

## On a board (skateboard, hoverboard)
As on the blades, and the **left stick FLICKED** (out and let go) = a trick, **held in the air** = a grab. **L3 tap** = the trick of the way the stick points. The six directions: `docs/BOARDS.md` "What the sticks do on a board".

**D-pad UP = hover, DOWN = wheels** (skateboard <> hoverboard, blades <> hover blades), as in the cars, while the quick bar is tucked; LEFT / RIGHT raise the bar as ever.

## In a car
`docs/DRIVING_PAD.md` has the table. **A** = jump; when the car lies on its roof, the same press rolls it back onto its wheels (touch: a tap on the right; keys: Space).

## The quick bar (D-pad)
The bottom row: robot, goggles, bike, throwables, blades. With a pad in use it sits small and dim; the first D-pad press only raises it.

| | bottom row (default) | left column |
|---|---|---|
| step | LEFT / RIGHT (held = keeps going) | UP / DOWN |
| use the lit one | UP: robot out / away, goggles, blades; throwables open their menu | RIGHT |
| in the throwables menu | LEFT / RIGHT: what is lit is loaded at once, empty ones are skipped | UP / DOWN |
| back | DOWN: menu > bar > tucked | LEFT |

It tucks itself 3 s after the last press. She can move, look, shoot and jump all the time. The bike shows but is skipped (Y gets on it).
Off while riding, on the hero swap screen, in the cube base and the workshop: those have their own D-pad. A touch brings the normal row back.
Code: `12zzl_quickbar`. Perf GAMEPAD: PAD QUICK BAR ON / OFF (`jax.qbar`; OFF = D-pad UP goggles, held = throwables), PAD QUICK BAR PLACE BOTTOM / LEFT (`jax.qbarside`).
A new button in the bottom row needs a line in `qbList` and one in `qbGo`.

## Idea, not built: a BACKPACK on SELECT
The touch backpack is built (docs/BACKPACK.md) and shows the same list as the D-pad bar, which now has the boom box as its last slot. SELECT is still the map.

Colin's idea: SELECT opens a backpack that holds things like the robot.

**The clash:** SELECT opens the big map today, and players expect the map on that button. Three ways out:
1. **Tap = map, hold = backpack.** Nothing moves, but a hold is hidden and slow.
2. **One screen, two tabs.** SELECT opens it on the last tab used, LB / RB switch MAP and BACKPACK. One button for "look at my things and where I am". This is the one to try first.
3. **SELECT = backpack, map moves to START's menu.** The map is then two presses away, worse than now.

**What goes where**, by how often and how fast it is needed:
- **Quick bar (mid-fight, no pause):** goggles, throwables, blades, and the robot's out / away. These are used while moving, so a full screen is the wrong place.
- **Backpack (stop and choose):** what the robot carries and does (follow, sit, his jobs), all guns with the two in her hands, how many of each throwable, power-ups, keys and found things, the skates' looks.
- **Bike and jet:** calling one in is a choice made between fights: backpack. That empties the bike's slot in the bar, which the D-pad skips anyway.

So the robot stays in both: the bar sends him out or away, the backpack decides what he does. The game should slow or pause in the backpack in single player and keep running online.

## Driving and riding
Owned by the vehicles code (`12z_drive` and friends); the on-foot buttons are off while she rides. The plan: RT gas, LT brake, X e-brake,
RB shoot, LB grenade, Y in / out, R3 boost. In the mech, a Y tap gets out. BIG LUG (docs/MECH.md): RT gun, X claw (again = throw), R3 stomp, L3 tap = shoulder charge / held = run, A jump, held = jets.

## How it works
- `06_audio_input` readInput reads the pad; `06b_padfoot` gpFoot is the on-foot part. Switch: perf GAMEPAD > PAD ON-FOOT BUTTONS (`jax.padfoot`); OLD brings back PAD LAYOUT + FACE BUTTONS. PAD MELEE (`jax.padmel`): UNARMED LUNGE / BLADE (the saber slash with a gun out).
- **Y does what the interact button says** (`src/15z_onebutton.js`, docs/UI_KIT.md "The interact button"): a new thing needs an `ixAdd` there. The next lines are the old ring's way (debug panel INTERACT BUTTON: OLD RING).
- Every interaction in the game is a hold with its own clock. A Y tap finds the one in reach (`gpIxFind`), fills its clock and presses `LOAD.padHold` until it goes off, so touch and keyboard are unchanged.
  **A new thing to interact with needs a row in `gpIxFind`**, or a Y tap will not see it.
- Prompts show the key with `gpIxKey()` / `gpIxHint()`. Never write a letter into a prompt.
- Test: `node tools/padfoot.mjs`. Shooting on the run, and the skates' jetpack / shots out of a flip: docs/FACE_THE_SHOT.md.

## In the menus, the wardrobe and the paint shop (Dec 23)
- Everywhere: D-pad / left stick moves the acid-green highlight, A = press, B = back one level, right stick scrolls.
- Character select: Y = CUSTOMIZE.
- Wardrobe: up / down = the slot, left / right = the piece, A = into its colours, LB / RB = the tabs, LT / RT = ready-made looks, X = armour, Y = random, right stick = turn her, START = DONE.
- Paint shop: the same, but X = undo and LT / RT = the next car or gun.

### More screens (Dec 23)
- **LOCKER:** LB / RB = the page, A on an item = try it on, A again or X = equip, right stick = turn the hero, B = back.
- **TUNES:** LB / RB = the track before / after, A = press, left / right on VOL = louder / quieter, B = back.
- **Score card:** A while it counts = skip. **TERRITORY, CHIP FIGHT:** A = press, B or START = the pause menu.
