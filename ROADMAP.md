# POWER JACKED — roadmap (from his notes, build 80)

One build at a time, in this order unless he reorders it. Each item is something he can play and react to.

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
