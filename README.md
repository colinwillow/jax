# jax
Twin-stick rocket sandbox. Three.js r180, native ES modules, no build step: open `index.html` (serve the folder).

## Controls
| | left thumb | right thumb |
|---|---|---|
| hold | move | aim; pushed past half = fire rockets |
| tap | jump (again in the air = flip double jump) | jump |
| flick | dodge roll that way (one more in the air) | pickaxe swing that way (melee + mines blocks; flick again to chain) |

Keyboard: WASD move, mouse aims, click fires, right-click / F pickaxe, 1 / 2 / E weapon, Space jump, Shift roll, R rebuild. REBUILD button top-right.

## Characters
Character select on start (◀ ▶, PLAY; remembers the last pick). JAX (`models/jax.glb`, his ARP rig, `tools/rig_jax.sh`) and the
GILLIE suit (`tools/rig_gillie.sh`). Every character carries the same 16 clips baked from the retarget-anims library, Mixamo bone
names, WebP textures + Draco (vendor/draco). The syntax gate is `node --input-type=module --check < main.js` (plain `node --check`
missed a duplicate declaration that blanked builds 10-11).

## What's in it
- `models/gillie.glb` -- the Gillie suit, Auto-Rig Pro (Smart + AI landmarks, voxel bind), bones renamed to Mixamo, 14 clips
  baked from the retarget-anims library: idle, 8-way rifle run (strafe blend round the aim), jump, fall, flip, roll, land.
  Rebuild with `tools/rig_gillie.sh`.
- Voxel playground (0.5 m cells): brick house, concrete tower, walls, crates, stone arch, office block, keep, pillars.
  Rockets carve a sphere; anything no longer connected to the ground collapses as debris. Red barrels chain-explode.
  Blasts push you: shoot a wall next to you for a rocket jump.
- ENDLESS WORLD: the sandbox is home; past it, 32 m chunks generate from a seed as you walk (same chunk every time) and unload
  behind you. Themes: town, ruins, forest, industrial, outpost, each with its own ground patch. Pieces: plaster houses with tile
  roofs, towers, broken ruins, sandstone ziggurats, watchtowers, shipping containers, water tanks on legs, trees and groves,
  sandbag curves, fences, obelisks, unbreakable boulders, parkour pillars up to a jetpack, crate piles, barrels.
- Unbreakable concrete: arena rim, stepped tower + summit + bridge, floating hop pads, low cover.
