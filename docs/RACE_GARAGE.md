# THE RACE GARAGE: from picking to GO in one shot (`?sb=racegarage`)

Colin (Dec 24): the garage is UNDERGROUND. Everybody picks in their own bay, drives out onto a round plate and finds the others there. The plate rises and turns; an iris opens in the ground, the plate comes up through it, the ring opens into the starting row, the cars roll off, the iris shuts "like a puck". The loading hides in it.

![plan](../images/reference/bigpush/racegarage/plan.webp)
![storyboard](../images/reference/bigpush/racegarage/storyboard.webp)

(The plan is cut from the real shapes: `python3 tools/racegarage/plan.py out.webp`, 4 s. The storyboard shows the older idea, a hall ON the track with a big door: only its mood still counts.)

## What is where
| file | what |
|---|---|
| `src/12zzzzz_rgkit.js` | the shapes and how they move, no game in it: `rgBuild(material)`, `rgPose(R, state)` |
| `src/12zzzzz_racegarage.js` | the game: seats, picks, bots, getting in, driving out, the arrival, the camera, input |
| `tools/racegarage/view.mjs` | the shapes without the game in 3 s |
| `tools/racegarage/strip.mjs` | a strip of the sequence from a live page |

## How it goes
1. **PICK**, each in their own bay (`S.ph` 'bay'). NEXT = get in, the door folds up, drive onto the plate, nose in ('in' -> 'on'). CHANGE reverses back in ('back').
2. On the plate you wait, look around (drag / right stick), the others come out of their doors one by one. Everybody 'on' = the arrival starts.
3. **The arrival** is a piece of its own: `RGARR.iris = { end, roll, stops, snd, pose(T) }`. A dropship for the battleground would be another one. (Its camera still lives in `rgCamPose`: move it in when the second one comes.)

| seconds | |
|---|---|
| 0.3 to 3 | the iris slides open: eight wedges, each along its neighbours, so shut has no gap |
| 0.9 to 5.2 | the plate rises 13 m and turns 45 degrees |
| 5.4 to 7.5 | the ring opens at the front into the row |
| 7.6 to 12 | the cars roll to their boxes; the camera stays behind the hole |
| 8.8 to 11.25 | the ring folds back and sinks, the iris shuts, the puck comes up flush; the camera follows over it |

A tap jumps to the next stage.

**OWN BAY / ALL IN THE RING**: test menu (PICKING) and perf VEHICLES (RACE GARAGE). Default OWN BAY.

## Tricks to know
- **The hole in the road**: a disc over it writes "far" into the depth (its test must be ALWAYS: the test takes the depth the shader writes), then the garage is drawn after everything else (every group in it has renderOrder 9). The sea plane lies higher than the hall's floor, so it is hidden while the hole is open.
- Camera under the road = only the garage and the sky are drawn. Above: the hall's walls go, then the hall.
- Needs about 30 m of flat road, 24 m wide (hole 22.8 m).

## Into the race (step 3): no page change
The page is the race's own (`sb=roads&fun=1&race=1&rg=1`, 15j_racemode); its film is replaced by ours.
- The ring's three bots ARE three of its five rivals (`RGBOX`: seat -> box on the grid); the other two wait in the front row.
- While you wait on the plate your pick is put on for real (`rgReal`: hero, then ride). The arrival waits for it.
- When it starts, the real grid is set up unseen (`rgRaceOn`). At the end the real cars take over in one frame (`rgGive`), standing exactly where the copies stood. The hall is freed; the shut iris stays (2 draws).
- The three rivals keep their real faces until they are 60 m off; the race's own driver is one small figure for all.
- The game's camera does not run while `DBG.camHook` is set and needs 1.15 s to come round: so the hook goes at the swap, and only the PICTURE is held and blended (`rgCamGive`).
- The page's own parked buggy stood in the middle of the grid: it is put on the grass.
- AGAIN after the race = the race's own AGAIN (no garage).

Checked: a whole lap by the autopilot after it (`tools/race/lap.sh`), finish, places, 0 errors.
Measured (headless, software drawing): hall built in 180-350 ms, a ring car 100-126 ms, hero + ride put on 58 ms; textures in the scene about 88 MB by counting pixels (138-145 textures). No phone yet.

![to go](../images/feedback/racegarage/3_to_go_sideways.webp)
![to go, upright](../images/feedback/racegarage/3_to_go_upright.webp)

