# THE WORLD: every place we build is a place you can drive to

Colin, Dec 24: *"everything exists in one area, meaning in free roam... all of the places we develop, they'll be literal places on the map, and you can actually drive to them. Nothing's necessarily going on. Maybe there are two AI racing around the track. Then you can go talk to somebody, they'll say one little thing and give you an option to start a race... making sure everything loads as you're driving there."*

**Where it stands:** step 1, the map, is drawn. Nothing is built in the game yet.

## 1. The map (two ways, Colin picks)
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

- The road out leaves the city's flyover at its east bend (214, -84). Its first 400 m lie where Trinity's north straight is planned (`CITY_GROWS.md`), so they stay useful when Trinity comes.
- Times = length of the drawn line at 30 m/s, the average round the city lap. Heights, sight lines and what is really seen from where are not checked yet.

## 2. What the memory says so far
Counted by the game's own meter just after the start, LOW, headless, one reading each:

| page | textures | geometry | shader programs |
|---|---|---|---|
| city `?sb=street` | 99 MB | 85 MB | 309 |
| fun track `?sb=roads&fun=1` | 72 MB | 65 MB | 274 |

Both contain her, her guns and the sky, so the two together are less than the sum. How much less is not measured yet: that is the first question of step 2 (limit 135 MB of textures; his phone has died at 200 to 230).
