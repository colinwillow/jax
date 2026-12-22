# The city grows (PLAN, nothing built; waiting for Colin)

Map, to scale: `images/feedback/city_grows/map.png`.

Colin: "I was picturing making more city first, by designing more 'race tracks' and weaving them together, but my first priority is making spaces around the current part of the city that are interesting."

## 1. The loops

| loop | length | feel | how it meets the others |
|---|---|---|---|
| THE LAP (today) | 3.8 km | as it is | - |
| TRINITY, Colin's drawing | 2.8 km | three straights round a lake, tight hooks | shares the lap's east flyover twice (71 + 72 m). Straight on = the lap, turn off = Trinity's needle |
| THE LOWLINE (new) | 1.9 km | fast and wide, along the water | shares the south flyover (222 + 123 m). Straight on skips the food pit's hairpin |
| THE HIGHLINE (new) | 2.7 km | up on decks | shares 70 m of the lap's north side; passes over the lap twice and over Trinity four times |

11 km of road against 3.8 today. Trinity is his centreline traced exactly, bridges included; only its size (0.48 m per drawing unit, so our road width fits its tightest bends, 13 m) and its turn (half round) are mine.

## 2. The spaces between (Colin's first priority)

Nine pockets, checked clear of every road. **1 to 5 are inside the city we already have.**

| # | space | what it is | why you go |
|---|---|---|---|
| 1 | THE NAP YARD | capsule beds stacked round a court, roaming SIT PRO chairs full of sleepers | wake a chair and it carries you to the roofs |
| 2 | THE CAR WASH | a long neon drive-through tunnel under the flyover | go in dirty, come out in the paint you pick |
| 3 | THE DRAIN | a huge storm drain, a spiral you skate down | the way down to the old city |
| 4 | THE STACK | shacks piled up to the underside of the flyover | the climb onto the flyover on foot |
| 5 | DON'T SHOOT GALLERY | every target is a screen that loves you | weapon parts, if you are cruel enough |
| 6 | THE RESERVOIR | Trinity's lake, drained, boats in the mud | fill it: the boats become bridges |
| 7 | THE DRIVE-IN | a giant screen whose ads answer back | the screen is a boss |
| 8 | THE BIG EATER | a stadium of slackjaws at an eating contest | the big crowd fight |
| 9 | THE DEAD MALL | a flooded mall, escalators into the water | the biggest indoor place in the game |

**First, I'd build the CAR WASH:** it's small, it's made for the cars, and it shows off the wet neon. Then the NAP YARD.

## 3. Joining the old city

Measured on LOW, headless, one reading each (whole scene, so both include her, her guns and the sky):

| | draws | triangles | textures | geometry |
|---|---|---|---|---|
| new city, at the mart | 139 | 183k | 148 MB | 50 MB |
| old city, at its hub | 321 | 408k | 134 MB | 31 MB |

His phone has died at about 200-230 MB of textures.

**A. BELOW (my pick).** The new city already floats 260 m over the old one's ground. It becomes the upper city; the old one is what lies under it. You go down the Drain, or off the edge, through a cloud layer where one goes to sleep and the other wakes.
- Look: no clash, the two are never in one picture; falling off the new city becomes a feature.
- Memory: only one is drawn. The old city already builds and drops its own blocks around her, so it holds little while she is up. The open question is textures: how much the two share is NOT measured. If they share little, both together pass what his phone can hold, and the ones not in use must be let go at the change-over.
- Old code: unchanged.

**B. BESIDE.** A gate in a wall between them, on the same ground.
- Look: block-built and smooth buildings stand side by side.
- Cost: both are drawn near the gate, about 460 draws and 590k triangles by simple adding, more than twice our limit (160 / 220k).
- Old code: its generator would have to be told to keep out of the new city's ground, so it could not stay unchanged.

## 4. Memory as the city grows

The lap's 3.8 km hold about 23 MB of geometry. At the same rate all four loops would be about 68 MB. So each loop is its own section, built once, and only the sections near her are drawn.

## 5. The order I'd build in

1. THE CAR WASH, then THE NAP YARD (inside today's city).
2. TRINITY as a plain grey road, joined to the lap. Drive it; stop for Colin.
3. THE DRAIN and the way down, starting with a texture test on his phone.
4. THE LOWLINE, then THE HIGHLINE.

## For Colin to decide

1. Which space first? (my pick: the car wash)
2. Is the old city BELOW right?
3. Do the two new loops go where you'd want them, or would you like to draw them yourself, like Trinity?
