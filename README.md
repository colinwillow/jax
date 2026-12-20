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
Character select on start (◀ ▶, PLAY; remembers the last pick). JAX (`models/characters/jax.glb`, his ARP rig, `tools/rig_jax.sh`) and the
GILLIE suit (`tools/rig_gillie.sh`). Every character carries the same 16 clips baked from the retarget-anims library, Mixamo bone
names, WebP textures + Draco (vendor/draco).

## Code layout (build 177: split for parallel workers)
The game is ONE ES module cut into ordered parts in `src/` (order in `src/PARTS.txt`); `index.html` fetches them, joins them in order and
runs the result from a blob URL -- no build step. **Order matters**: a `const`/`let` used at load time must be declared in an earlier part.

| part | owns |
|---|---|
| `00_core` | imports, BUILD, renderer, time of day, far mountains, sun shafts, helpers, ground |
| `01_world` | painted textures, STREETS + street kit, voxel cells, glow crates, PJ block styles, glow accents, self-rebuild, chunks |
| `02_mega` | MEGA superstructure grammar, city blocks, chunk themes + PIECES |
| `03_fx` | debris, particles, explosions, ground fx |
| `04_enemies` | golems, the robot boss, KASA, wasps, MECH-02 |
| `05_props` | sky pads, night lights, saucers, rockets, fire flipbook, grenades, power orbs |
| `05m_bike` | THE BIKE: a blocky cyber motorcycle, ride / drift / jump / ram, its design sandbox `?sb=bike` (bank proof: `node tools/bike_bank_test.mjs`) |
| `05n_rubik` | THE RUBIK CUBE sandbox `?sb=rubik`: reached by its LAUNCHER (a big deck 16 m out, its beam aimed at the cube: step on = an arc onto the top face), a 3 x 3 map icon, a camera beat framing it at the start; a floating 3x3 gravity cube (26 cubies + 54 painted stickers, each cubie a quaternion so layers can turn); shoot stickers to recolour, a one-colour face locks + opens a port, a grenade in blows it, all six = the finale; every few s an outer LAYER TURNS (warning lights + rumble first) and carries her, her gravity and grenades with it (00b gravRC / GF.turn, GF.mover) (`JAX.rubik('info' | 'turn', ax, side)`) |
| `06_audio_input` | audio, touch pads / keyboard / gamepad |
| `07_player` | player state, character loading, cast, mirrored melee clips, select stage |
| `08_select` | character select screen |
| `09_combat` | ribbons, pickaxe / saber / light sword, air flips, melee, jetpack, RPG, pistol |
| `08k_dnav` | the DEBUG PANEL's two-level menu: categories > sub-categories > rows, breadcrumb, pinned / recent, the label rules that file the old rows |
| `10_update` | the frame loop, shader pre-warm, GI, the look, debug hooks |
| `12n_fracture` | THE FRACTURE SANDBOX `?sb=fracture`: three houses pre-fractured offline (big + small chunks, support graph), one shader for every piece (poses in a float texture: 1 draw a house intact, 2 broken), Rapier for big chunks / islands + a light solver for small pieces, caps, HUD + perf MISC switches |

- Gate: `bash tools/check.sh` (joins the parts and parses them as one module). Bump: `bash tools/bump.sh`.
- City perf run (headless): `node tools/cityperf.mjs [label] [--secs=90] [--ls='{"jax.x":"0"}'] [--eval=probe.js] [--rapier=<rapier dist dir>]` -- the same skate + fight through the city every run: fps, draws, cpu, lookRender, programs compiled IN PLAY (who + key diff), tex MB, the draw census. Memory bisect across builds: `node tools/bisectmem.mjs <worktree> [label]`. Part `12h_pool` = PROGRAM KEEP, PLAY REHEARSAL 2, BLAST FX BUDGET, BLAST LIGHT, DEBRIS CAP (perf PERFORMANCE).
- Fracture houses (offline): `bash tools/fracture/build.sh` -- `tools/fracture/houses.py` (the pipeline's headless Blender python: models the three houses as convex parts, two-level Voronoi fracture, the support graph) + Draco -> `models/fracture/house_*.{glb,json}`. Frames + numbers: `node tools/frxshot.mjs [--rapier=<dir>] [--ls='{"jax.frxphys":"OWN"}'] [--out=dir]`.
- First-contact hitch probe (headless): `node tools/firstcontact.mjs [label]` -- enters play with 3 bots, scripts fire / contact / blast / kill / KO over 50 s, prints the worst frame per beat and every shader program compiled in play (with the object and its cache-key diff vs the warmed variant). In game: perf DEBUG > WARM-UP ON / OFF + the FIRST 30 s readout.
- New sandbox: add its row to `SANDBOXES` AND a `SBF` row (its DEV-menu folder from `SBFOLDERS` + a short plain line), both in `src/10_update.js`; `tools/check.sh` fails without it.
- Debug panel rows: file each new row with a category path, `perfRow('WORLD 1/CUBE', el)` (the categories / subs are `DNAV.tree` in `src/08k_dnav.js`; a new sub is made on first use); a row with no path is filed by the label rules there, else lands in OTHER.
- Parallel workers: one lane per part where possible; a change that must touch another lane's part is kept small and named in the commit.

## What's in it
- `models/characters/gillie.glb` -- the Gillie suit, Auto-Rig Pro (Smart + AI landmarks, voxel bind), bones renamed to Mixamo, 14 clips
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
