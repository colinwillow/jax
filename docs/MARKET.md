# THE FOOD PIT (`src/12zc_market.js`, `?sb=street`)
The city's second hero section. LEAD: `images/reference/courtyard/courtyard_hero_colin.webp`. Status: BLOCKOUT (plain volumes in the street's night material), the puzzle works start to finish.

Where: inside + under the first Flyover's hairpin, plan metres x -74.5 to 4, z 60 to 109 (`JAX.market.go()`, perf VEHICLES/ROADS: GO TO THE FOOD PIT). Always RD.O + plan metres.

Plan: the view runs EAST. Stairs under the first deck (x -67 to -57) > three channels > the tree (-40, 89) > the freeway wall with the ads > the tower on the skyline. Left (north) the noodle bar, balcony 3.4 m, terrace 6.75 m. Right (south) the pump plate (-44.6, 98.7), the TV wall. Car ramp x -26 to 2, z 91.6 to 98.4.

Ground: `MK.R` = the pit's rectangles + heights, asked by `rdTerrAt` / `rdGroundAt`; the yard quads over it are cut in `stQ` and drawn again round the edge.

## Wake the tree
| pipe | broken how | fix | grows |
|---|---|---|---|
| middle | runs already: the example | - | the south half is in leaf |
| left | a joint of the overhead pipe is out of line | 3 hits of any kind on its red valve at chest height, it locks | bough: terrace to the fork (8 m) |
| right | the pump plate is up | park any car on it (on foot it only gives a little) | bough: the south wall to the fork |
| both | | | the crown: fork to the freeway deck |
Any order, never undone. On foot on the plate 2 s with every car over 60 m away: the wagon is brought to the ramp's foot.

`zcBuild(G)` is a generator, run in slices right after `stfBuild`. Live pieces: `mkLive` (own small mesh; `grow` swells it out along its middle line, on the CPU, only while it grows).
Debug: `JAX.market` { MK, go, hit, car, bullet, me, put }. Pictures: `tools/stcam.mjs`.

Far: past 60 m (`MK.farD`) only the mesh's first quads are drawn, 2k of 7.4k tris (`mkFar`: ground, biggest faces, lights). The mesh keeps the name 'food pit': the puddles' mirror leaves it out by that name (12z_street).

## The look (src/12zc_pitlook.js)
One material, one program (`pitMat`), no lights in play: each corner carries baked night light (`PITL`) and how much sky it sees. The wet floor mirrors a fixed list of glowing rectangles (`PITR`). Day, evening, night and dream come from the street's shared uniforms (`ST.U`), never a private flag.
Step 1 (done): tree, water, wet floor, rust, moss. Step 2: noodle bar, steam, robot cook, balconies, awnings, walls. Step 3: ads, vending machine, slackjaws at the TV, tables, cones, bags, smiley.
The far version (4.4k tris) is used from the street past 36 m, and past 60 m from inside the pit.
Step 2 (done, src/12zc_robocook.js): fat trunk + `PITROOT` roots, the noodle bar, balcony, rusty walls, Colin's ads as flipbooks (`PITAD`: slot > ad, from the alley's ads_atlas) and the bored robot cook (`roboCook` body, `roboHead` its own small mesh; same pose + pink ear cups as the mart's clerk, 12zmb_clerk). Keep solid boxes out of the car's lane z 94.4-97 between the ramp and the plate.
Step 3 (done but for the crowd, src/12zc_pitprops.js): vending machine lifted by the roots, chairs, tables, cones, bags, tins, sprayed smiley, locked balcony door (12xi_doors). Boards: `pitBoard`. The noodle bar's tiny parts sit at the END of the mesh (`MK.tail`) and are drawn only when the camera is within 17 m of the bar.
Right half: `MK.tv` places the crowd's TV (`pitTV`); its slackjaws (12z_pitjaws) stand west of the plate, x -52.5 to -49.5, z 98 to 101.5: keep that free of solid boxes. Crates to the balcony stand at its west end (1.3, 2.4, 3.4 m); the door upstairs is a `lockedDoor`. The mesh ends in two tails of small things: round the tree (`MK.tailE`, camera within 14.5 m of it), then the noodle bar (`MK.tail`, within 14.5 m of the bar; that also draws the first).

## The left pipe's valve (added because the joint overhead could not be hit from the ground)
The joint has a solid box round it (`MK.jb`), so the aim's line of sight (`losClear`) counts it as hidden: her gun never lifts to it from the floor. Not fixed; instead a shaft comes down from its hub at `MK.vl` (-47.9, 81) with a red wheel at chest height, facing the stairs (live piece 'valve', one draw, hidden when far).
Any hit counts, on the valve or up on the joint: bullet, kick / blade, slam within 2.6 m, blast within 3 m (3.4 m at the joint). Three hits, as before.
Played start to end with real key + mouse events: stairs > kick, slam, shot on the valve > left bough > the wagon parked in the street at (-59, 120) > ramp > plate > right bough > crown > out. Not played: walking up the grown boughs, a grenade or rocket on the valve, the phone.
The wagon is only BROUGHT to the ramp when every car is over 60 m away; normally the parked one is nearer, and she has to fetch it.
