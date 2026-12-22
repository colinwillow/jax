# The gawkers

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
- Three falls: from the front it plops onto its backside; a big one from the front can flip it over onto its belly (the Mixamo knockdown); from behind it drops on its face. It lies .5-3 s, gets up at its own pace, then shuffles back to its spot and its screen. Never hurt.
- A head shot snaps the head, a low one buckles the legs. Lying, it only jiggles and slides.
- Perf DEBUG: GAWKERS: KNOCK DOWN THE ONES NEAR HER.

## The rig

- `tools/gwkbake.py` takes the clips off `cybergirl2.glb` -> `models/anims/gawker_clips.json` (83 KB: idle, walk, 3 steps, 2 hits, the fall, 2 get-ups). `gwkBakeRig` poses them on the body's own skeleton at load, into one float texture per body type (60 x 512). The vertex shader skins each instance from it. The row counts 100 / 381 are written into the shader: change them there if the idle or the set changes.
- **Why an animation texture and not skinned meshes for the nearest few:** a push touches 12 or more bodies at once. Skinned, each is its own draw (+12 or more, and as many again where the alley mirrors them), its own bone upload, about 0.017 ms of mixer and skeleton work headless, and a visible swap when it is promoted. The texture is 2 draws for the whole crowd however many react. All the crowd's own work: 0.3-0.7 ms at 30 bodies headless.
- **His model:** any GLB with Mixamo bone names, `GWK.path` or `JAX.gwk.useModel(url, type)`. Bones are matched by name, fingers and toes fold into the hand and foot, two bones a vertex, the clips are re-posed onto his skeleton, a phone is added to the hand. Tried with the hero's own Mixamo file (cybergirl2.glb, 38 bones): it loads, stands, staggers, falls. Keep it light: every vertex is drawn for every body (30 or more).

## Maybe later (NOT built)

Colin's idea: lure them with screens onto PRESSURE PLATES, as a puzzle. Break the screen they are watching or light another one, and the crowd shuffles to it and weighs down the plate. The walk to another screen after a broken screen is already there; it would need plates that count bodies.
