# The garage room (`?sb=garage`)

Her workshop. CUSTOMIZE opens it; the old wardrobe (`?sb=dressup`) and paint shop (`?sb=paintshop`) still work alone. Reference: `images/reference/bigpush/garage/garage.webp`. Frames: `images/feedback/bigpush/garage/`.
Links: `?sb=garage&kind=cloth|suit|fx|gun|car|bot` opens at a station. DEV: CHARACTERS, THE GARAGE.

## One room, six stations
| station | what is there | panel |
|---|---|---|
| OUTFIT | her on the round lift, two robot arms, the rail, the window onto the city, her car up behind her, her armour hanging in the tall frame | the wardrobe |
| ARMOUR | the same place, the suit on her (its frame is empty then) | paint shop, her suit |
| FX | her on the lift, or the car, or a gun on its stand: whatever the move needs | own panel: ten moves, ten drawings |
| GUNS | the peg wall with the real guns, the chosen one on a stand | paint shop, guns |
| CAR | the car on its own lift | paint shop, cars, plus PARTS |
| ROBOTS | charging pad and bench: every machine she has (each row of `HBKIND`, 17 now) in her paint, four at a time | paint shop, one player style for all |

The camera glides (.72 s). It never cuts. On an upright phone she fills the space over the panel; sideways and on a desktop the panel is on the right.

## Files
| file | what |
|---|---|
| `src/12zzzd_garageroom.js` | the place and its small building kit `grk()` (merged meshes on `textures/garage/atlas.webp`, light baked in the vertices) |
| `src/12zzze_garage.js` | `GRG`: camera, stations (`GRGST`), the arms, the bored robot, the hanging armour |
| `src/12zzzf_garagebots.js` | the ROBOTS station |
| `src/12zzzg_garageshow.js` | the show while something changes |
| `src/12zzzh_garageloads.js` | the three looks |
| `src/12zzzd_carparts.js` | car parts: data, shapes, the PARTS tab. Works in the whole game |
| `src/12zzzi_garagefx.js` | the FX station |
| `tools/garage/carve.py` | lays the carved street art over the shutter and the posters, packs the carved sticker sheet and the FX pictures |
| `src/12zzzi_garagerail.js` | her real clothes on the rail |
| `src/12zzzj_carnet.js` | other players' hero cars, with parts and paint |
| `src/12zzzi_garagepieces.js` | showroom rows: `bored-robot`, `car-parts-1` to `3` |

The wardrobe and the paint shop are hosted: `DRS.free`, `PS.garage`, `PS.off` / `DRS.off` say who has the screen. `node tools/garage/view.mjs shots.json out.png` draws the room alone, without the game, in seconds.

## FX: how her moves are drawn
![FX](../images/feedback/bigpush/garage/garage2.webp)
Pick a move (or EVERYTHING), pick a drawing: her own, the eight styles of `docs/FX_STYLES.md`, PLASMA (the old one). ON EVERY MOVE copies the lit one to all ten, RANDOM mixes. She does the move at once, on a loop, through the game's own calls, so the preview is what the game draws. CAR BOOST and TYRES play on the car, GUNFIRE on the gun stand. The three looks keep the choice too. It is saved on the device only (`jax.fxseq`): other players do not see it yet.
- `GRG.fxOn` = this panel is shown; `GRG.at` stays `cloth`, `car` or `gun`, the view under it. A new move: a row in `GRFSL`, its view in `grfView`, its play in `grfPlay` (once) or `grfHold` (all the time).
- Her strikes load when FX opens (`heroClipsFull`); until then MELEE shows the drawing alone.

