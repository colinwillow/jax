# TUNNELS — the underground network (design, sandbox `?sb=tunnel`)

His idea (Dec 5 2026): "A whole underground tunnel system. You can only see it with the x-ray goggles. In multiplayer there might be a guy down there and you wouldn't know unless you use x-ray. Little MANHOLES placed around: square holes with one layer of the breakable blocks over them, outlined in yellow hazard lines. Very obvious, not hidden — though maybe some are hidden, or inside a building, or you smash down through the ground. Smash the first layer, drop ~20 ft, then it goes over, maybe a special gun or health or a power-up down there, then you come up somewhere else. Maybe rooms down there."

His standing rule: everything builds on everything. The tunnels come out of the same chunk generator as the streets. They are made of the same cells, static boxes, pads, goggles, loot and net code as everything else. They are not a one-off spot.

This doc is step 1 only: the design. Nothing is built yet.

---

## 1. The hard fact, again: the world has no underground

The flat world stands on one plane at y = 0 (see `docs/SHAFTS.md`). Shafts got around this by raising the surface onto a 20 m plateau. That works for one spot. It does not work for a network under every street.

Below is every place in the code that assumes "nothing exists below y = 0", found by a survey of `src/`. Each line says what it does today and what it would need.

### The y = 0 assumptions