## The show, second pass
- Iris opening: the camera is low behind your car and looks up over it at the blades, goes up through the hole ahead of the plate, then back over the road.
- Waiting on the plate: the view drifts over the others by itself until you touch.
- The shut iris lies 2 cm above the solid road (measured at 24 points; 2 of them, outside the middle, read 21 cm BELOW another surface). So it needs no collider of its own: wheels and grenades rest on the road under it.
- PLAY > RACE on the fun track opens this garage first. Test menu, VEHICLES: "RACE STARTS: IN THE GARAGE / ON THE GRID" (`jax.racegarage`). THE PEAK and CUBE RACE start as before.
- Online: seats, grid boxes and the clock come from 15l_netrace (same four boxes). Not joined yet.

Triangles upright: 125-175k underground, 196-228k on the road (most of it under 217k), about 230k as the camera comes out of the hole (T 3.6). Sideways 226-251k. The budget is 220k.

![the show](../images/feedback/racegarage/4_upright.webp)

## The menu (step 4, `src/12zzzzz_rgmenu.js`)
Five tabs, half see-through over the bay: at the bottom upright, at the right sideways. RIDE and PAINT turn the camera to the car, the hero steps aside.
| tab | what | saved in |
|---|---|---|
| TRACK | fun track, the peak, cube race + EASY / MEDIUM / HARD. Another track is another page: what is picked goes along; only the fun track has the garage | `jax.setup.race` |
| HERO | everybody on the roster | `jax.char` |
| OUTFIT | the hero's other models that have a card; CYAN also 39 ready-made outfits (`OFLOOKS`) on her base body | `jax.var.*`, `jax.outfit.cyanbase` |
| RIDE | 18: hero cars + the fleet | `jax.ride` |
| PAINT | ORIGINAL, 8 ready paint jobs (`HCPLOOK`), two colours. Not the bikes | `jax.paint.car.*` |

- **Nothing made elsewhere is lost**: a paint job or outfit from the paint shop / dressing room is put by the first time something else goes over it (`jax.rg.mine.*`) and stays in the row as MINE.
- The small pictures are photographs of the real models: `tools/racegarage/thumbs.js` (POST to a page of tools/live/page.mjs) -> `images/ui/rg_rides | rg_paints | rg_looks.webp`. A new ride, paint or outfit = take them again; `RGMS.rides` is the order.
- A rival never has your face (`rgFace`): somebody else comes in his car, and his name in the race is changed too.
- Heroes load one after the other: rivals wait while yours loads; the button says LOADING. Your picked hero is kept from the 15 s clean-up (`heroKeep`).
- Pad: d-pad / stick left + right = along the row, up + down or LB + RB = tab, X = the small row, A = NEXT, B = CHANGE. Keys: arrows, X, Enter, Escape.
- After the race GARAGE comes back here.
- The shut iris holds grenades: three real ones thrown on it lie on it (1 cm).

![upright](../images/feedback/racegarage/5_menu_upright.webp)
![sideways](../images/feedback/racegarage/5_menu_sideways.webp)
![the picks, to the grid](../images/feedback/racegarage/5_picks_to_go.webp)

## The track builds itself (`src/12zzzzz_rgtrack.js`)
From the start line on, 45 m of road stand on edge when you come out of the ground: 15 pairs of leaves, 3 m long, half a road wide, hinged at the road's sides like a drawbridge. From 7.9 to 10.9 s (while the cars roll and the iris shuts) they fall shut in pairs, away from you.
- It is the road itself: every triangle of the drawn road, far road, start line and paint there is taken out of its own mesh, turned about its leaf's hinge, and put back at the swap (`rgtOff`). What is driven on never changes. A slope is no problem, a gap or a loop is.
- `RGTK = { from, to }` = pieces of 3 m counted from the garage; `t, step, fall` = the time. It starts behind the front row: those two rivals stand there already.
- The under sides (`rgLeafKit`) are one instanced mesh, only of the leaves still up.
- It is a function of the arrival's clock like the rest: a tap jumps over it. `RGTK.on = 0` = without.
- Anything of ours whose shapes move by themselves must be told to the far cull (`FARCULL.B.set`, 12f_prof), or it vanishes: it is judged by an old box.
- The cars leave their small parts away above the ground, all four now.

![upright](../images/feedback/racegarage/6_track_upright.webp)
![sideways](../images/feedback/racegarage/6_track_sideways.webp)

## The look (step 5, first part: the bay, `src/12zzzzz_rglook.js`)
What the night alley has and the bay had not: one big light that is a thing, a warm lamp against it, a wet floor that shows both.
- **The screen** on the back wall (`RGS`) shows what is being picked: the track with its level, the hero's card, the ride, the paint. A canvas of 768 x 323, painted again only when a pick changes.
- **The wet floor** draws nothing twice: each point of the floor looks up along the mirrored line of sight and finds the screen, the lamp trays or the lamp; the car and the hero stand in the way as dark shapes (two boxes, `uCar`, `uHe`). Puddles are sharp, the rest draws the light out long.
- **The light**: cyan from the screen (it also lights the hero and the car from behind, `RGLT`), warm from the lamp, pink from the left; baked into the corners for walls and things (`RGLB`), worked out per point on the floor.
- **On the walls**: Colin's carved pictures (DECAL place `rgbay`, one draw), cleared when the race starts.
- The bay = 25-27 draws, about 60k triangles (it had 98k).
- Fixed: after the page's first load a car could stand in the bay without its wheels.