## Online: other players see the car
![Rail, stickers, wreck, and the car on another player's screen](../images/feedback/bigpush/garage/garage3.webp)
Until build 3045 no other player saw a hero car at all, only bikes. Now each state carries where the car is and if it is out, folded or blown up (`hc`), and every 15th state or on a change what it is made of (`hl`: car, parts, paint). On the other phone it is a standing showroom car (`vshCar`) that unfolds, folds and flies apart by itself. At most 2 on LOW, 6 otherwise. Perf VEHICLES: OTHERS' CARS.
- Everything received goes through the same cleaners as a saved look.
- Check: `node tools/carnet.mjs outdir` (two players, local relay, about 5 minutes).
- Not in it: hits on another player's car, single pieces coming off before the blow-up, FX choices, engine sound. Not tried over the real relay or on phones.

## Walls and panels
- **The rail** holds nine of her real pieces in the paint of her ready-made looks (`GRHL`: look, slot), arms turned down, one draw, about 40k triangles with ink. What she wears is off its hanger. The drawn garment (`grpCloth`) is only what the robot brings her.
- **No crowns, robot portraits or word stickers:** `carve.py` (`SWAP`) makes the TAGS sheet, same ids (first versions in `images/reference/bigpush/garage/stickers_*_old.webp`), and makes prints 16 to 35. The other five sheets were painted new in the carved style on Dec 24 (same ids and names): `images/reference/clothes/stickers`, then `make.py stickers`, `carve.py`, `make.py thumbs`; the edge bleed is in `tools/paintshop/bleed.py`.
- After `make.py stickers`: run `carve.py`, then `make.py thumbs`.
- The shutter's mural, the poster tiles and the sticker sheet CARVED (`carved.0` to `carved.15`, first in the shelf, old ids unchanged) are Colin's carved style (`docs/PAINTED_STYLE.md`). The room's first paintings are kept as `images/reference/bigpush/garage/*_old.webp`; `carve.py` starts from them.
- All three panels wear the kit's painted frame, the name bar and the look chips its plate (`docs/UI_KIT.md`).

## The show
Every change has one, all under .8 s: an arm brings clothes from the rail, the robot lifts a shoebox, the arms close the armour, spray in the new colour, slap on a sticker, reach in for a car part. Two taps within .45 s = no show. The change itself is saved at once, whatever the show does; clothes wait for the arm for .9 s at most. Perf row GARAGE SHOW (`jax.garageshow`) turns it off.

## Three looks
Chips 1 2 3 at the top: clothes, armour, guns, both cars with their parts, robots. The lit one saves itself. 2 and 3 start with ready-made looks. Stored in `jax.garage.looks`.

## Controls
| | touch, mouse | keys | pad |
|---|---|---|---|
| look 1 2 3 | tap | 1 2 3 | LT RT |
| tab | tap | Q E | LB RB |
| button to button | | arrows, Enter | D-pad or left stick, A |
| turn | drag | | right stick |

## Car parts
One row in `CARPARTS`: `id: { slot, name, mk(mount) }`, or `wheel(kit, R, halfWidth)` for wheels. Slots: antenna, front, rear, wheels, roof; three each, on Cyan's and Kuro's car. `CARMNT` holds each slot's place per car: a third car needs one line there. `mk` returns parts of the hero car's own kit (`hcP`), so they fold, break off and take paint like the car's own, with no extra draw. A part never changes the collider or the driving. Saved per car in `jax.car.parts.<car>`. The whip bends with the driving (`crpSway`).
`JAX.carParts.set('cyan', 'front', 'bite')`, `null` = off. For loot: read `CARPARTS`, call `carpSet(car, slot, id)`.

## Measured (headless, LOW, 390 x 844)
Budget: 160 draws, 220k triangles.
| station | draws | triangles |
|---|---|---|
| OUTFIT | 91 to 110 | 119k to 149k |
| ARMOUR | 77 to 80 | 80k to 95k |
| GUNS | 62 to 91 | 88k to 100k |
| CAR | 69 to 92 | 85k to 99k |
| ROBOTS | 56 to 80 | 93k to 115k |
| FX | 72 to 119 | 75k to 180k |

## Traps
- Her suit's new colour asks for her clothes again with the look she had; in the garage `ofPut` always takes the newest look (`DRS.look`).
- The paint shop's functions sit in a block: from other files use `JAX.paintShop.*`.
- What the camera stands behind is hidden per station (`grgCam`): the left wall, the rail, the car from GUNS.
- The city 120 m under the floor is not drawn while she is in here (`grgOut`): it cost about 120k triangles.
- A new clothes slot needs no work here: it comes in a box (`GRSW`), a picture (docs/OUTFITS.md, the wardrobe's panel) and a row in `DRSROW` + `DRSGRP`.

## Open
- FX: Kuro's car, a real pad, and the frame rate with several styles loaded are unchecked. The car's own flames are small in the BOOST view.
- Never run on a real iPhone: the first visit to a station, the 1024 px paint pictures and the frame rate are unmeasured.
- Parts break off with both cars (`tools/carbreak.mjs <out> mine`, with `jax.car.parts.<car>` set).
- Parts are not loot yet. CONSTRUCT's GARAGE pad does not lead here yet.
