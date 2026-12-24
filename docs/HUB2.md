# THE NEW HUB (`?sb=hub2`)

One place: the title's own set stands on the old hub's stage. She is chosen there and walks off that same stage into the old hub's hall. The old hub (`?sb=construct`) and the title are untouched.

![today's title beside the new stage](../images/feedback/bigpush/hub2/stage_up.webp)
![the same, sideways](../images/feedback/bigpush/hub2/stage_wide.webp)

Code: `src/12zzzk_hub2.js`. It builds nothing of its own for the look. `CON.h2` (05za) switches the old hub's world to this version, `CHB.keep` (08e) makes the title's set stand in the play world. The first version, a plain metal hall, is gone from the game; `src/inside/hub2.js` stays only until its table and plates have moved over.

## Order of work
- **A. The stage = the title's set: done.** C. The hall = the old hub's pieces, calmer: next. B. The set opens as she walks off: after that.
- **Until C is done the hall behind it is the whole old hub**, 280k to 390k triangles, over the limit. The garage room and the six plates are not in this version yet.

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
| Piece | Where in the code | In the new hall (step C) |
|---|---|---|
| Curved walls of shelves and lit frames | 05za `conLayWalls`, `conLayBlocks` | to do |
| Hero murals, screens on the walls | 05za `conHubScreens`, 05zd | to do, fewer |
| Jump gate, its rings, sign, lamps, powering up | 05za `conGateBuild`, 05zf, 05zg | to do |
| Middle platform with its iris | 05za `conPadsBuild`, `conDestBuild` | to do: becomes the table |
| Pads that lock a destination | 05za `conArm` | to do: the six plates |
| Rafters, turning ring overhead | 05zb | to do |
| Pools of light in the dark | 05za `conPools`, 05zc | to do |
| Backdrops behind the gate | 05zd | to do |
| Districts, stations, plaques, loose cubes | 05za | to do, thinned |
| Screen den around the stage | 05za `conBackdropDen`, `conSetSides` | no: the title's set stands there now |

## Measured (software rendering, LOW; compare the numbers with each other, not with a phone)
| | Today's title | New stage |
|---|---|---|
| Upright, draws / triangles | 89 to 145 / 121k | 78 to 123 / 107k to 131k |
| Wide, draws / triangles | 96 to 160 / 127k | 73 to 77 / 111k to 123k |

While she is chosen the hall behind the set is not drawn: the set's back wall covers it.

## Two traps
- A dance is fitted to a hero with directions read in the world. Built on a hero who faces the gate, every limb is turned. `danceActBuild` is wrapped at the end of 12zzzk.
- The title turns the set with its slowly swaying camera. The new hub's camera stands still, so the set must too (08e, `CHB.keep`).

## Not done
- C and B above; the garage, the six plates and the HOME PORTAL's 6 m in this version; first picture time; the play buttons still pop in when she leaves the stage; the switch HUB: OLD / NEW.
- Not checked: real phone, real gamepad, sound, texture memory (the test warns about it: 134 to 138 textures while choosing).
