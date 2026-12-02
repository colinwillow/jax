# POWER JACKED — roadmap (from his notes, build 80)

One build at a time, in this order unless he reorders it. Each item is something he can play and react to.

## THE SHAPE OF THE GAME (his, Dec 1 2026)
- **GENRE: a 3D METROIDVANIA** (Metroid, not Zelda -- his correction): fast cyberpunk shoot-'em-up action in a big open cyber
  dystopia; ability / weapon-gated progress, backtracking, hidden breakables; the story: escape the apocalypse and save the world
  from a giant AI robot. Puzzles are light, fast and shot-first (PUZZLES.md section 0); the deeper Zelda-style puzzles are KORAJIN's.
- **Mario Galaxy structure:** a region is a web of small self-contained worlds (cubes, "Rubik's cube" planets, spheres...), each
  with its OWN gravity (some stronger, some weaker). Between them: no or low gravity -- you jump / rocket-boost / fly from one to
  the next. Each little world is its own multi-step mini-game; beat them all to beat the region. **Develop ONE CUBE AT A TIME.**
- **Per world / per face:** the HIVE loop (four enemy-spawning hubs wired to a central reactor; kill the hubs, the reactor opens,
  destroy it / take the crystal = that side is beaten).
- **RETRO ARCADE ENEMIES IN 3D:** classic arcade games re-imagined on the cube's 3D grid, each with its own clever dynamic.
  First: a CENTIPEDE -- a big sectioned worm crawling grid-like over the cube, climbing up and over structures; shoot a section
  and it splits, the halves heading opposite ways; jump over it, shoot down on it, shoot it from the side. Next idea: a
  Galaga-style swarm that holds formation and swoops out. Overlap them, each with a different interesting dynamic.
- **Enemies roam the whole world, not one face:** the centipede walks all six sides and GROWS by eating (pickups, other enemies) --
  snake + centipede -- so killing it fast is a strategy; others stay local. How they weave together and interact is the fun.
- **The ROBITS edge launch:** low gravity on the little worlds; run off a cube's edge and the outward speed becomes height -- a big,
  floaty arc onto the next face. Very smooth, slow camera transitions.
- **World shapes to come:** spheres (one continuous surface, no sides: everything comes at you at once; buttons at the poles),
  bigger / smaller worlds, complex shapes, tori / windy shapes, INVERTED worlds (a hole into a hollow cube: fight inside, a button
  inside turns something on outside, a button on the ceiling flips the gravity).

## 1. Every brick in the house style (and a shader budget)
- The old flat-coloured bricks (`base` family) get the kit treatment: painted textures (stone, tile, brick, wood, metal), a few
  families only, so it all reads as one world. Detail in the TEXTURE, triangles only where a shape needs it.
- **Shader budget** (his: "shader compiling is the thing that hitches"): a fixed set of materials reused everywhere. Target
  ≤ ~40 programs total, all compiled behind the loading card (`warmAll`). The count gets checked each build.
- Rule learned in build 80: a light that switches on and off (or sits inside something that hides) changes the light count and
  recompiles every shader. Lights are made once at boot and only change intensity.

## 2. Loot, ammo, crates
- Pistol: infinite. Rifle, auto rifle, RPG: ammo from drops.
- Crates and boxes that burst open (shoot / slam / pickaxe) and spill ammo, power orbs, coins.
- Glowing coins (working name: VOLTS) as the currency. What they buy is decided by the game direction (see 7).

## 3. Moving platforms, elevators, generators
- Platforms that slide back and forth and lead to loot / high ledges; elevators.
- GENERATORS: things you put power into (shoot them? stand in them? carry a cell?) to start platforms, doors, lights.

## 4. Enemies
- Golems that shoot back (so moving platforms are a fight), a flying drone that dives (reachable with our aim), a shield
  carrier, a heavy. Each with one clear trick (FLOW FIRST: crowds you tear through).

## 5. Melee like Korajin
- Retarget Korajin's melee clips and combo logic onto her; cyber melee weapons (light sword, chainsaw, mace) replace the pickaxe.
- Hit sounds, hit-stop, sparks per weapon.

## 6. Loading screen + theme
- A proper POWER JACKED loading screen (logo, a moving piece of art, progress), his theme song when he has it.

## 7. What the game is (his question: "I'm not sure what the point of the game is")
A starting pitch to react to, not a decision:
- **The world:** a neon, destructible ruin-city whose power has been stolen. You're a "jacker": you go in, fight the
  machines, and JACK THE POWER back: every zone is lit by restarting its generators.
- **Story mode:** zone by zone. Each zone = a few generators to restart (platforming + fights), a boss on the last one, then
  the zone lights up (night → neon) and opens the next. This is where the slices we build go.
