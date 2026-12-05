# WEAPON JOINTS -- the weapon attach standard

The goal (his): *"standardize this so every gun and every character just drops in perfectly, no tweaking."*
Every hero holds every gun the same way. A gun is fixed by TWO points on its handle plus its barrel direction. A hand is fixed by TWO points
along the axis of its closed fist. Mounting a gun lays the gun's handle line on the fist's line.

Perf switch: **GUN MOUNT STANDARD / OLD** (perf panel, after FINGER GRIP; `jax.gunmount`; reloads the page). STANDARD is the default. OLD keeps the
per-hero joints and the old per-gun offsets, for an A/B.

## 1. Joint names

| Where | Name | What it is |
|-------|------|------------|
| hero, right hand | `weapon_root_right` | the middle of the closed fist, ON the grip axis. The gun's handle root goes here. |
| hero, right hand | `weapon_tip_2` (`weapon_tip` on rigs that have one tip) | the same axis, 8 cm further along, toward the little-finger side of the palm heel |
| hero, left hand | `weapon_root_left` + `weapon_tip` | the same, mirrored |
| gun file | `grip` | the handle root: the middle of the grippable part of the handle |
| gun file | `grip_tip` | a second point on the handle line, further toward the butt of the grip |

All the joints are parented to the hand bones and weighted to nothing. A gun file that has no `grip` / `grip_tip` uses the code's numbers in
`GUNPTS` (src/09_combat.js). A file's own nodes win (`weapon_root` / `weapon_tip` are accepted as aliases).

## 2. Placement, hand side (`fistFrames`, src/07_player.js)

Measured from the BIND pose of the hand and finger bones. No guesses per hero.

- `x` = wrist -> middle knuckle (`HandMiddle1`), length `L`.
- `n` = the palm normal = `x` cross (pinky knuckle - index knuckle), flipped for the left hand.
- The grip axis `A` = from the index knuckle toward the pinky knuckle moved `0.3 L` back toward the wrist (a power grip runs diagonally across the palm), flattened into the palm plane.
- The barrel direction `F` = `x` made perpendicular to `A`.
- Root = wrist + `0.5 L` along `x` + `0.5 L` along `n` (the middle of a cylinder held in the fist).
- Tip = root + `0.08 m` along `A`.

The numbers live in `GUNMOUNT = { along .5, out .5, heel .3, tip .08 }`.

## 3. Line direction and the roll rule

- Joint frame: **-Y = the grip axis** (root -> tip), **-X = the barrel** (out of the fist, along the knuckles), Z = X cross Y. World scale 1.
- A gun: its handle line (`grip` -> `grip_tip`) goes on -Y. The gun is then ROLLED about that line until its barrel, made perpendicular to the line, points down -X. That one roll rule fixes the gun's top. With a pistol, the top points toward the index finger.
- Clip tracks on the weapon joints are dropped in STANDARD, so no animation moves a mount.
- Melee weapons (saber) keep their mount, re-expressed in the new joint frame (`wjOld2New`), so they sit where they did.

## 4. Units and scale

- Metres, Y up, in the GLB. Gun points are in the gun file's own space. His guns point the barrel down -X, except `rifle_auto`, which points it down +Z.
- The joint has world scale 1. A gun's holder may carry a scale (the shotgun / mg cut-downs): `gunMountM(name, inner, outer)` applies it, so the handle stays on the fist.

## 5. Cinema 4D -> GLB export settings (his guns)

