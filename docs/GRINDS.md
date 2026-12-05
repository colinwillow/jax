# GRINDS -- rail grinding (Colin, Dec 5 2026)

Status: DESIGN, not built. Colin's idea; he picks what stays.
Build rule: designed and built on its own in a sandbox first (look pass + play pass), then it goes into the world.

## The idea (his words, condensed)
Rails you grind on, Jet Set Radio / Jet Set Future style: easy, no balancing. If you're on the rail, you're grinding.
Big, dramatic, stylized. You can shoot while grinding, do tricks while grinding, and flip off the end.
Sometimes a little kicker jump at the end of a rail, sometimes loops.

## 1. Getting on and off
- Land on a rail, or jump into one (a generous snap radius), and she locks on and grinds. No balance meter, no fail state.
- She keeps her speed along the rail, with a small boost on the catch. The rail's own slope adds or takes away speed.
- Off the end: she's launched along the rail's direction. A KICKER at the end throws her higher.
- A tap jumps off at any time, keeping her speed (rail to rail gaps, the Jet Set chain).
- Loops: a rail that curls into a vertical loop; she rides round it, pinned to the rail.

## 2. Shooting while grinding
- She shoots as normal while grinding: the right pad aims and fires, same as on foot (AIM RULE: vertical-only auto-aim).
- Tap a button to get 3-D CONTROL: the stick swings her aim freely around her while the rail carries her, so she can
  shoot in any direction (sideways, back, down) as she rides.

## 3. Tricks while grinding
- Not shooting: swipe a direction on the right pad for a grind trick: a 180, a 360, a hand plant (up on her hands),
  a switch-foot, a crouch-low. Each swipe direction = one trick.
- Off the end: flips (front / back / side), depending on the swipe as she leaves.
- Tricks are style, not a skill wall: no bail, no balance. Maybe a small score or meter later; not decided.

## 4. The look
- Sparks pouring off the contact point (shaped, moving sparks; no glow balls), a bright streak along the rail behind her.
- The GRIND EFFECT is an FX style slot for cosmetics later (with the slide, melee, jetpack, jet feet).
- A grind sound: a metal screech that loops while she rides, a clank on the catch, a whoosh on the launch.
- Camera pulls back a little and swings to show the rail ahead.

## 5. Where rails go
- City: handrails, neon tubes, pipes, cables between towers, crane jibs, roof edges.
- Rails are their own tagged pieces (a `grind: 1` tag on a placed piece), so any level can drop one in.
- Later: level regions that spawn themselves in, some with more jumps / rails (a skate / grind district).

## INTEGRATION (Colin, Dec 5 2026): everything builds on everything
Rails are not a one-off spot. They come from, and fit into, the block city that is already there. His words: "the grind rail would be able to work with the buildings that are already there... some sort of height map built from the blocks... they integrate... if we add it to the procedural generation it'll just fit right in, mixed with everything that's already there."
- **Procedural, from the blocks.** A generator step (in 02_mega's chunk generation) emits rail paths from block geometry, or from a height map of the blocks, with the chunk's seed. Sources: roof edges, parapets, ledges, bridge / deck rails, cables between towers, crane jibs, stair handrails. The city sprouts rails on its own.
- **Respect the surroundings.** No rail through a wall. Every end either lands on a real surface or launches into open air.
- **Burst-through (planned).** Breakable cells in a rail's path get smashed while she grinds (the existing breakable cells + smash system). Rails break or fall when the blocks holding them are destroyed (each rail remembers its supporting cells).
- **One data path.** The sandbox (`?sb=grind`) is where it gets built and tuned, but it uses the same generator / rail registry the city will use (rails = `{ grind: 1, pts, ... }` in `GRIND.rails`, fed by the generator). Turning rails on in the main game is a flag, not a port.
- Status: build 955 (step 1) shipped before this steer. Its yard is hand-placed control points on posts, but already in the shared shape (`GRIND.rails`, `grRail(points)`). Next: the sandbox yard is rebuilt from real block structures, with its rails emitted by the block-edge generator.

## 6. Fun extras he floated (not in the first builds)
- Roller skates (rollerblades) as a movement mode.
- Moon boots: running bounces her high into the air.

## Build order (one build each; each in a sandbox first: `?sb=grind`)
1. **Grind sandbox**: a few straight + curved rails, lock-on, ride, jump off, launch off the end.
2. **Sparks + sound + camera.**
3. **Shooting while grinding** + the 3-D CONTROL tap.
4. **Grind tricks** (swipe 180 / 360 / hand plant) + end flips.
5. **Kickers + loops.**
6. **Into the world**: the block-edge rail generator switched on in the city's procedural generation (see INTEGRATION), not hand-placed pieces.

Every switch (snap radius, speed boost, 3-D control on / off, trick set) goes in the perf debug panel.

# VEHICLES + BUDDY DRONE (ideas, same message)
- MOTORCYCLE: Colin is making a new model. Bring the motorcycle into the main game (not only its own mode).
- AIR VEHICLES, maybe: a jet, a helicopter / quadcopter / futuristic copter, maybe a wing suit. More ground vehicles too.
- BUDDY DRONE: a little drone that's your buddy in the main game and fights beside you. In multiplayer it's a power-up
  you pick up that shoots beside you for a while.
- None of this is started. Each one gets its own short design note and sandbox when Colin says go.
