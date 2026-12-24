# THE NEW HUB (`?sb=hub2`)

One place: the title's own set stands on the old hub's stage. She is chosen there and walks off that same stage into the old hub's hall. The old hub (`?sb=construct`) and the title are untouched.

![today's title beside the new stage](../images/feedback/bigpush/hub2/stage_up.webp)
![the same, sideways](../images/feedback/bigpush/hub2/stage_wide.webp)

Code: `src/12zzzk_hub2.js`. It builds nothing of its own for the look. `CON.h2` (05za) switches the old hub's world to this version, `CHB.keep` (08e) makes the title's set stand in the play world. The first version, a plain metal hall, is gone.

## HANDOVER (Dec 24, build 3199: work stopped here)

Stopped on request, because racing online comes first and the hub may become an open square in the city (`docs/PLAZA.md`). Everything is on main. The old hub is still the default; this one is reached by its card in PLAY > JUST ADDED or with HUB: NEW.

State of the last run (3199, upright, LOW, software, there and back): no errors; at most 184 draws and 249k triangles, so **still over the limit** of 160 / 220k; biggest camera step 0.15 m; cover gone after 47.3 s in this one run (39.8 to 51.2 s over all runs, the title 40.8 and 44.1). SELECT pressed before the play kit is warm (about 70 s in software) can still compile a few shaders during the walk (30 there and back in this run); with everything warmed it was none.

If someone goes on: 1. the budget (hide what is behind the wall until it shows, the hall's far half later), 2. the ride beside her (`cyrStand`), 3. the "Not done" list.

### How a set opens without loading (for any other set, e.g. the race garage)

The trick: there is never a second scene or page. The room behind already stands in place, warmed but not drawn, and the wall that hides it is the thing that moves.

1. **One world, one camera.** Build the set INSIDE the place it opens into, at its real spot. Turn it so the way out leads straight away from the menu camera: then the camera only has to follow, with no cut and no swing.
2. **Draw the set only.** While the wall is shut, what is behind it is `visible = false` (`h2Cull`; here until 0.28 s into the opening). This is what keeps the menu cheap.
3. **Keep the hidden part out of the loader, warm it afterwards.** `h2Ex()` lists the objects the loader must skip (`placeEx` in 10_update, also 12zzzz). After the cover is gone `h2Warm()` does the work in small slices, one per frame: upload each texture (`renderer.initTexture`), compile one object per material (`wuPathCompile`), wait until the shaders are linked, then draw three objects at a time into a 4x4 target on a spare layer (29). That last draw matters: without it the first real frame still stalls.
   - **Never hide or add a lamp with it.** A different number of lamps rebuilds every shader. `h2Lit` keeps anything with a lamp in the scene all the time.
   - An instanced mesh with count 0 needs count 1 for its warm-up draw.
4. **Do not go before it is ready.** `h2Select` remembers an early press (`H2.want`) and goes by itself when `H2.ready` is set. The warm-up pauses while she walks.
5. **Cut the wall, do not fade it.** `h2Book(root)` makes two hinge groups; `h2Leaf(root, mesh, mode)` cuts a mesh's triangles down the middle into them and leaves the rest behind. The leaves keep the SAME materials, so nothing new is compiled. Loose pieces go whole to their side, only wide ones are cut. Modes: `'wall'` (cut the shell at both hinges), `'hang'` (hanging things, reeled up), `'tv'` (everything), none (only what stands behind the line `H2B.back`).
6. **One clock drives it all.** `H2.op` runs 0 to `H2B.dur` and back (`h2BookTick`): leaves, screens, arms, cables, light. Because every part is a function of that number, closing is the same thing backwards. Set the numbers in `H2B`: hinge x and z, angle, time.
7. **Afterwards**: add colliders for the open leaves; set `noInkMask` on see-through things in the hidden room and let its never-cull pieces cull (`h2NoMask`), or the opening costs far more than the sum of both rooms.

A garage door that rolls up or a wall that slides needs only 1 to 4, 6 and 7; step 5 is for splitting a finished set down the middle. The functions read this hub's own names (`CONTS.root`, `CON.sc`, `WAKE`), so copy the method and `h2WarmL`, do not call `h2Book` from outside.

Check it with `tools/hub2walk.mjs`: it steps the clock, saves a strip of pictures and prints draws, triangles, camera steps and what was compiled on the way.

## Order of work
- **A. The stage = the title's set: done.** **C. The hall = the old hub's pieces, calmer: done.** **B. The set opens as she walks off: done** (below).
- Pairs, old hub first, new hall under it or beside it, same cameras: `images/feedback/bigpush/hub2/hall_wide.webp`, `hall_up.webp`. The table with a place chosen, the garage, the bay: `hall_uses.webp`.

## Every piece of the title's set
| Piece | Where in the code | On the new stage |
|---|---|---|
| Round deck, pink rim, machinery, frames | 08e `chbBuild`, layer set | yes, the same mesh |
| Glass, wall panels, back wall, floor | 08e, glass / back | yes |
| Big lamp ring overhead and its light column | 08e, beam | yes |
| Hanging hoses and cables | 08e, cables / dress | yes |
| Chains, sparks, small signs, holograms | 08e, chains / sparks / decals / holo | yes |
| Name card in its holder | 08e, card (`CHNC`) | yes |
| Four robot arms and their hoses | 05r `armChamberTick` | yes, the same arms, still working around her |
| Iris in the deck | 05r | yes |
| TVs and leaning screens | 08h `wakeTick` | yes |
| Glowing sigil under her feet | 08g `sigFloorTick` | yes |
| Dark haze behind her, light pool at her feet | 08 `selSpotTick` | yes |
| Logo, in the picture | 08 `tlogoTick` | yes |
| Little flying robot | 08 `tbotTick` | yes; its eye lamp is replaced by a self-lit skin, because one more lamp rebuilds every shader |
| Her dance, gun on the shoulder, change-over in particles | 08 `heroTitleMode` | yes |
| Studio lights, reflections, grade | 10 / 08 `tqStudio` | yes, the title's numbers, fading to the hall's as she leaves |
| Camera, lens, framing | 10, `SELW` | yes, upright and wide |
| CHOOSE YOUR BADDIE, arrows, SELECT, skin chevrons | 08 `flowUi`, `selWideApply` | yes, the title's own buttons; on SELECT they slide off the edges |
| Story / online / options after SELECT | 08 `rmenu` | no: SELECT walks her into the hall |

## Every piece of the old hub
| Piece | Where in the code | In the new hall |
|---|---|---|
| Curved walls | 05za `conWallArc` | same curve and galleries; one tall light every fourth panel instead of one or two on each |
| Lit rooms and screens on the walls | 05zd | middle gallery only, every other stretch; above both side doors; a wall of screens above the stage |
| Eight tall lit pillars | 05zd `pyl` | six; the two behind the stage are out |
| Hero murals | 05za `conMuralSlots` | six, three each side of the gate; the rest are out |
| Jump gate, sign, rings, lamps, big screen, powering up | 05za, 05zf, 05zg | all |
| Middle platform with its iris | 05za `conCoreBuild` | all: this is the table, the place rises out of it as a hologram |
| Pads, each with its screen and hatch | 05za `conPadsBuild`, `conStationBuild` | six plates, three each side, both doors left clear. Their screens show the place from the start (the old ones are a flat colour until she is near) |
| Rafters, turning ring, light shafts, sparks | 05zb, 05zc | all |
| Food stall and gun shop beside the stage | 05za `conDistricts` | all |
| Tiled disc on the floor | 05za `conSigilBase` | out: the dark circuit floor under it shows |
| White brick stacks, floor blocks, upper billboards | 05za | out |
| Garage behind the stage | 05za, a picture wall | east door: the real garage room (12zzzd), she walks in; its car did not show in my picture yet |
| West room | 05za | an empty bay 6 m wide, kept for the home portal |
| Screen den around the stage | 05za `conBackdropDen`, `conSetSides` | no: the title's set stands there |

## Measured (software rendering, LOW; compare the numbers with each other, not with a phone)
| | Today's title | New stage |
|---|---|---|
| Upright, draws / triangles | 89 to 145 / 121k | 78 to 123 / 107k to 131k |
| Wide, draws / triangles | 96 to 160 / 127k | 73 to 77 / 111k to 123k |

While she is chosen the hall behind the set is not drawn: the set's back wall covers it.

| | Old hub | New hall |
|---|---|---|
| Upright: gate / side / stage, triangles | 342k / 334k / 402k | 174k / 125k / 216k |
| Upright: the same, draws | 141 / 136 / 139 | 136 / 96 / 122 |
| Wide: gate / side / stage, triangles | 399k / 413k / 440k | 188k / 205k / 235k |
| Upright: a place chosen on the table | not measured | 116 / 188k to 201k |
| Upright: just after SELECT | not measured | 138 to 163 / 214k to 219k |

How the weight went: the wall is cut into eight slices so what is behind the camera is not drawn (`h2Slice`), the set, arms and garage are skipped when out of the picture (`h2Cull`), the hatches have simpler blades (`irisHatch({ lo })` in kit.js, only used here), plain boxes in the wall.

## Two traps
- A dance is fitted to a hero with directions read in the world. Built on a hero who faces the gate, every limb is turned. `danceActBuild` is wrapped at the end of 12zzzk.
- The title turns the set with its slowly swaying camera. The new hub's camera stands still, so the set must too (08e, `CHB.keep`).

## The walk-off (step B)
- The stage is turned so its front looks AWAY from the gate. SELECT sends her away from the title's camera, through her own back wall and on to the gate; the camera only follows, it never swings round.
- **The book** (`h2Book`, `h2BookTick` in 12zzzk): everything behind her is cut down the middle into two leaves, hinged at the outer edges, 172 degrees in 1.9 s. The TVs click on and the arms fold up with the title's own wake (08h), run from this clock. The hanging cables reel up; the tube of light on the deck goes out before the camera passes through it. Open, the leaves are two walls of live screens facing the hall. Stepping back on runs it all backwards.
- The play buttons slide in from the nearest screen edge (`h2HudIn`).
- Pictures: `images/feedback/bigpush/hub2/walk_wide.webp`, `walk_up.webp`, `back_wide.webp` (stepping back on), `open_from_hall.webp`.
- Measured with `tools/hub2walk.mjs` (`WIDE=1`, `BACK=1`): it stops the game's clock and steps it 1/30 s at a time, so the strip shows every stage. Its frame times are therefore NOT a longest frame for a real machine.
- Upright: 113 to 150 draws from SELECT to the hall, two frames of 174 as the wall parts; 183k to 245k triangles (limit 220k); standing in the hall 114 to 126 draws, 200k. Sideways: 123 to 173 draws, 203k to 278k. Biggest camera step 0.15 m a frame, no jump at the hand-over.
- What made it cheaper: hall parts flagged never-cull now cull; arms, card and iris are culled one by one; the hall's signs and lamps left the ink-mask pass; the people in the hall throw no shadow; the hall is not drawn until the wall has parted.

## First picture
- Software test, upright, LOW, cover gone: the title 40.8 and 44.1 s, the new hub 39.8 and 40.3 s (it was 49.7). Runs of the same build differ by about 3 s, so read it as "no later than the title".
- How: `NOTITLE` pages (10_update) load no enemies, skip the second (canvas) set of shaders, and `placeEx` leaves the hall and the hidden play kit out of the loader. `h2Warm` makes them while she is being chosen: hall first, then the kit, paused while she walks off; longest slice 57 ms in software. SELECT pressed too early is remembered and goes when the hall is ready (17 s after the cover in software).
- With everything warmed, nothing is compiled on the walk-off and back (284 programs before and after).

## Not done
- Triangles pass 220k on some frames of the walk-off, draws 160 on two.
- From the side the open leaves' backs are dark panels with small lights.
- CUSTOMIZE without a page change; the fighting HUD hidden until she takes a weapon out; the home portal itself in its bay (the west bay is empty); the garage's car was never seen in a picture.
- Not checked: real phone, real gamepad, sound, a real longest frame, texture memory (143 to 150 textures).

## Finding it, and her gear (Dec 24)

- **PLAY > JUST ADDED > THE NEW HUB** (`images/modes/hub2.webp`, a frame of the walk). Perf TITLE: **HUB: OLD / NEW** (`jax.hub`, OLD by default): NEW sends JACK IN, THE HUB card and every BACK TO HUB to `?sb=hub2&go=1` (`HUBSEL.url`, 05za). The ride step stays on the title; the ride picked there will come along through `cyrStand(p, yaw)` (15g_ridepick, on main since 3190; nothing here calls it yet, and it was never tried in hub2. `p` = a Vector3 on the floor; call it at run time once the hall is built; it needs `VEH.on`, and a fleet car can wait up to about 15 s for the car-break part).
- **Nothing pops onto her.** Walking off, the pack comes down out of the rig and lands on her back, the folded skates roll after her from the back of the stage, reach her heels and fold out (`h2GearTick`, `h2GearPose`, the `jbPose` wrap; clock `H2.gk`). Stepping back on runs it the other way.
- The "reading '0'" error blamed on the old hub was **not in the game**: it came from a camera line in a private test script (`JAX.camHook` called before the page had a camera list).
- `tools/hub2walk.mjs` no longer waits for the whole play kit; `ALL=1` does.
