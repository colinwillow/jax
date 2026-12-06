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
Rails come from the procedural city and fit into what is already there. His words: "the grind rail would be able to work with the buildings that are already there... if we add it to the procedural generation it'll just fit right in, mixed with everything that's already there."
- **One data path.** The sandbox (`?sb=grind`) is the ordinary generated city with the rail generator forced on. In the main game the same generator runs behind the GRIND RAILS IN CITY switch. Rails are stored per chunk and unload with it; the catch only looks at the 3 x 3 chunks round her.
- **Respect the surroundings.** A piece is placed only where its whole corridor (the rail plus 2.2 m of body room over it) is clear of every block and STATIC prop. Each end either lands on a real surface or launches into open air.
- **Burst-through (planned).** Breakable blocks in a rail's path get smashed while she grinds, and rails fall when what holds them is destroyed.

### Course correction after build 968 (his words)
"Grind rails at the top of buildings is really stupid... it completely ruined the dynamic of the game." Build 968 traced a rail along every roof edge, ledge and wall top. **All of that is removed** (build 974). Rails are not traced building edges.

## THE RAIL KIT (build 974 on)
Rails are **their own objects, like a ramp or a jump**: "you're riding around on your motorcycle, you see a jump, you hit it." Each piece has its own look, a designed start and end, and a reason to be where it is. A rail is an invitation you SEE from the street (Jet Set Radio). The procedural city places them as a kit, connecting real things, mixed in later with the bike's ramps and jumps.

Sizes come from her move table: run 6.8 m/s; jump apex 2.4 m; double jump apex 4.8 m; ride speed at least 7 m/s (GRIND MIN SPEED); end launch +2.5 m/s up.

| Piece | Status | Shape and size | Look | Where the generator puts it |
|---|---|---|---|---|
| **FLOAT** | built (974) | 12-20 m, a gentle S (up to 0.9 m sideways, a 0.25 m rise in the middle). LOW: rail top 1.9-2.2 m (single jump). HIGH: 3.2-3.6 m (double jump). | Hangs in the air on JET THRUSTERS: pods every ~4.5 m with flickering flames under the rail. | Open street or plaza: a corridor clear of blocks and props, at least 9 m from other pieces. |
| **ON-RAMP** | built (974) | Starts ON THE STREET (lip 0.4 m) and rises straight onto a real roof or terrace 3-8 m up, about 2.6 m of run per metre of rise (~21 deg), 8-18 m long. Ends 0.6 m in over the roof. | Posts down to the street. | A roof / terrace edge that drops straight to the street, with a clear street corridor out from it. |
| **LINK** | planned | 15-40 m between two OBJECTS OF INTEREST: a hive to a crane, a plaza to a sky-bridge, a beacon to a rooftop pad. Ends on each landmark's deck. | Thrusters or pylons, by length. | Pairs of landmarks from the chunk's own records (hives, cranes, beacons, sky-bridges, jet pads) within reach, with a clear line between them. |
| **CURL** | planned | A horizontal loop / spiral round a pillar, tower or tree (radius 4-6 m, climbing 1-3 m a turn). A launch off the top. | Thrusters. | Round a lone tall thing in a plaza. |
| **LOOP** | planned | A vertical loop. Needs ride support for upside-down (the bike's loop solved the same thing). | Thrusters. | Long straight streets / avenues. |
| **CHAIN** | planned | 2-4 FLOATs in a line with gaps she can jump (2-4 m at ride speed). | As FLOAT. | Long open streets. |
| **KICKER rails** | planned (step 5) | A short rail ending in an up-kick for big air. | - | Into a FLOAT / ON-RAMP chain, or next to the bike's ramps. |

Density: GRIND KIT DENSITY (pieces per chunk: up to one ON-RAMP and up to two FLOATs at 100%; the sandbox forces 100%).

## THE GRIND POSE
She must look like she's GRINDING, not running: a skateboard-style stance (crouched, side-on, arms out for balance, feet planted, a little sway). He asked for a MIXAMO skateboarding animation.
- **Checked (build 974):** there is no skateboard, grind or balance clip in her set (animations/, the character GLBs, the 65 clips in tools/mixamo/cyanide_motions.json).
- **Stand-in (build 974): a procedural stance** (07c grIK). The base layer is held on idle (no run cycle). Her body turns SIDE-ON (GRIND STANCE ANGLE, default 70 deg), the hips drop into a crouch (GRIND CROUCH), and both feet are IK'd flat onto the rail, front and back. The knees bend forward, and the arms go out along the rail for balance (the gun arm only when she isn't shooting). There's a slow sway plus a small bob. It eases in on the catch and out on leaving.
- **The Mixamo clips to download** (real names and IDs from tools/mixamo/mixamo_index.json):
  - **Skateboarding**, the in-place loop: 1.17 s, `c9c79a29-b96c-11e4-a802-0aaa78deedf9`, with sliders Arms / Movement / Stance. This is the one to use for the grind stance.
  - **Skateboarding**, the travelling version: 2.33 s, `c9c779c3-b96c-11e4-a802-0aaa78deedf9`, sliders Style / Stance. A second look.
  - **Crouch Idle**, `c9cecb5b-b96c-11e4-a802-0aaa78deedf9` (1.67 s loop). A crouched base if the skateboard clip's legs read wrong on a thin rail.
  - Settings, the same as the rest of her set (tools/mixamo/README.md): FBX binary, **Without Skin**, **30 fps**, **In Place** ticked where offered, on her uploaded character (so it's fitted to her body). Name the files `grind.fbx`, `grind_b.fbx`, `grind_crouch.fbx`.
  - When they land, `grind` becomes the base layer on a rail, and the procedural stance is kept only for the feet-on-rail IK.

## 6. Fun extras he floated (not in the first builds)
- Roller skates (rollerblades) as a movement mode.
- Moon boots: running bounces her high into the air.

## Build order (one build each; each in a sandbox first: `?sb=grind`)
1. **Grind sandbox**: a few straight + curved rails, lock-on, ride, jump off, launch off the end.
2. **Sparks + sound + camera.**
3. **Shooting while grinding** + the 3-D CONTROL tap.
4. **Grind tricks** (swipe 180 / 360 / hand plant) + end flips.
5. **Kickers + loops.**
6. **Into the world**: the rail KIT generator switched on in the city (GRIND RAILS IN CITY), with the planned pieces (LINK, CURL, LOOP, CHAIN) added one by one.

Every switch (snap radius, speed boost, 3-D control on / off, trick set) goes in the perf debug panel.

# VEHICLES + BUDDY DRONE (ideas, same message)
- MOTORCYCLE: Colin is making a new model. Bring the motorcycle into the main game (not only its own mode).
- AIR VEHICLES, maybe: a jet, a helicopter / quadcopter / futuristic copter, maybe a wing suit. More ground vehicles too.
- BUDDY DRONE: a little drone that's your buddy in the main game and fights beside you. In multiplayer it's a power-up
  you pick up that shoots beside you for a while.
- None of this is started. Each one gets its own short design note and sandbox when Colin says go.

## VEHICLES: more ideas (Colin, Dec 6 2026). Ideas only, nothing built
- HOVERBOARD: a board that floats just off the ground. Ride it through the city, maybe into rails and grinds.
- WINGSUIT: jump off something high and glide. Steer, dive for speed, flare to land or pull into the jet.
- FLOATING HOVER TURRET: a turret on a hovering platform that you climb onto and ride. You float around and fire its big gun.
- Same rule as above: each one gets its own short design note and sandbox when Colin says go.
