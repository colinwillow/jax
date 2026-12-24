# The city grows (PLAN, nothing built; waiting for Colin)

**IN THE LIVE CITY NOW** (`?sb=street`, how + where: `docs/CITY_PLACES.md`): the car wash under the flyover, with a lane in and a lane out; the stair alley from the start line up to the flyover; the canal alley on the west straight; the giant rabbit in the hairpin. The arcade and the laundromat across from the wash's exit, open to walk into.

Map, to scale: `images/feedback/city_grows/map.png`.

Colin: "I was picturing making more city first, by designing more 'race tracks' and weaving them together, but my first priority is making spaces around the current part of the city that are interesting."

## 1. The loops

| loop | length | feel | how it meets the others |
|---|---|---|---|
| THE LAP (today) | 3.8 km | as it is | - |
| TRINITY, Colin's drawing | 2.8 km | three straights round a lake, tight hooks | shares the lap's east flyover twice (71 + 72 m). Straight on = the lap, turn off = Trinity's needle |
| THE LOWLINE (new) | 1.9 km | fast and wide, along the water | shares the south flyover (222 + 123 m). Straight on skips the food pit's hairpin |
| THE HIGHLINE (new) | 2.7 km | up on decks | shares 70 m of the lap's north side; passes over the lap twice and over Trinity four times |

11 km of road against 3.8 today, then the road to the race track (section 5). Trinity is his centreline traced exactly, bridges included; only its size (0.48 m per drawing unit, so our road width fits its tightest bends, 13 m) and its turn (half round) are mine.

## 2. The spaces between (Colin's first priority)

The model is what Colin played and liked, alley > mart > city: **each space leads you on to the next.** The dotted line on the map is the way through. All nine pockets are checked clear of every road.

| # | space | what it is | how it leads on |
|---|---|---|---|
| - | THE FOOD PIT (being built) | wake the tree | its top bough reaches the flyover; from there you look down on the Nap Yard |
| 1 | THE NAP YARD (blockout, docs/NAPYARD.md) | capsule beds stacked round a court, roaming SIT PRO chairs full of sleepers | wake a chair: it carries you over the roofs to the Stack |
| 2 | THE STACK | shacks piled up to the underside of the flyover, a market on every floor | climb through it; its back door drops you at the Car Wash |
| 3 | THE CAR WASH | a long neon drive-through tunnel under the flyover | pick your paint; the far end lets you out onto Trinity |
| 4 | THE RESERVOIR | Trinity's lake, drained, boats in the mud | fill it: the boats become bridges to the Drive-In |
| 5 | THE DRIVE-IN | a giant screen whose ads answer back | beat the screen; it shows the way up to the Big Eater |
| 6 | THE BIG EATER | a stadium of slackjaws at an eating contest | the big crowd fight; winning opens the road out of town |

Detours: **A** DON'T SHOOT GALLERY (off the Nap Yard; weapon parts), **B** THE DRAIN (off the Stack; the way down to the old city), **C** THE DEAD MALL (off the Lowline; the biggest indoor place).

1, 2, 3, A and B are inside the city we already have. **First, I'd build the NAP YARD:** it is the next step after the food pit.

**The tram** (pink line on the map, yellow T = a stop) ties these together: a 1.2 km loop with six stops. Its plan is `docs/TRAM.md`.

## 3. Joining the old city

Measured on LOW, headless, one reading each (whole scene, so both include her, her guns and the sky):

| | draws | triangles | textures | geometry |
|---|---|---|---|---|
| new city, at the mart | 139 | 183k | 148 MB | 50 MB |
| old city, at its hub | 321 | 408k | 134 MB | 31 MB |

His phone has died at about 200-230 MB of textures.

**BELOW (my pick).** The new city already floats 260 m over the old one's ground. It becomes the upper city; the old one is what lies under it. You go down the Drain, or off the edge, through a cloud layer where one goes to sleep and the other wakes.
- Look: no clash, the two are never in one picture; falling off the new city becomes a feature.
- Memory: only one is drawn. The old city already builds and drops its own blocks around her, so it holds little while she is up. The open question is textures: how much the two share is NOT measured. If they share little, both together pass what his phone can hold, and the ones not in use must be let go at the change-over.
- Old code: unchanged.

**BESIDE.** A gate in a wall between them, on the same ground.
- Look: block-built and smooth buildings stand side by side.
- Cost: both are drawn near the gate, about 460 draws and 590k triangles by simple adding, more than twice our limit (160 / 220k).
- Old code: its generator would have to be told to keep out of the new city's ground, so it could not stay unchanged.

## 4. Memory as the city grows

The lap's 3.8 km hold about 23 MB of geometry. At the same rate all four loops would be about 68 MB. So each loop is its own section, built once, and only the sections near her are drawn.

## 5. The road to the race track (the last phase)

Colin: "I do want to connect the race track though. So maybe after the city planner plans out more city, we do a path out to the country on the end of it."

It leaves from the far edge: straight on where the Highline makes its last bend. It is the drive in `docs/LONG_DRIVE.md`, moved to this edge: about 2.3 km, the tunnel where one end goes to sleep and the other wakes, the bridge, and the crest where the whole track opens below. The exact line gets drawn again once the city is that big.

## 6. The order I'd build in

1. THE NAP YARD, THE STACK, THE CAR WASH (today's city, one after the other).
2. TRINITY as a plain grey road, joined to the lap. Drive it; stop for Colin. Then the Reservoir and the Drive-In.
3. THE DRAIN and the way down, starting with a texture test on his phone.
4. THE HIGHLINE with the Big Eater; THE LOWLINE with the Dead Mall.
5. The road out to the race track.

## For Colin to decide

1. Is THE NAP YARD the right next space after the food pit?
2. Is the old city BELOW right?
3. Do the two new loops go where you'd want them, or would you like to draw them yourself, like Trinity?