![the bay, upright](../images/feedback/racegarage/7_bay_upright.webp)
![the bay, sideways](../images/feedback/racegarage/7_bay_sideways.webp)

## The look (step 5, second part: the hall) and BACK
- **The hall's floor** between plate and walls is the same wet steel (`rghFloorMat`): the two furnaces with their bars and the cyan tubes beside the doors stand in it. **The light** (`RGL`) is orange from the furnaces against cyan at the doors.
- **The shutters over the four doors** carry Colin's carved pictures, one set per crew (`rghArt`, DECAL place `rghall`, one draw), cleared when the race starts.
- **BACK** top left with a small line saying where she is: the shared bar of the rooms (`czBar`, `12zzzc_customize.js`). In the bay it goes to the PLAY page, on the plate back to the bay. Escape and the pad's B call the same.

![the hall, upright](../images/feedback/racegarage/8_hall_upright.webp)
![the hall, sideways](../images/feedback/racegarage/8_hall_sideways.webp)

## Online in the ring (`src/15o_rgonline.js`, `RGO`)
Address: `sb=roads&fun=1&rg=1&race=1&online=1&lvl=medium` (open race) or `&match=FABC&mode=race[&host=1]` (friends). The menu's own way there: `rcoUrl` in `15o_raceonline.js` still takes `&rg=1` out; that is the switch.
- **One event, `rg`** (every change, else every 2.5 s): `h` hero, `r` ride, `l` stands on the plate; then also `rr` = `rideRec()`, `ho` = `heroRec()`. In: `rgoHear` checks it, `rgoSeats` hands it to `rgPick`, the same door the rivals use.
- **Seats**: a seat of the race takes the ring place of the rival whose box it is (`RGO.map`), the same on all phones; she herself is always the third, so whoever has that box stands in hers. A rival whose place is wanted drives back into its bay first.
- **The moment**: on the plate = `nrcPlate(true)`, and 15o's waiting card (who is in, seconds, START, INVITE, ALONE, LEAVE) opens over the ring. The host's `NRC.S.plate` starts all rings (`RG.gate`); the film then runs on the host's clock, a slow phone leaves pictures out. Then everybody is in the box and 15l goes on: grid, 3 2 1, GO.
- **Who dawdles**: in an open race the others' waiting shows as THEY WAIT FOR YOU with 30 s, then the pick counts as made; the host counts without a silent one after 60 s. Among friends START decides.
- **No ring**: she comes while a race runs, or to a rematch = straight to the waiting card. No server in 12 s = the rivals' race in the same garage.
- `NCR.hide` is 1 while the ring runs; the race's clock runs from the first second (`frcTick` with `RCM.st` 'wait').
- Test: `ROOM=- node tools/netplay.mjs <dir> 2 '<query>'`.

![online: the plate, up, the row, the grid, GO](../images/feedback/racegarage/9_online_upright.webp)

## Not there yet
- The plate itself is still matt (no reflection).
- Your car can be the same model as a rival's (his own art, his own driver).
- Only CYAN has clothes; colour skins of other heroes, stickers and single car pieces are only in the workshop (`?sb=garage`).
- 8 players (a second plate); a ring for a rematch online (it uses the waiting card); the garage under THE PEAK and other tracks.

## Handover (Dec 24)
All steps are on main: grey, joined to the race, menu, the track building itself, the look, online in the ring. ARRIVE stays a replaceable piece (`RGARR`).
- **Open for whoever goes on:** the menu's ONLINE and FRIENDS open the garage once `rcoUrl` (15o_raceonline) keeps `&rg=1`.
- **Checked, all headless:** solo to GO (own bay; ALL IN THE RING up to the grid); online with two and with three browsers against our real server code, also with 150 ms and 3 % loss, the host leaving in the middle of the ring, a friends' room, off the plate and on again, back during a race, no server.
- **Never checked:** a real phone (above all the speed of the wet floors, memory, the longest frame), sound by ear, pad and keys in the menu, bikes through to GO, a car with a real workshop paint job, picking another track, four people online, online sideways, a whole lap after the garage.
- **Traps:** things of ours that move need a row in `FARCULL.B`, else they vanish. `tools/netplay.mjs` runs until it is killed: two on one folder steal each other's commands. This machine draws 3 to 6 frames a second, so films take three times as long here.
