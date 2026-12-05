# ATTACH POINTS -- the cosmetic socket standard

The goal (his): *"standard sockets so cosmetics can attach cleanly later"*, the same idea as the gun joints (`WEAPON_JOINTS.md`).
Every hero has the same named sockets. Nothing attaches to them yet; this is only the sockets.

Code: `src/05g_loot.js` -- `ATTACH`, `attachBuild(rec)`, `attachGet(name)`, `attachTick()`; the soles are `soleFeet` / `soleAt` (build 956).
Debug: perf panel **ATTACH SOCKETS: ON / OFF** draws a small axes marker on every socket (red X, green Y, blue Z, a yellow dot at the point).

## 1. Socket names

| Name | Bone it rides | Where (measured) | +Y (out of the surface) |
|------|---------------|------------------|--------------------------|
| `headTop` | Head | the highest head vertex within 6 cm of the head bone's vertical line | up (a hat sits on it) |
| `face` | Head | the front-most head vertex at eye height (45 % from the head bone to the top), within a 4 cm slab | forward (a mask) |
| `neck` | Neck | 35 % from the neck bone toward the head bone (the necklace ring centre) | up |
| `chest` | Spine2 (Spine1) | the front-most torso vertex at the chest bone's height (no head / arm verts), within 12 cm of the centre line | forward |
| `back` | Spine2 (Spine1) | the same, back-most | backward (a cape, a backpack) |
| `shoulderL` / `shoulderR` | Left / RightShoulder | the top surface 72 % from the clavicle to the shoulder joint (the shoulder lamp's seat) | up |
| `elbowL` / `elbowR` | Left / RightForeArm | the elbow joint | backward (an elbow pad faces out the back of the arm at bind) |
| `wristL` / `wristR` | Left / RightHand | the wrist joint | up (bind) |
| `handL` / `handR` | Left / RightHand | the centre of the hand's own vertices | up (bind) |
| `kneeL` / `kneeR` | Left / RightLeg | the front-most leg vertex at the knee's height | forward (a kneepad) |
| `soleL` / `soleR` | Left / RightFoot | the sole: the lowest band (2.5 cm) of the vertices weighted >= 60 % to the foot + toes, their centre | DOWN (the jet feet fire along it) |

## 2. How they are measured (every hero, no per-hero numbers)

- From the hero's **first skinned rig** (the one with the Hips). Some heroes carry a second rig (x-ray / cloth twins); it is ignored.
- In the **BIND pose**: each vertex in bind space (`bindMatrix`) with its dominant skin bone; bone positions from `boneInverses`.
- The body's bind frame: **up** = hips -> head, **right** = left arm -> right arm (made square to up), **forward** = up x right.
- Each socket's point and frame are stored **in its bone's own frame**, so at runtime it rides the bone rigidly through every clip, turn and kick.
- Measured once per hero, on first use (`rec.attach`).

## 3. Socket frame

- **+Y = out of the body surface** (see the table), **+Z = the body's forward** (or up, where +Y is forward / backward), **X = Y x Z**.
- A cosmetic is authored with its "outward" direction on +Y and its front on +Z, its origin at the contact point, in metres. Place it at
  `attachGet(name)` -> `{ p, q }` (world position + quaternion), or parent it to the socket's bone with the stored local `p` / `q`.

## 4. Authored overrides

A hero file can carry its own socket bones. A bone named **`socket_<name>`** (or **`<name>_socket`**), e.g. `socket_headTop`, is used as that socket
as-is: its origin is the point, its axes are the frame (+Y out). Soles also accept `LeftSole` / `Sole_L` / `LeftFootSole` (and Right), with -Y = down.

## 5. New heroes

Nothing to do: a new hero row with no fields gets every socket measured from its skin. Check them with **ATTACH SOCKETS: ON** once it loads.
