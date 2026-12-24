# THE WORLD: every place we build is a place you can drive to

Colin, Dec 24: *"everything exists in one area, meaning in free roam... all of the places we develop, they'll be literal places on the map, and you can actually drive to them. Nothing's necessarily going on. Maybe there are two AI racing around the track. Then you can go talk to somebody, they'll say one little thing and give you an option to start a race... making sure everything loads as you're driving there."*

**Where it stands:** step 1, the map, is drawn. Step 2, the proof, drives: `?sb=world` (DEV PLACES, MODES, THE WORLD) = city, tunnel, country road, fun track and back, no loading screen (section 3).

**Colin picked THE BAY** (Dec 24).

## 1. The map (two ways; THE BAY is the one)
Pictures, made for a phone: `images/feedback/world/map_bay.webp`, `map_star.webp`. Drawn by `node tools/worldmap/map.mjs <bay|star> <out.png>`; where everything stands is the table `W` at its top (metres, x east, z south, 0 = the city's zero). The roads inside the places are the real ones (`tools/worldmap/places.json`).

| | THE BAY (recommended) | THE STAR |
|---|---|---|
| idea | one round road along a lake, the cube over the water in the middle | the city in the middle, one road out to each place |
| drives | 63, 44, 48, 47, 54 s | 63, 61, 53, 48 s |
| from the city | 1 drive to the fun track or Skate Town, 2 to the Peak or the battleground | 1 drive to everything |
| finding your way | the cube is in sight from everywhere; other places show across the water | hills hide the other places |
| what may have to be in memory | the place you leave and the one ahead | the same |

**Why THE BAY:** you never have to drive the same road back, a tour of the world is one round of about 4 to 5 minutes, and the cube is the landmark of all of it. Its price: two places are two drives away.

City to fun track is the same road in both, so step 2 does not wait for the choice.

### Places
| place | size | zero at (BAY) | landmark from far |
|---|---|---|---|
| city: alley, mart, hero homes, shops, sky shop (`CITY_ALIVE.md` has its own map) | 610 x 425 m, room kept for the three planned loops | 0, 0 | the spire, the giant rabbit |
| the plaza | about 80 m across | -42, -42: the widest ground clear of the lap in the middle of the city (41 m from the nearest road's edge); about 24 plain houses and the old Nap Yard blockout stand there now | - |
| fun track | 925 x 630 m, 53 m high | middle 2080, -120 | the loop on the skyline (its far version is not built) |
| the Peak | 780 x 1080 m, 177 m high, turned a quarter so its foot looks at the lake | middle 2660, 1330 | the mountain and its two horns |
| battleground | 320 x 320 m, put on a low hill | middle 1430, 2560 | the dead Mother, 32 m |
| Skate Town + the blade derby | about 190 x 160 m + a ring | 60, 1760 | one tall windmill (not built) |
| cube race | 200 m a side, 264 m with its high roads | over 1130, 1130 | itself |
| later places | three free spots | dashed circles | - |

### The drives (THE BAY)
| | what you see | closes in (one place sleeps, the next wakes) | the one thing to do |
|---|---|---|---|
| city to fun track, 1.9 km | docks, the last petrol station, tunnel, shore | a tunnel | a speed camera: beat your own number |
| fun track to the Peak, 1.3 km | pine woods, a river far down | a cut through rock | race the goods train to the crossing |
| Peak to battleground, 1.4 km | old quarry, burnt tanks, reeds | the quarry gorge | robots block the road: ram them |
| battleground to Skate Town, 1.4 km | yellow fields, windmills | an avenue of trees | a robot thumbs a lift |
| Skate Town to city, 1.6 km | allotments, canal, containers | an underpass | jump the lift bridge |

The cube: a pier off the city road and a sling that throws the car up on to it.

- The road out leaves the city's street at its north-east bend, on the ground: 184, -102 (not the flyover: 12 m up). Its first 270 m are a lane and a tunnel, from 300, -102 to 453, -23.
- Times = length of the drawn line at 30 m/s, the average round the city lap. Heights, sight lines and what is really seen from where are not checked yet.

## 2. What the memory says so far
Counted by the game's own meter just after the start, LOW, headless, one reading each:

| page | textures | geometry | shader programs |
|---|---|---|---|
| city `?sb=street` | 99 MB | 85 MB | 309 |
| fun track `?sb=roads&fun=1` | 72 MB | 65 MB | 274 |

Both contain her, her guns and the sky, so the two together are less than the sum. How much less is not measured yet: that is the first question of step 2 (limit 135 MB of textures; his phone has died at 200 to 230).

## 3. The proof: how two places are one drive (`src/15w_world.js`)
Colin: *"making sure everything loads as you're driving there."*

- **Two lands, one map.** The road kit (`12z_roads`: `RD`, `RDK`, `RDLAP`, `TA` ...) knows one ground at a time. Each land has its own set of those (table `WLK`); `wldGo('city' | 'fun')` puts one in and the other away. About 0.5 ms, nothing is made and nothing is freed, so there is no "free it and rebuild it".
- **The seam is a bend in a tunnel** (`WLT`, 187 m): from its middle neither mouth can be seen, and the tube, its floor and lamps are the same object in both lands. Nobody can see the swap.
- **Laid while she drives.** `rdBuildG('world')` is the same builder as ever, as a generator (`RD.slow`): `WLD.ms` = 4 ms a frame. Then every picture, shader and shape goes through the graphics card in small bites (`wldWarm`). If she is faster than that, a shutter in the bend is down until it is done.
- **What belongs to a land stays there:** its scene objects (`WLN`, by name), its parked cars (`VEH.list`, `FRY.L`), its pickups and hives. The car she sits in comes along.
- **From far:** the city is one draw of dark houses with lit windows (`wldSkyline`), over the tunnel's hill.
- Off the country road, in the water: back onto it (`ftWatch`), not onto the lap a kilometre away.
- The hill over the tunnel is walked on; for whoever is down in the tube it is not there (`wldUnder`). Portal wings, the space beside the tube and the houses over it are solid.
- The race itself is not run on this page: section 4.

![the drive](../images/feedback/world/drive_evening.jpg)

To join a third place: a snapshot with its own `RD` ... (`wldFresh`), its page's overrides must not depend on being the only one (`FT.on` at load is the pattern to look for), a seam where neither side is seen, and a hidden warm-up.

### Measured (headless, LOW, 390 x 844; one server run, not a phone)
| | |
|---|---|
| textures: city alone / both lands | about 101 / 111 to 116 MB, by what the city had loaded before |
| five round trips in one page (before the last merge of main) | 111.4 MB and 182 textures after every one, shapes 958 to 962, shaders 302 to 304 |
| the merged build | one round trip: 114.2 to 115.5 MB |
| draws, triangles at nine views from the lane to the lap | 69 to 89, 93 to 120 k (LOW: the track in seven draws, `12zzzzzz_roadweld`, made in steps here) |
| the swap frame | 5 to 12 ms of script |
| longest building step | up to 65 ms on this server (a car model), most under 8; first draws of new shaders up to 380 |
| the drive | 1.77 km, 46 s in the buggy at 34 m/s |

**Not known until a phone has it:** the real frame times, and shader starts (the test browser cannot compile them in the background, an iPhone can).

## 4. A place is alive but quiet (`src/15x_worldplace.js`)
![the two cars, and who stands at the entrance](../images/feedback/world/quiet_track.jpg)

- **Two cars do laps** at the fun track, a driver in each, over all jumps, the loop and the lake: the race's own rail (`frcRail`), slower (`WPL.pace`). They go round you. Blown up they come back; take one and it is yours. Perf VEHICLES/ROADS: CARS ON THE TRACK. People: `WPL.who` (hero, spot, lines, a second button).
- **Somebody stands where the country road comes in** (a light hero of the city's, never the one you play). TALK = one line in a bubble (`WPL.lines`), then the same button says RACE HERE?
- **RACE HERE?** opens the race's page with its garage and `&from=world`; that is a loading screen. On the result card there: BACK TO THE WORLD = `?sb=world&at=fun`: the track is laid under a still picture, then you stand at that spot again.
- Open: leaving in the middle of a race still goes where it always went; the car you came in is not waiting when you come back.

## 5. The country road (`src/15y_worldroad.js`)
![LAST FUEL, the docks, the night hauler](../images/feedback/world/country_road_night.jpg)

- **LAST FUEL** (map 800, -70), the island of light 300 m after the tunnel: sleepy pumps, a shop, a tall sign, somebody to talk to. **THE DOCKS** (1690, 98), where the road comes down to the water: boxes, a crane that nods off, a tug. You can drive on to both.
- They are places of the city's open-air kit, laid with the land in small steps: one draw + the air each. A new stop = `opDef` + a row in `WRS.table` (`pad` = flat ground where nothing grows, `sea` = dug out to the water, `glow` = its light on the land).
- **Light:** moon + the 8 nearest lamps are worked out in the materials the land already has (`wrlPatch`): no draw, no light in the scene. By day it is off. Perf: MOONLIGHT x.
- **The night hauler** flies along the road every 38 to 70 s, its lamp on the ground. Perf: PASSING SHIP.
- Whatever is to be seen past the city's fog (60 m) must be let off the far cull: `wrsFar`.

## 6. The fun track's gate, and the way back
![the gate from the road, Mammoth's lamp, the way home](../images/feedback/world/fun_gate_night.jpg)

- **The gate** (`wldgate` in 15y) hangs over the road 24 m before Mammoth: FUN TRACK in thick green and pink letters, two hooded lamps, a tyre that has seen every race; its back says THE CITY. Mammoth stands under a lamp of his own with RACE and an arrow.
- **The car she came in** waits where she left it: noted at RACE HERE? (`wplCarSave`, sessionStorage `jax.worldcar`: which, where, which way), put down again under the arrival's still picture (`wplCarBack`). Only when it stands within 90 m of Mammoth.
- The chain was played through by script on real pages with real buttons: TALK, RACE HERE?, garage, one whole race (4th, 3:52), the card, BACK TO THE WORLD, the car there and driving.

## 7. On paper: the Peak and the battleground as third and fourth place (nothing built)
Measured Dec 24, build 3302, headless, LOW, upright, each page settled. "Shapes" = bytes given to the graphics card for models.

| page | textures | shapes | shaders | triangles in memory |
|---|---|---|---|---|
| city alone (`?sb=world` at the start) | 98 MB | 60 MB | 263 | 1.17 M |
| fun track alone | 67 MB | 31 MB | 224 | 0.78 M |
| **both, arrived by link** | **114 MB** (118 after the drive, **about 125 after standing close to the stops**, build 3321) | **88 MB** | 299 | 1.85 M |
| the Peak alone | 67 MB | 31 MB | 216 | 0.79 M |
| the battleground alone, before the fight | 83 MB | 28 MB | 231 | 0.80 M |

**What each would add** (its textures compared by name and size with the ones the two lands already have):

| | textures | shapes, roughly | total with the city + fun track, counted from 125 MB |
|---|---|---|---|
| **the Peak** | **0 to 4 MB**: it is made of the fun track's own materials | 10 to 15 MB (far ground 6, its kit 4.4, road and rock) | about 125 to 129 MB: fits, but tight |
| **the battleground** | **17 to 22 MB**: arena paint 6.7, works sheet 5.3, its decals 5.3, small ones | 10 to 15 MB (hives 7.9, homes 1.6, land) | about 142 to 147 MB: **does not fit** under 135 |
| both | 17 to 26 MB | 20 to 30 MB | about 142 to 151 MB: **does not fit** |

Draws and triangles per frame do not add up, because only one land is drawn at a time. In its own mode the Peak was at most 116 draws / 132k (docs/NEW_TRACKS.md), the battleground 116 to 134 draws / 164k to 219k in a match (docs/BATTLEGROUND.md): no room there for anything extra.

**Proposal: how far places stay cheap**
1. **Never load what she is not driving to.** A place is laid in small steps while she is on the road to it, as the fun track is now. Who stays in the city pays nothing.
2. **Once laid, it stays and is only hidden** (the context swap). Nothing is freed and rebuilt inside a page.
3. **From far away a place is one small shape:** the Peak's outline, the dead Mother on her hill. One draw each, a few thousand triangles, no texture of their own.
4. **The Peak next, the battleground after.** Before the battleground joins, its three sheets go to half size on LOW (about 17 MB becomes about 4), if they still look right. Then all four places would come to about 129 to 138 MB: that may still be too much, so the stops' shadow maps come first (section 9).
5. **A gate that counts.** Before a new place is laid, the page looks at its texture total. With no room left under 135 MB, the place opens as a page of its own under the still picture, as the race does. The browser then clears the old page itself. That is no rebuild inside a page, but it does cost a loading time.

**Not known:** how much *shape* memory his phone stands (the figure of 200 to 230 MB is for textures only); memory in a running match with towers and robots; the sums above are added up, not measured in one page. The phone drive, twice there and back, comes first: it already holds 114 to 125 MB of textures and 88 MB of shapes.

## 8. Three little scenes (`src/15z_worldscenes.js`)
![the docks, the television, the flat tyre](../images/feedback/world/little_scenes.jpg)

- **The docks:** one robot loads a crate on a cart and is proud of it. While he looks at the road the other one puts it back on the pile. A round takes 21 s. They look at her when she comes near and stop when she stands in the way.
- **LAST FUEL:** three slackjaws (the city's own, docs/GAWKERS.md) in front of an old television that only shows the test picture. They can be shoved, shot and run over as in the city.
- **The flat tyre** (map 1124, 3; a lay-by, a row in `WRS.table`): a mail robot, and a small one who pumps. Eight strokes, everybody is happy, it leaks. 15 s.
- **Asleep:** past 105 m (`WSC.see`; the slackjaws 62 m) they are not drawn, behind the camera they are not moved. No new pictures: robots are moving parts of the place they stand in (`A.part`).
- A new scene = a builder for a place (`A.part` for what moves), a tick, a row in the loop at the end of the file. Perf VEHICLES/ROADS: LITTLE SCENES.

## 9. HANDOVER (Dec 24, build 3321): paused, multiplayer comes first
**What stands** (`?sb=world`, PLAY: THE WORLD), all on main and live:
- the city and the fun track in one page, joined by a road you can drive both ways (sections 1 to 3);
- the track alive but quiet: two cars lapping, Mammoth at the entrance, RACE HERE?, the race, BACK TO THE WORLD, her car waits (4, 6);
- the country road: LAST FUEL, the docks, moonlight, lamps, the night hauler, the gate, three little scenes (5, 6, 8).

**First steps when it is picked up again**
1. **Shadow maps of the stops.** LAST FUEL and the docks each make one of 1024 x 1024 when she comes close (`opShadow` in `src/12zzzz_opkit.js`, one per place; the city's places use the same code). Try 512 for places of the world only, or none (`key: -1`, as the lay-by and the gate). Measure `JAX.mem()` before and after standing at both stops: today 118 to about 125 MB. People and the slackjaws' skin are part of that rise; the shares are not measured one by one.
2. **Then the Peak** as the third place (section 7), only after the phone drive below.
3. The battleground waits until its own fights are inside the budget and its sheets are tried at half size.

**Waits for Colin's phone drive** (city to fun track and back, twice): does the page survive with two places in memory; does the drive hitch where the land changes and at the first look at each stop; does the night light (MOONLIGHT x in the perf panel) cost frames.

**Never checked:** a real phone; playing sideways; coming back from a race to the truck, the motorbike or a hero's own car; several round trips with the new stops; the walk from Mammoth to the car with the RACE post in its new spot; the sounds by ear.

**Known weak spots:** robots cannot be talked to or shot; the two dock robots look alike by day; the hills between the stops are plain.

**Traps:** a set past the city's fog is hidden by the far cull unless it is let off (`wrsFar`); place names in `WLN` (`src/15w_world.js`) decide what belongs to which land; `WLR` and `WPL.spot` exist only after the road is laid; test cameras must turn her view too, or the kit drops what lies beside it.

