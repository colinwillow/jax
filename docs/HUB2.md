# THE NEW HUB (`?sb=hub2`)

One place: the title's own set stands on the old hub's stage. She is chosen there and walks off that same stage into the old hub's hall. The old hub (`?sb=construct`) and the title are untouched.

![today's title beside the new stage](../images/feedback/bigpush/hub2/stage_up.webp)
![the same, sideways](../images/feedback/bigpush/hub2/stage_wide.webp)

Code: `src/12zzzk_hub2.js`. It builds nothing of its own for the look. `CON.h2` (05za) switches the old hub's world to this version, `CHB.keep` (08e) makes the title's set stand in the play world. The first version, a plain metal hall, is gone.

## Order of work
- **A. The stage = the title's set: done.** **C. The hall = the old hub's pieces, calmer: done.** B. The set opens as she walks off: next.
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

## Not done
- B above. Seen from the hall, the set's side walls are two black panels until then, and sideways the camera goes through an arm just after SELECT.
- Draws just after SELECT touch 163 upright (limit 160).
- First picture time; the play buttons still pop in when she leaves the stage; the switch HUB: OLD / NEW; the home portal itself in its bay.
- Not checked: real phone, real gamepad, sound, texture memory (the test warns about it: 134 to 138 textures while choosing).