| # | where | what it assumes today | what it would need |
|---|---|---|---|
| 1 | `10_update.js:264` | Her hard floor: `if (P.pos.y + vy*dt <= 0 && !voxDeep()) P.pos.y = 0`. The voxel planet already has an exception (`voxDeep`). | One more exception: no hard floor while over an open manhole hole, or once she is already below 0. Below 0 she stands on the tunnel's boxes like any static box. |
| 2 | `10_update.js:267` | The ledge snap: `P.pos.y < .12` counts as grounded. | The same hole / below-0 exception. |
| 3 | `10_update.js:288` | The fall rescue at y < −20. | Fine as long as the tunnels stay shallower than 20 m (the floor is at −6). |
| 4 | `03_fx.js:34` `groundUnder` | `let top = 0`: the ground is the floor of last resort for everything (enemies, debris, loot, grenades, the warp sheets, net spawns). | Start from 0 only above ground and outside holes. Below 0 (or over a hole), start from −∞ and let the tunnel's static boxes give the floor. This one change fixes most callers at once. |
| 5 | `05_props.js:270, 272` `solidAt` | `p.y <= 0` is solid. This stops rockets and grenades. | `p.y <= 0 && !ugAir(p)`: solid unless the point is inside a tunnel, room or hole column. |
| 6 | `09_combat.js:1048` | Bullet / trace solid test: `p.y <= 0`. | Same `ugAir` exception. |
| 7 | `09_combat.js:1947` | A bullet hit at `p.y <= 0` returns `'ground'`. | Same. |
| 8 | `05d_hive.js:783` `engLos` | Line of sight blocked at `y <= 0`. | Same. |
| 9 | `01_world.js:773` `key(i, j, k)` | `j` is packed with no offset. A negative `j` silently aliases into the next column of `i`, so no cell may exist below y = 0. | Offset `j` (e.g. `j + 512`). Keys are only used internally, so this is a one-line change, but every saved key (ORIG, rebuild queues) changes with it. Only needed if we want breakable cells underground (step 8). |
| 10 | `01_world.js:799` `addCell` anchoring | A cell is anchored if `j === 0`, or if its bottom sits on `staticTopAt(x, z)`, which ignores y and returns the highest static top. | Underground cells: anchor on the static top *under that cell's own y*. That needs a y-aware `staticTopAt`. |
| 11 | `07_player.js:23` `overlaps` | `j0 = Math.max(0, …)`: cells below 0 are never tested. Barrels collide from y 0. | `Math.max(J_MIN, …)` once #9 lands. |
| 12 | `05g_loot.js:651` `lootFloor` | Scans cells only down to `j >= 0`. | Same as #11. |
| 13 | `12_bots.js:55, 91, 93` | Bots have their own hard floor at 0. | v1: bots treat manholes as solid (they never go down). Later: the same exception as #1. |
| 14 | `05_props.js:135`, `05j_spider.js:114` | Golems and spiders are removed below y −20. | Fine at a −6 floor. |
| 15 | `02c_rapier.js:29` | Rapier debris lands on one 8 km ground slab at y 0. | Debris spawned inside a hole column or below 0 skips Rapier (`rphSpawn` returns null) and uses the own debris path, which reads `groundUnder` (#4). The slab stays. |
| 16 | `01_world.js:118` the ground plane | One 280 m plane following her (`10_update.js:577`). It has no holes. | A small hole list in its shader: the 8 nearest open manholes as `vec4` rects, `discard` inside. This is a uniform array added at boot, so nothing recompiles later. |
| 17 | `01_world.js` street meshes (road / walk at y .04 / .09) | They cover the ground everywhere a street runs. | The same discard uniform on the road and walk materials, because the manholes sit in the road (§3). |
| 18 | `03b_warp.js:364, 367` grid-warp ground sheets, `01_world.js:1153` ground scatter (pebbles) | Drawn on the ground plane. | Skip the hole rects (the same uniform for the sheets; scatter instances inside a hole are simply not placed). |
| 19 | `10b_weather.js` | Rain and splashes follow the camera. `wxTop` finds the roof over a column from STATIC + cells. | Off while the camera is underground. |
| 20 | `11_net.js:130` name tags | `depthTest: false`, so a tag shows through anything. | Hidden for a peer who is underground unless I am down there near them, or my goggles are up (§8). |
| 21 | `11b_map.js:133` minimap dots, `05k_beacon.js:161` player beacons | They always show peers. | Same hide rule as #20. |
| 22 | `05k_shaft.js` black quad, `shaftCam` | Shaft-only. | Turned into one shared dark + camera service used by both (§6, §7). |
| 23 | `10c_goggles.js:102` `gogRoute` | The power wires already run underground at y −1.4 along the street grid. | Nothing to change. They end up inside the tunnels' ceiling mass, which is the right place. |

**Already fine:** everything that asks `groundUnder` or `overlaps` instead of the literal 0. That includes the wasps' and flyers' floors, chunks of thrown debris (`09b_chunks.js:40`), loot, wall-runs (they probe with `overlaps`), the weather roof test, and the camera spring-arm (`smcSolid` reads STATIC).

**The cost:** about 12 small call-site edits plus one shader uniform. Every edit asks the same two questions: is this point inside a hole column, and is it inside tunnel air? There is no engine rewrite. The voxel planet already did this once (`voxDeep`).

---

## 2. The options

**A. A real subsurface below y = 0, reached only through holes in the ground (RECOMMENDED).**
- The ground stays a solid floor at y = 0 everywhere except two places:
  - **Hole columns:** the open square under each manhole.
  - **Tunnel air:** the inside of each tunnel, room and column, below 0.
- Two predicates answer for the whole game:
  - `ugHole(x, z)`: is this point over a manhole hole?
  - `ugAir(x, y, z)`: is this point inside a hole column, tunnel or room?
- Both are a hash lookup by chunk into a few axis-aligned boxes, so they are cheap.
- The tunnels' walls, floors and ceilings are ordinary STATIC boxes, like the shaft's plateau. Collision, wall-runs, the high landing, the camera spring-arm, rockets and Rapier's nearby colliders all work on them unchanged.
- Costs: the ~12 call sites above, the ground and street hole discard, and the shared dark / camera service.
- It matches what he described: you really are under the street, so the x-ray from above really shows you.

**B. Raise the whole city onto a podium (the shaft trick, scaled up).**
- Every y in the generator, the authored hub, every hive, every spawn and every sandbox moves up by the podium height.
- The literal `0` becomes `G0` in hundreds of places, not 12. The mountains, the backdrop, the fog and the sun shafts all assume the city is at the horizon.
- It is every risk of A, more of them, all at once, and nothing works until all of it is done.
- Rejected.

**C. A pocket level.** A manhole teleports you into a separate tunnel space (far below, or its own instance) and out at the other end.
- Cheapest to build.
- It breaks the one thing he asked for: someone down there right under you, visible only with the x-ray. Positions would no longer line up with the street above, so x-ray, sound and multiplayer all lie.
- Rejected.

**Pick: A.** The changes are scoped, every one follows an existing exception (`voxDeep`), and nothing above ground changes where there is no manhole.

---

## 3. The manhole

**Where they go (from the street grid):**
- In the ROAD of a street segment, in one lane, at the segment's midpoint.
- The tunnel runs straight under that segment, so the hole drops right into it.
- Streets are on chunk edges (`streetGrid`, `segE`). The road is 5 m wide, so a lane is 2.5 m.

**Size:**
- Hole: 2 × 2 m inside (4 × 4 cells). She is 0.64 m wide, so she can fall in without threading a needle.
- With its collar the manhole is 3 × 3 m.

**The look:**
- **The plug:** ONE course of breakable cells over the hole at `j = 0` (y 0 to 0.5), 16 cells, grey grate (`pj7`) with a yellow rim (`pj3`). This is the shaft plug's recipe.
  - It sits proud of the road by 0.5 m, so you read it from across a street.
  - Cells at `j = 0` are already anchored, so a shot takes one block and the rest stay. No key change is needed.
- **The collar:** a 0.5 m wide frame round the plug, 0.5 m tall (her STEP is 0.55, so she walks up onto it). It is unbreakable: 4 static boxes, painted diagonal yellow / black HAZARD STRIPES.
  - Plus a matching striped band painted on the road around it.
  - This is the "outlined in yellow hazard lines" part.
- **Regrows: yes.** The plug is ordinary cells, so it regrows after `REB.delay` (6 s) with the cyan scan shell like any block.
  - The network seals itself behind you.
  - A freshly regrown plug is a tell in multiplayer: someone just went down there.

**Hidden ones (later step):**
- **Painted plug:** the plug cells use the road's own family and there is no collar. You only find it with the goggles (§8 outline), or by shooting the road.
- **Inside a building:** where the MEGA grammar leaves a ground-floor room or lobby, the manhole can sit in it, and the building's own floor course is the plug.
- **The walker base's FALSE BOTTOM pit** (`05d_hive.js` HPL, ~line 1106). Its comment already says "this pit is the ENTRANCE to an UNDERGROUND TUNNEL SYSTEM — keep its walls free for a doorway". It gets that doorway.
- **Smash down through the ground:** a slam (the ground pound, `slamImpact`) on a hidden plug breaks the whole plug at once and drops her through.
  - The ground itself stays unbreakable everywhere else. "Dig anywhere" would mean cells under the whole city, and that is not on the table.

---

## 4. The drop and the landing

- **The fall:** break the plug and she falls through the hole. The fall starts on the plug top at +0.5 m and the tunnel floor is at −6 m, so she drops 6.5 m.
  - 6.5 m is exactly `HLAND.h`, so the high landing plays with its dust ring and thud. That is the "20 ft" he asked for.
  - The fall takes ~0.68 s and she hits at ~19 m/s, under the `HLAND.v` (−22) slam threshold.
- **The shape under the hole:**
  - The hole column is 2 m deep (y 0 to −2), through the tunnel's ceiling mass.
  - Then it opens into the tunnel, which is 4 m tall (y −2 to −6).
- **Slowing down:** the jet hover and boot jets work as anywhere.
- **Debris:** plug debris that falls in uses the own debris path (Rapier skipped, #15) and lands on the tunnel floor.

---

## 5. Tunnel shapes and rooms (generated from the street grid)

All of this is a pure function of chunk coordinates, like `hwRow` / `hwKind` (the skyways). Any chunk can work out its piece without asking its neighbours, so neighbours always agree.

**Runs:**
- Each street ROW (and each COLUMN) is cut into windows of 4 segments.
- A window carries a tunnel with probability `UG.p` (start ~0.35).
- If it does, the run spans a hashed sub-range of 1 to 3 segments (32 to 96 m), and only where `segE` / `cityAt` say the street exists.
- There are no tunnels under THE PLUS hub strips (`hubStrip`).
- Each run has a MANHOLE at each end. You go down one and come up somewhere else.

**Cross-section, under a segment:**
- Inside: 4 m wide (under the 5 m road) × 4 m tall, floor at −6, ceiling at −2.
- The ceiling mass runs from −2 up to 0 and the walls are 1 m thick from −6 up to 0.
- **Every underground mass tops out flush at y = 0.** The camera relies on this (§7).

**Junctions and rooms, under a NODE:**
- **JUNCTION:** where a row run and a column run cross, a square room 8 × 8 m, 4 m tall.
- **CACHE ROOM:** some runs widen at a middle node into a 12 × 12 m room with a 5 m ceiling (floor −6, ceiling −1). The loot lives here (§9).
- **GENERATOR ROOM (later):** the "buried generator" from SHAFTS.md. A hive sector's 4th generator sits in a room under its sector. Its wire already runs underground (`gogLink`), so it plugs straight into the existing goggles table.

**Per chunk:**
- About 20 STATIC boxes: 4 per segment (floor, ceiling, 2 walls), ~6 per node piece, 4 per hole column.
- They are made and freed with the chunk (the `ch.hw` pattern the skyways use).
- The visuals are one merged mesh per chunk.

**Materials:**
- Dark, unlit concrete, plus a thin emissive hazard-yellow strip along the floor edges and round each hole.
- From the street, looking down an open manhole, you see a black pit with a faint yellow glow at the bottom.

---

## 6. Darkness and the goggles view

- **Goggles off, down there:** BLACK.
  - The shaft's full-screen black quad is drawn last and swallows HDR neon too. It becomes one shared `ugDark` service that both the shaft and the tunnels raise.
  - It comes up whenever the camera is inside tunnel air or a hole column.
  - The first time she lands in the dark, the GOGGLES button pulses once (a hint, not forced).
- **Goggles on, down there:** the quad is off and the existing echo-scan pulse draws the tunnel walls as contour lines.
  - Tunnel meshes are opaque world meshes, so the echo material swap picks them up for free.
  - Loot and enemies show as x-ray twins, as they do now.
- **Goggles on, from the street:** THE NETWORK OUTLINE.
  - One merged line mesh per chunk traces the tunnel and room outlines in faint hazard yellow, drawn through the ground. It uses the same recipe as `gogWire`: depthTest off, additive, built at boot, rebuilt on chunk load.
  - Peers underground show as x-ray twins (§8).
  - This is "you can only see it with the x-ray".
- **The void:** past the tunnel walls there is nothing.
  - With the goggles on underground, a dark EARTH underlay plane at y −8, following her, keeps the void from showing the sky colour.
  - It is drawn only while the camera is underground.

---

## 7. The camera in a tunnel: a free cutaway

- **The trick:** box faces only render from outside, and every underground mass tops out flush at 0.
  - So a camera kept INSIDE the ceiling mass (y about −0.6, always below 0) sees through the ceiling, the ground plane and the street above. All of their faces point away from it.
  - That is the shaft's free cutaway again, with no clip planes and no recompile.
- **In a tunnel:** the camera rides behind her along the tunnel's axis and above her, clamped to y ≤ −0.6, looking down about 50°.
  - At that pitch the frustum sees nothing above y = 0, so the city above is culled for free.
- **In the hole column and while dropping:** the shaft's top-down cam on the column's axis.
- **In rooms:** the same high cam, centred between her and the room centre (as `shaftCam` does in the chamber).
- **Leaving:** a pad launch back up the column hands the camera back to the normal chase cam once she is above y 0.5.

---

## 8. Multiplayer: who sees whom

- **The body:** a peer down there is under the opaque ground, so the depth test hides their puppet. Nothing to do.
- **What leaks today and must be hidden:**
  - **Name tags** (`depthTest: false`): hide a peer's tag when the peer is below y −0.5 and I am not, unless my goggles are up.
  - **Minimap dots and fire pings:** the same rule.
  - **Player beacons** (`05k_beacon.js`): the same rule.
- **With the goggles:**
  - Add NET puppets (and bots) to `xrUpdate`'s twin list: hostile in the enemy red, teammates in a team-colour x-ray material.
  - Above ground you see a red silhouette walking under the street. That is the "guy down there".
- **Shots:** the ground blocks shots both ways, because `solidAt` / bullets are fixed with `ugAir`. You can't shoot through the street, only down an open hole.
- **The plug online:** a blast replayed on both phones already carves the same cells. The exit pad's plug pop (§10) sends the broken cells as the existing slide-tunnel event `'tn'` (`netTunnelFx`), so no new message type is needed.
- **Sound (later):** gunfire underground heard above as muffled thumps, and the reverse.
- **What's sent:** nothing new. Positions already carry y.

---

## 9. Loot down there

- **Cache rooms** hold a loot crate (`lootCrate`) rolling a new, richer `LOOT.tables.tunnel`: more weapon, power and health, little "none".
- **Sometimes a GUN on a stand** (`worldGun`): the "special gun down there".
- **Dead ends** sometimes hold a power orb or a jet pickup.
- **Respawn:** cache contents are seeded per chunk like everything else. A crate that was opened stays opened while the chunk is loaded, and re-rolls when it reloads. That is the same rule as loot crates today.

---

## 10. Ways out (no ladders)

- **The EXIT PAD:** under every manhole, an aimed jump pad (`hubPad`, as the shaft and the walker pit use). It sits off the column's centre, so a fall doesn't land on it.
  - Stepping on it first POPS the plug above: the cells break, their debris is thrown up and out, and the `'tn'` event goes out.
  - It then throws her straight up the column and across onto the street beside the collar.
  - So a regrown plug never traps her.
- **The jetpack** works up the 2 m column.
- **Wall-runs:** the column and tunnel walls are STATIC boxes, so wall-running works on them. It isn't relied on.
- **Shooting up** at a plug from below breaks it as usual.

---

## 11. Enemies

- **v1: none.** The first builds are about the space, the dark and the x-ray.
- **Later, the natural fit is the SPIDERS** (`05j_spider.js`). They already walk on walls and ceilings using the world ray, which reads the STATIC boxes, so tunnels need no new code for them. A few hang on the tunnel ceiling, in the dark, and show only as goggle twins.
- **The buried generator room** (§5) brings its own hive fight.

---

## 12. Performance on a phone

- **Built only near her:** tunnels are made and freed with their chunk (load radius 52 m, unload 80 m), like the skyways.
- **Drawn only when they can be seen:** the per-chunk tunnel mesh is visible only while the camera is underground, while the goggles are up, or within ~15 m of an open manhole (looking down the hole). Otherwise it is hidden, costing zero draws.
- **Collision:** about 20 STATIC boxes per chunk is about 500 near her. STATIC is scanned linearly in ~20 places (`groundUnder`, `solidAt`, `overlaps`, the camera spring-arm…).
  - Step 1 measures this on the phone.
  - If it shows, the fallback is the existing hook pattern (`arrOverlaps` / `bkOverlaps` / `voxOverlaps`): tunnel solids kept per chunk and asked only near her, not in STATIC.
- **The hole discard:** 8 rects in two fragment shaders. Negligible.
- **The outline lines:** one merged line mesh per chunk, drawn only with the goggles.

---

## 13. Build order (one build per step; each one is playable in `?sb=tunnel`)

`?sb=tunnel` turns the generator on and spawns her beside the nearest generated manhole. Elsewhere tunnels stay off until he signs off.

1. **The subsurface core.**
   - A new part, `01b_under.js`: `UG`, the run planner (`ugPlan(cx, cz)`, a pure function), `ugHole` / `ugAir`, and the per-chunk STATIC boxes built inside `streetGrid`'s chunk pass.
   - The y = 0 fixes #1–#8, #15.
   - The ground and road hole discard (#16, #17).
   - Grey boxes, a plain plug. You can break in, drop, and walk the tunnel.
2. **Dark + camera:** the shared `ugDark` quad (the shaft moves onto it), the cutaway tunnel cam, the earth underlay, weather off underground.
3. **The look:** the hazard collar and road band, the plug families, the dark tunnel materials and their yellow strips.
4. **Ways out:** exit pads that pop the plug and launch her; plug regrowth checked.
5. **Goggles:** the network outline from above; the echo-scan inside; the button hint.
6. **Rooms + loot:** junctions, cache rooms, `LOOT.tables.tunnel`, guns on stands.
7. **Multiplayer:** tag, map and beacon hiding (#20, #21); peer x-ray twins; the plug pop over `'tn'`; bots treat manholes as solid (#13).
8. **Cells underground:** the `key()` j offset, the y-aware anchoring and the overlaps / loot floor scans (#9–#12). This allows breakable crates, doors and false floors below 0.
9. **Hidden entrances:** painted plugs, lobby manholes, the walker pit's doorway, slam-through.
10. **Life:** spiders on the ceilings; the buried generator room tied to its hive sector.
11. **City rollout:** tunnels on outside the sandbox; a phone perf pass (STATIC count, draw gating); the density `UG.p` tuned.

---

## 14. His answers (Dec 5 2026): option A approved

1. **Not pitch black.** The yellow floor strips give a FAINT glow, so you can stumble around without goggles. The goggles show the full picture. (Step 2: the dark quad stops short of full black, and the strips draw over it.)
2. **The plug sits proud of the road by 0.5 m.** The cell-key change stays in step 8.
3. **Manholes go at the ROAD EDGE beside the sidewalk**, out of the way of bikes and grinding.
   - Built that way: the hole spans the 2 m of road next to the kerb, with 0.5 m left for the collar.
4. **Density:** one run per 4 segments to start (`UG.p` 0.35), tunable on the perf panel (TUNNEL DENSITY).
5. **No enemies at first;** spiders on the ceilings later.

### Step 1 as built (build 958)

- **New part:** `src/01b_under.js`.
  - It holds `UG`, the planner (`ugRun` / `ugParts`, pure), `ugChunk`, `ugHole` / `ugAir` / `ugFloor` / `ugDeep` and `ugTick` (prunes unloaded pieces, feeds the hole uniform, shows tunnel meshes only when they can be seen).
  - It also holds the `?sb=tunnel` start: she is placed 4 m beside the manhole nearest the spawn, found from the plan.
- **Call sites:**
  - genChunk → `ugChunk`
  - `groundUnder`: base `ugFloor`
  - Rapier skip: `ugDeep`
  - `solidAt`, the bullet tests and `engLos`: `ugAir`
  - Her floor and snap: `ugFloor`
  - The ground and road shaders: `uUGH` discard
- **Not yet (on purpose):**
  - The warp sheets and ground scatter still draw over holes (step 3).
  - Bots walk over open holes at y 0.
  - The tunnel is grey and lit by the sun (step 2 brings the dark and the camera).

## 15. Questions for him (answered above)

1. **Dark down there:** pitch black without the goggles (the shaft's rule, and what "only see it with x-ray" suggests), or a faint glow from the yellow floor strips so you can stumble around without them?
2. **The plug:** proud of the road by half a metre (very visible, a little bump), or flush with the road (needs the cell-key change from step 8 moved up to step 1)?
3. **Where manholes sit:** in the road (obvious, street-like) or on the lot edge beside the sidewalk (out of the bike's way)?
4. **How many:** about one run per 4 street segments to start. More or fewer?
5. **Enemies:** start empty, then spiders on the ceilings later. Is that right?
