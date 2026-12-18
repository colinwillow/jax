# Seeds + Water Sprayer: more ways to grow (design note)

Colin wants more ways to grow than the plant bomb. He still wants normal grenades. This note covers how the new tools sit alongside the existing ones.

## The loadout

| slot | tool | what it does |
| --- | --- | --- |
| throwable | **grenade** (unchanged) | Normal frag grenade: blasts, breaks blocks, kills robots. Always available, from the throwables picker (TPK) as now. |
| throwable | **plant bomb** (2175+) | A pod. It pops into a patch of growth and strangles robots, hive hubs, jets, buildings and fractured houses. Limited count (TPK.ammo.ivy). |
| throwable | **seed satchel** (new) | Scatters a handful of seeds in an arc. They land and lie dormant: nothing happens until they get water. Cheap and plentiful. |
| back pack | **water sprayer** (new) | A flamethrower-style tank on her back, with a hose and a nozzle in her hand. Hold to spray a water stream (an arc of droplets). Watered seeds sprout. |

- Grenades and plant bombs stay one tap: throw and done.
- Seeds and water are the slow, gardener's way. You sow an area, then walk it and water it, and it greens exactly where the water lands. That suits the green-a-whole-area goal (coverage, 2183): many small cheap sprouts, painted into the coverage mask as they settle.

## Rules

- **Sprouting:**
  - A seed needs about 1 s of water (a water meter per seed) to sprout.
  - Most seeds sprout as a MEADOW or FLOWER patch. A seed watered a lot (twice as long) becomes a tree.
  - Seeds left unwatered stay dormant for 60 s, then fade.
- **The water tank:**
  - It drains while spraying, about 8 s per full tank.
  - It refills at water: a SPRING patch, rain (storm weather), or a hydrant (later).
  - So a spring you grew becomes a refill station: growth feeds more growth.
- **Water on growth:**
  - Water on an existing patch makes it grow faster (×1.5 while wet) and opens its flowers early.
  - Water on fire puts it out. This is the counter to the burner drone in the capture loop: spray the vines and the burner can't burn them.
  - Water on robots does nothing, except electrical ones short-circuit briefly (a stun, later).
- **Rock-paper-scissors (the capture loop):**
  - Blasts beat machines and bots.
  - Repair bots beat damage.
  - Fire beats vines.
  - **Water beats fire.**
  - Vines win once the machine is broken.
- **Grenades:** unchanged everywhere. A grenade blast on a sown area scatters the seeds and on a growing patch burns it back. The two playstyles stay distinct.

## Visual / feel

- **Pack:** a dark metal tank with green neon bands on her back, and a ribbed hose to a brass nozzle.
- **The stream:** a soft arc of droplets (pooled points, one draw) with a mist at the nozzle and splashes where it lands. The wet ground darkens in a small decal that fades over a few seconds.
- **The sprout:** a little pop of green, then the standard tracer growth at the patch's own pace.
- **Sounds:** a water hiss or spray loop, splashes, and the bloom chime when a seed sprouts. These go through natSfx, so the sound worker can take them over.

## Prototype (this build)

These are sandbox-only, behind MISC switches in the perf panel.

- **NATURE: SOW SEEDS HERE:** scatters 7 seeds in an arc in front of her.
- **NATURE: WATER SPRAYER (prototype):** while ON, her gun FIRES WATER instead of bullets, so holding fire sprays. The tank and meter come later.

## Later

- **Inventory and HUD:** the seed satchel goes into TPK. The sprayer becomes a held tool with a tank meter on the HUD. This needs the HUD worker.
- **Back pack and hose:** the pack mesh and the hose on her rig. This needs the character worker.
- **Water against fire:** water putting out burner fire and real fire.
- **Water on robots:** electrical robots short-circuit (stun).