- **Co-op survival:** the same zones at night, 2-4 players holding the generators against waves while it charges.
- **Multiplayer (later):** the hidden-hand idea, power orbs you hold that others can't see (hellstorm vs. shield).

## HIVE SECTOR (a game loop; builds 217-219, sandbox `?sb=hive`, code in src/05d_hive.js)
His words: "I loved the little new bomb guys. I'll make more in the same vein -- flyers and ground ones, a few kinds of both -- and HIVES for
them: an electronic robotic hive they spawn from. An area is powered by these hubs. They keep regenerating guys until you kill the hub, then
they stop. Picture four hubs, each at the centre point of a side of a square, with a grid of lines connecting them, and at the centre a big
CENTRAL BEACON -- a big mechanical thing, big wires. Kill all four power hubs (which are also shooting out these enemies) and the main thing
bursts open and you can get the POWER CRYSTAL inside. That's one little sub-region, one of the game loop dynamics. The grid doesn't have to be
on the ground or a square: one hub could be up on a building, one down on the ground, whatever."
- **Built:** a sector is DATA (`HIVE.sectors`: beacon position + a hub table `{p: [x, y, z], kind, out?, via?}`); hubs spawn their `kind`
  (a key of `HIVE_KINDS`; only `flyer` exists) through an opening iris, capped at `HIVE.cap` alive each, until killed; conduits route in 3D
  from each hub to the beacon with pulses flowing in; a dead hub's line goes dark and sparks; the beacon is sealed (shots ping) with one lit
  segment per living hub; all dead = it bursts open, the POWER CRYSTAL rises, she walks into it (hold-up beat, jingle, +120 power), the sector
  is CLEARED (every line relights cyan and flows back out). The sector remembers (`HIVE.mem`, in memory for the session).
- **Stand-ins (his models replace them):** the hub (octagon base, body, neon bands, fins, collar, 4-petal iris), the beacon (drum, housing,
  6 armour panels, crown + status segments, spire, 4 cable bundles), the crystal (the core gem shape, scaled), the conduit cable + pylons,
  the sandbox's tower / platform / ledge. Swap points: `hubMake`, `hiveBeaconMake`, `HVB.gem`, `conduitMake`.
- **In the world (build 553):** his: "in the procedural world the enemies are ENDLESS... enemies come from HIVES; once destroyed, the enemies it was
  making don't come anymore." Nothing respawns on a timer now (`HIVE.endless = false`); a chunk's killed golems are remembered (`HIVE.gone`); ~38% of
  generated chunks get a sector (beacon on clear ground, 1-4 hubs on roofs / platforms / the street; kinds flyer / wasp / golem), its state kept by
  chunk id across unload / reload. Online: the same seeded roll on every phone, the host's hubs spawn.
- **Built (builds 560-561):** the CENTRIFUGE beacon (nested gimbal rings = the force shield, articulated arms; opens when the hubs die, shoot the core, a
  fire explosion, the crystal) and the HIVE look (a ~3.5 m mini-factory tube per kind: plinth, glass assembly tube with the next enemy forming inside, a
  neon BUILD RING that climbs as the spawn timer runs, a vent, the iris head; flyer magenta, wasp amber, golem green). His hive models drop in per kind:
  set `HIVE.glb = { flyer: './models/hives/....glb', ... }` (scaled to 3.5 m, foot at 0; the stand-in hides).
- **Redesign (build 571, his: "I had it backwards -- GENERATORS per BASE, the BASE spits out the enemies, a TUBE, think Mario with the pipes"):** the
  centre is the BASE: a spawn PIPE on the drum, the centrifuge rings + hex field its shield; enemies POP UP out of its iris (flash, puff, sparks) and fly
  / drop off. The outer towers are its GENERATORS (spawn nothing, pump power down their conduits; one shield ring each). Kill them all = the shield
  drops; destroy the pipe = the fire explosion + the crystal, and it never spawns again. Base kind per sector: flyer / wasp / walker.
- **Planned (his words, Dec 2):** the beacon becomes a spinning CENTRIFUGE (nested articulated rings = a force shield, bullets whizz off; it opens when
  the hubs are dead, shoot the core, a fire explosion, take the crystal); hives as little cyberpunk mini-factory tubes, one kind per enemy; enemies
  leaning to the pink flyers (flyer shooters / bombers, walker bombers / shooters). LATER: four-legged SPIDERS that walk up walls.
- **Next:** new enemy kinds as `HIVE_KINDS` entries; save `HIVE.mem` across sessions;
  what the crystal buys (his call).