1. In C4D, add two nulls under the gun: `grip` (the middle of the handle, where the fist's middle goes) and `grip_tip` (lower on the handle, toward the butt). Barrel along -X, as the current guns are.
2. Units: metres (Project Settings > Scale 1 m), or centimetres with the export scaled to metres.
3. Export glTF (.glb): Y up, include nulls, apply the texture (one shared map, `textures/weapons_01.webp`).
4. Drop it in `models/guns/<name>.glb` and add a row to `GUNPTS` only if the file has no `grip` nulls.

## 6. FBX exports for Cinema 4D (`tools/c4d_export/`)

The FBX files are written by Blender headless: `blender -b --python tools/c4d_export/c4d_export.py -- <repo> <outdir>`.
Axis: **-Z forward, Y up**. Units: `FBX_SCALE_UNITS` (metres come in as centimetres in C4D, the right size). Textures are embedded (`path_mode COPY`, `embed_textures`).

| File | What it is |
|------|------------|
| `pistol.fbx` | the pistol, textured, with its `grip` -> `grip_tip` joint bones |
| `rifle.fbx` | the rifle, the same |
| `rifle_auto.fbx` | the auto rifle, the same |
| `rpg.fbx` | the rocket launcher, the same |
| `saber.fbx` | the saber, textured, with its own `weapon_root_left` joint (un-Draco'd first: `undraco.mjs`, because Blender 4.0 cannot read Draco) |
| `cybergirl_rig_weapon_standard.fbx` | CYANIDE's rig with `weapon_root_right/left` + tips on the standard, the pistol parented to `weapon_root_right` |
| `weapons_01.png` | the shared gun texture |
| `c4d_export.py` | the exporter (the same `GUNPTS` numbers as the game) |
| `verify.py` | re-imports every FBX and prints its meshes, joint positions and textures |
| `undraco.mjs` | strips Draco from a GLB (`@gltf-transform` + `draco3dgltf`) |

Verified: every FBX re-imports with its joints, and the rig's pistol sits in the right hand (`images/feedback/c4d_rig_pistol.jpg`).

## 7. How it is checked

`JAX.gunMountStat()` gives, for each held gun (pistol, dual_L, long, rpg, the title gun): `off` = how far (cm) the gun's handle root sits OFF the fist's
grip axis, `along` = how far along it (cm), `tilt` = the angle between the handle line and the grip axis, `roll` = the barrel's miss from -X.
`off`, `tilt` and `roll` are 0 in STANDARD. The measurement table is in section 8.

## 8. Measurements, per hero and gun (before = OLD, after = STANDARD)

Measured headless with `JAX.gunMountStat()` for every hero, on the title (the quick-draw gun) and in game with each gun out. off = cm off the grip axis, tilt and roll in degrees. The RPG's small STANDARD residual comes from its two-hand IK (`HANDK`) settling the hand after the mount.

| hero | gun | OLD off cm / tilt / roll | STANDARD off cm / tilt / roll |
|---|---|---|---|
| cyanb | title | 1.44 / 21 / 0 | 0 / 0 / 0 |
| cyanb | pistol | 1.59 / 21 / 0 | 0 / 0 / 0 |
| cyanb | dual | 1.5 / 21 / 0 | 0 / 0 / 0 |
| cyanb | rifle | 5.09 / 7.6 / 1.2 | 0 / 0 / 0 |
| cyanb | rifle_auto | 21.21 / 6.7 / 1 | 0 / 0 / 0 |
| cyanb | rpg | 4.32 / 13.8 / 0.6 | 0.38 / 0.6 / 1.1 |
| cyanrobe | title | 0.52 / 16.2 / 0 | 0 / 0 / 0 |
| cyanrobe | pistol | 0.5 / 16.2 / 0 | 0 / 0 / 0 |
| cyanrobe | dual | 0.53 / 16.2 / 0 | 0 / 0 / 0 |
| cyanrobe | rifle | 6.92 / 23.9 / 13.4 | 0 / 0 / 0 |
| cyanrobe | rifle_auto | 23.09 / 22.1 / 4.3 | 0 / 0 / 0 |
| cyanrobe | rpg | 4.84 / 26.8 / 9.5 | 0.2 / 0.4 / 0.2 |
| cyber | title | 0.8 / 12.8 / 0 | 0 / 0 / 0 |
| cyber | pistol | 0.7 / 12.8 / 0 | 0 / 0 / 0 |
| cyber | dual | 0.8 / 12.8 / 0 | 0 / 0 / 0 |
| cyber | rifle | 3.44 / 4.8 / 1.4 | 0 / 0 / 0 |
| cyber | rifle_auto | 26.13 / 9.5 / 1.1 | 0 / 0 / 0 |
| cyber | rpg | 5.01 / 11 / 1.7 | 0.17 / 0.3 / 0.5 |
| cyberx | title | 1.06 / 18 / 0 | 0 / 0 / 0 |
| cyberx | pistol | 1.19 / 18 / 0 | 0 / 0 / 0 |
| cyberx | dual | 1.1 / 18 / 0 | 0 / 0 / 0 |
| cyberx | rifle | 5.72 / 6.6 / 2.6 | 0 / 0 / 0 |
| cyberx | rifle_auto | 21 / 8 / 3.4 | 0 / 0 / 0 |
| cyberx | rpg | 5.06 / 12.6 / 3.4 | 0.13 / 0.4 / 0.5 |
| cyber4 | title | 0.28 / 6.1 / 0 | 0 / 0 / 0 |
| cyber4 | pistol | 0.25 / 6.1 / 0 | 0 / 0 / 0 |
| cyber4 | dual | 0.3 / 6.1 / 0 | 0 / 0 / 0 |
| cyber4 | rifle | 5.67 / 8 / 0.7 | 0 / 0 / 0 |
| cyber4 | rifle_auto | 20.43 / 10.4 / 0 | 0 / 0 / 0 |
| cyber4 | rpg | 4.62 / 9.9 / 0.5 | 0.15 / 0.4 / 0.5 |
| robot | title | 0.82 / 14.3 / 0 | 0 / 0 / 0 |
| robot | pistol | 0.87 / 14.3 / 0 | 0 / 0 / 0 |
| robot | dual | 0.78 / 14.3 / 0 | 0 / 0 / 0 |
| robot | rifle | 5.81 / 16.5 / 1.2 | 0 / 0 / 0 |
| robot | rifle_auto | 22.53 / 12.7 / 6.5 | 0 / 0 / 0 |
| robot | rpg | 4.18 / 21.1 / 3.2 | 0.31 / 0.3 / 0.8 |
| roach | title | 3 / 32.3 / 0 | 0 / 0 / 0 |
| roach | pistol | 3.1 / 32.3 / 0 | 0 / 0 / 0 |
| roach | dual | 3.16 / 32.3 / 0 | 0 / 0 / 0 |
| roach | rifle | 9.22 / 10.3 / 2.9 | 0 / 0 / 0 |
| roach | rifle_auto | 18.61 / 19.3 / 8.2 | 0 / 0 / 0 |
| roach | rpg | 9.28 / 10.9 / 5.7 | 0.37 / 1 / 1.4 |
| peaches | title | 1.95 / 35.3 / 0 | 0 / 0 / 0 |
| peaches | pistol | 2.02 / 35.3 / 0 | 0 / 0 / 0 |
| peaches | dual | 1.95 / 35.3 / 0 | 0 / 0 / 0 |
| peaches | rifle | 4.85 / 9.2 / 1.3 | 0 / 0 / 0 |
| peaches | rifle_auto | 20.25 / 17.1 / 6 | 0 / 0 / 0 |
| peaches | rpg | 5.02 / 11.1 / 3.9 | 0.15 / 0.4 / 0.7 |
| hero_new | title | 1.87 / 5.8 / 0 | 0 / 0 / 0 |
| hero_new | pistol | 1.74 / 5.8 / 0 | 0 / 0 / 0 |
| hero_new | dual | 1.84 / 5.8 / 0 | 0 / 0 / 0 |
| hero_new | rifle | 6.42 / 15 / 13.4 | 0 / 0 / 0 |
| hero_new | rifle_auto | 19.55 / 16.2 / 19.7 | 0 / 0 / 0 |
| hero_new | rpg | 3.95 / 18.1 / 15.9 | 0.06 / 0.5 / 0.4 |
| pink | title | 1.32 / 14.9 / 0 | 0 / 0 / 0 |
| pink | pistol | 1.28 / 14.9 / 0 | 0 / 0 / 0 |
| pink | dual | 1.37 / 14.9 / 0 | 0 / 0 / 0 |
| pink | rifle | 5.63 / 16.9 / 4.2 | 0 / 0 / 0 |
| pink | rifle_auto | 22.24 / 11.5 / 9 | 0 / 0 / 0 |
| pink | rpg | 5.89 / 21.9 / 6.9 | 0.35 / 0.6 / 1.3 |
| moussa | title | (new hero: STANDARD only) | 0 / 0 / 0 |
| moussa | pistol | | 0 / 0 / 0 |
| moussa | rifle | | 0 / 0 / 0 |
| pink2 | title | (new hero: STANDARD only) | 0 / 0 / 0 |
| pink2 | pistol | | 0 / 0 / 0 |
| pink2 | rifle | | 0 / 0 / 0 |
| relic | title | (new hero: STANDARD only) | 0 / 0 / 0 |
| relic | pistol | (new hero) | 0 / 0 / 0 |
| relic | rifle | (new hero) | 0 / 0 / 0 |
| r0h4 | title | (new hero: STANDARD only) | 0 / 0 / 0 |
| r0h4 | pistol | | 0 / 0 / 0 |
| r0h4 | rifle | | 0 / 0 / 0 |

Hand close-ups (STANDARD for every hero, OLD for cyber, hero_new and pink): `images/feedback/grip_<hero>_<std|old>.jpg`, rows title / pistol / dual_L / rifle / RPG, three views each. (The title row came out as background only: the crop camera does not find the hand on the title screen. The in-game rows are good.)

