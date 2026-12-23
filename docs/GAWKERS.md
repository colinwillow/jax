# The slackjaws

Colin named them on Dec 22. In the code they are still "gawkers" (`GWK`, `src/12z_gawkers.js`, `?sb=gawkers`).

Code: `src/12z_gawkers.js`. Sandboxes: `?sb=gawkers`, `?sb=nightalley`.

## How they behave (Colin): moths to a flame

"Completely unenthused with anything unless it's a screen." They drool and stare at their own phones, at screens up on things, or at anything that glows.

- Default facing: the screen they belong to. Nobody turns round for the camera.
- About a quarter stare at their OWN PHONE: head down, phone up in the right hand, their own heading. The phone puts a cold, flickering light on the face and upper chest (emissive in the crowd's shader: no lamp, no glow ball, no extra draw).
- **Heads notice her** (after Korajin's NPC LOOK): within `GWK.glR` (5 m), some look (each has a nature: curious, now and then, hardly ever), after their own short delay. The head follows her on a loose spring up to `GWK.neck`, the shoulders help past it, then it lets go and leaves her be for 5-11 s. A bump always gets a look. The body never turns to her.
- Their screen breaks: they look round, then shuffle to another screen; with none left, heads down at their phones.
- They are never enemies and cannot die.

## A crowd you push through (2566)

- She walks in and through: slowed (`GWK.slow`, more in a thick clump), never stopped or moved back. Measured in the alley crowd at a run (6.8 m/s): 5.1 on average, 3.9 at the thickest.
- `gwkPush`: bodies are moved clear of her, off to their side of her line, pass the overlap on to their neighbours, stay out of the walls, and what moved them becomes their speed (so they carry on a step). Then they shuffle back to their spot, facing the screen.
- `gwkReact`: by strength (her speed INTO the body): a brush turns the shoulder, a walk-in is a stumble, over `GWK.big` (7.6 m/s, sprint / skates) a big stagger. By side: face, back, left, right. The hub NPCs' spring lean + their two head-hit clips (12g `hublHit`).

## Real hits (2570)

- `gwkHit(G, dir, k, opt)`: rounds .3-.6, a punch .5-.7, a finisher 1, a blast or slam by its distance (it ripples outward). Each is felt; they add up, and past what that one can take, or on one big one, it goes DOWN. About 3-5 heavy rounds, more of the pistol's.
- They topple three ways: over backwards, plop onto their backside, or on their face (hit from behind). They lie .5-3 s, get up at their own pace, then shuffle back to their spot and their screen. Never hurt.
- A head shot snaps the head, a low one buckles the legs. Lying, it only jiggles and slides.

## Flying bodies (2581)

- `gwkLaunch(G, nx, nz, out, up)`: a real arc (`GWK.g` 16). Colin's Korajin rule: hit in front it faces the blow and flies BACK, hit from behind it flies belly first; then the matching fall and get-up. The head leads along the path, about 4 in 10 of the hard-thrown turn a full somersault.
- **Blast** (`gwkBlast`): everyone within 1.35 R + .7 m is thrown, the closest highest (3-6 m up, 6-11 m out, further if it slides or gets hit again); the ring outside topples or staggers. A grenade in the middle of the alley crowd: 13-17 of 30 in the air.
- **Melee:** the kick, the last of a string and a slide tackle or slam launch along the hit; a punch shoves and spins. Her melee magnet (`melAim`) now takes a slackjaw when no enemy is in reach. At top speed (`GWK.bowl`) she can bowl one over.
- **In the air:** bowls over whoever it hits, bounces off walls, the billboard and the screens, hops once, slides. Any hit pops it back up (a juggle). A thud (3 voices at most) and wet spray in the alley, dust elsewhere.
- No cap on flyers: they are the same 2 draws. The whole crowd's work with 17 in the air: 0.3 ms average, headless.
- Perf DEBUG: SLACKJAWS: THROW THE ONES NEAR HER.

## Pick one up and throw it (2618)

- `src/12z_gawkcarry.js`. Close and facing one: hold the interact (right thumb held still, G, the pad's button; the pickup's gold ring). It hangs limp over her head, its head still turning to the nearest screen. The melee flick or fire throws it, along the flick or the way she faces; hold the interact again to put it down. Guns holstered, no melee / grenade / roll while she carries; 22% slower. Hurt or on a ride, she drops it.
- The throw is `gwkLaunch`: about 7 m, further off a run; it bowls others over, lands, gets up and takes the nearest screen from there.
- None of them can go through the puzzle's door, so none can be shut in or hold it open.
- Perf DEBUG: CARRY SLACKJAWS, SLACKJAW THROW POWER. Reuse: `gkcLift(G)`, `gkcThrow(dx, dz, power)`, `gkcDrop(soft)`.

## Who is standing on this?

`massIn({ x0, x1, z0, z1, y0, y1 }, { air, pad })` -> `{ w, n, by: { gawker, her, prop }, list }`: the one query for anything that weighs or counts bodies (the pressure plate uses it). A slackjaw weighs 1, she 8 (9 with one over her head). Add other things with `MASSQ.push(add => add(kind, x, y, z, weight, ref, inAir))`.

## The rig

- `tools/gwkbake.py` takes the clips off `cybergirl2.glb`, and Colin's six knock clips off Korajin's `models/characters/forged/samurai_game.glb` (pass its path), -> `models/anims/gawker_clips.json` (106 KB: idle, walk, 3 steps, 2 hits, a sit, 2 flying poses, 2 falls, 2 get-ups). `gwkBakeRig` poses them on the body's own skeleton at load, into one float texture per body type (60 x 640). The vertex shader skins each instance from it. The phone idle is made at rows 101-201; the numbers 100 and 101 in the shader only change if the idle's length does.
- **Why an animation texture and not skinned meshes for the nearest few:** a push touches 12 or more bodies at once. Skinned, each is its own draw (+12 or more, and as many again where the alley mirrors them), its own bone upload, about 0.017 ms of mixer and skeleton work headless, and a visible swap when it is promoted. The texture is 2 draws for the whole crowd however many react. All the crowd's own work: 0.3-0.7 ms at 30 bodies headless.
- **His model:** any GLB with Mixamo bone names, `GWK.path` or `JAX.gwk.useModel(url, type)`. Bones are matched by name, fingers and toes fold into the hand and foot, two bones a vertex, the clips are re-posed onto his skeleton, a phone is added to the hand. Tried with the hero's own Mixamo file (cybergirl2.glb, 38 bones): it loads, stands, staggers, falls. Keep it light: every vertex is drawn for every body (30 or more).

## Maybe later (NOT built)

Colin's idea: lure them with screens onto PRESSURE PLATES, as a puzzle. Break the screen they are watching or light another one, and the crowd shuffles to it and weighs down the plate. The walk to another screen after a broken screen is already there; it would need plates that count bodies.

## The crowd pushes back

Running through them costs her speed by how many bellies press on her (`GWK.slow`: 1 about half, 4 about a quarter left), and each one shoves her softly aside (`GWK.nudge`, at most 1.9 m/s). Never a stop, no camera shake. Her shoulder leads, chest turned, her free arm up. A slide or a roll keeps more of its speed. Measured: 5 rows take 2.8 s (open floor .84), slowest 1.7 m/s.

`gwkGlance(p, secs, max)`: up to `max` standing ones within 5 m of a point turn head and shoulders to it, then back to their screen (for things that land near them). Looks only.

## His models (the default since the drooler)

`GWKM` in `src/12z_gawkers.js` lists them, men and women, one line a file: `{ name, splay, mouth, phone }`. Every person is one of them at random (no women yet: the men stand in). BOX is the switch in perf DEBUG (SLACKJAW MODEL, reload), and what you get if a file fails to load.

**A new file:** put his GLB in `models/NPCs/name.glb` (never changed), then `cd tools && npm i`, `node tools/npcpack.mjs name`, and add its line to `GWKM`. The tool writes `models/NPCs/game/`:

- `name.json`: one merged body on the crowd's 20 bones, a NEAR and a FAR (900 triangle) index list sharing the vertices, the rest joints, the mean colour of each part.
- `name.ktx2`: one 1K atlas of all its textures (compressed), edges bled so nothing seams.
  Several meshes with their own UVs are fine: the UVs are cut into islands, triangles hidden inside another mesh are dropped (what is left of an old head), and only what is used is repacked, the face at twice the size (`--face 2`), the back of the head smaller (`--hair .7`).
- `name_mask.ktx2`: which texel is skin, shirt, shorts or accent (cap, pack, straps), found by colour and by where it sits on the body.

**In the game:** still instanced, no skeletons, no mixers: one draw for the near bodies, one for the far ones (past `GWK.lodD` = 10 m), one material, one program. Self-lit with the heroes' own term (SLACKJAW SELF-LIT in perf DEBUG). Tints per person come from `GWKP` through the mask; height .92 to 1.05, belly .93 to 1.1. The lowest point of every pose is measured on the real body at load, so soles and fallen bodies meet the floor. The carry fits itself to the belly's depth.

**Cost, 30 in the alley, KURO, LOW (box people -> the drooler):** her start 135.6k -> 122.2k triangles, 89 -> 89 draws; the plaza 117.2k -> 104.5k, 87 -> 86 draws; in the pack 109.8k -> 100.2k.

**Swapping heads between bodies** would work: head and body are separate meshes on the same skeleton and the neck overlaps by about 20 cm. It needs heads and bodies made to the same neck size and place, and the tool taught to take a body from one file and a head from another; each pair is then its own body type (up to 2 draws).

## Slackjaws in the mart (`src/12z_martjaws.js`)

- Four of them stand at the glowing fridges and stare in, as at a screen (`MWK.spots`: which door, how far from the glass, a step to the side; `MWK.n`: how many, up to 6).
- They are a list of their own: never in the alley's puzzle, never on its plate. They look and behave like the crowd: they look round at her, flinch, stagger, fly and get up, then walk back to their fridge. One that cannot find its way back is put there after 25 s, when she is not looking.
- How: the crowd's code reads `GWK`. `mwkIn(fn)` swaps in the shop's list, meshes and her contact for one call: the tick, and every hit whose point is inside the shop.
- They move with the shop (alley <-> city) and keep running in the city, where the alley's crowd rests (`GWK.tick0` is the tick 12zn does not pause).
- Light: the shop's own light volume, through `gwkMat(..., { lit })`: any other place can give the crowd its light the same way.
- She cannot pick them up (the carry only knows the alley's list).
- Cost: one draw and 3.7k triangles from 4.5 m; the ones nearer than that use the full body (2.5k each) in a second draw.
- Perf DEBUG: MART SLACKJAWS ON / OFF (`jax.martjaws`). Debug: `JAX.martjaws`.

## Not drawn when nobody can see them

- An instanced draw is never culled by the engine, so the crowd cost the same behind her as in front. Now `gwkCull` checks at draw time, for whichever camera draws: nobody of a mesh in view = nothing drawn. `gwkLod` keeps everyone out of view in the light far mesh.
- In the tunnel to the mart: 60 to 71k triangles before, 0 now. `GWK.cull = false` turns it off (`JAX.gwk.GWK`).
- On her way to the mart (the door open for good, she past x -10, nobody of them in view) the alley's crowd is not moved either (`gwkRest`); it goes on the moment one of them could be seen.

## Out of step, and the shuffle (Colin: "they all turn at the exact same time ... they pop up and down")

- **Out of step.** Each person runs their own clock in the shader (.7 to 1.35 x, plus their own phase): breath, sway, idle clip, drool. The "breathing together" was mostly `gwkCut`: every ad cut nudged ALL of them the same way within a tenth of a second (sway correlation .9). Now a few, each late and each its own way (.01).
- **A screen dies:** `gwkNotice` gives each one a delay (near ones first, some very late); one or two of a big crowd never notice until they are bumped (or 50 s pass). Then the head goes, then the shoulders, then (`G.fd` later) the feet shuffle round, at their own speed (`G.tr`).
- **The walk** is authored, on his own bones, at load (`gen` in `gwkBakeRig`; the three walks and the steps back and aside are the `add(...)` lines in `gwkClips`): `shuf0` a waddle, `shuf1` drags the left foot with the arms out, `shuf2` drags the right one. The old one was her run legs, lifted every frame to keep the lowest foot on the floor: the head went 12 cm up and down. Now 1 to 2 cm.
- **Feet stay planted:** a clip covers `L` metres a loop and `gwkBodyStep` turns the loop by the ground really covered.
- Pace: `gwkPace` (about .65 to 1.2 m/s).

## Self-light (Colin: everything has a subtle self-illumination)

- `GWK.self` (1.15; Perf DEBUG: SLACKJAW SELF-LIT) x the heroes' share (`HLU.uHLum`), x the paint, with the dark paint getting more than the light paint (`GWK.uSelfG` .42), so shorts, packs and hair are never crushed to black. The mart's four take half of it (`MWK.selfK`), as the shop is lit.
- Measured in the darkest corner (skin, of 255): 67 before, 89 now, KURO 90; the whole body 30 before, 47 to 52 now.

## Slackjaws at the food pit's TV (`src/12z_pitjaws.js`)

- Five round the TV, backs to the street side, as in his concept (`PJW.spots`, pit metres). Same scheme as the mart's four: `mwkIn(fn, PJW.set)`.
- Light: the pit's own lamps that reach the corner (`PITL`) + the TV's picture (its frame's main colour), day and night from the street.
- Triangles: 559 a person past 8 m (`low` in the packed model, `tools/npclow.mjs`; run it again after `npcpack`), 932 nearer. Hidden when `MK.isFar`.
- Perf DEBUG: FOOD PIT SLACKJAWS ON / OFF. Debug: `JAX.pitjaws`.

## Slackjaws on the tram (`src/12z_tramjaws.js`)

- Four riders on their phones: two on the benches (a seated pose baked with the clips: `GWKSEAT`, `row(..., seat)`; a person with `G.pose` set holds that row), two standing (`TJW.spots`: x, z, facing, seated; the tram's own numbers).
- They live in the tram's FRAME: their places are the car's, the mesh's matrix is `TRM.m`, and for the crowd's brain she and the camera are put into that frame for the call. No ground or wall of the street is asked. A shot or blast is turned into the frame and tested there.
- They lean with the car's speed changes and bends, and give way when she pushes through. At every stop one walks out, looks round and goes back in before the doors shut (`tjwTrip`). Hit, they rock and stagger; they never fall or fly.
- Light: the car's two ceiling tubes. Perf DEBUG: TRAM SLACKJAWS ON / OFF. Debug: `JAX.tramjaws`.

## Cars (`src/12z_jawcars.js`)

- Every ride's own boxes (`carAll` / `carBox`, and the bike) against every slackjaw on the ground: the alley, the mart, the pit. Not the tram's riders.
- Under 4 m/s (`JCR.slow`): it shoulders them aside, they shuffle and go on staring. Faster: they tumble over it, knock over the ones behind, get up and go back to the nearest screen. Never hurt.
- The car: each body takes 4.5 % of its speed (the bike 10 %), a soft dip of the nose, a thud (`sfxMelHit`). No camera shake.
- Perf DEBUG: SLACKJAWS REACT TO CARS ON / OFF. Debug: `JAX.jawcars`.
