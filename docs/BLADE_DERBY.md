# THE BLADE DERBY: a rollerblade race park

Sheet: `images/feedback/derby/derby_all_four.jpg` (and one picture a layout beside it). Top down, 1 : 1 metres.

| | shape | lap, floor | lap, tricks | the big moment | what moves |
|---|---|---|---|---|---|
| THE BRAID | three rounds plaited into one ring, 10 crossings | 42 s | 34 s | a wire over the open middle | a steel ball rolling the wrong way |
| THE PLUGHOLE | a spiral up 15 m, then down under it | 36 s | 28 s | a jump into the pipe down the middle | a swinging plug |
| THE SKEWER | a straight street with a snake on top | 37 s | 29 s | one rail through four bends | a tram in the street |
| THE BOW TIE | two double bowls, a figure 8 | 36 s | 29 s | two flights through the crossing, one over, one under | a wrecking ball |

The times are worked out from her measured skates by `tools/derby`. Only THE BRAID is built and measured (below).

## THE BRAID, greybox: `?sb=derby` (DEV PLACES: BLADE DERBY)

**Pick for the greybox: THE BRAID.** It is the one where other skaters go over and under you all lap long, its trick pieces are spread over the whole lap (six chances, not one), and a miss always lands on a floor.

Built in `src/12zzz_derby.js`, the line in `src/12zzz_derbyline.js` (written by `node tools/derby/togame.mjs braid > src/12zzz_derbyline.js`; never edit it by hand). Picture: `images/feedback/derby/derby_greybox.jpg`.

**How to skate it.** Green stripes on a kicker (orange = THE EYE, the big one): ride up it, it throws you onto the line of the rail. SWIPE DOWN near a rail to catch it. Where a rail stops in the air (TWO WIRES, THE EYE), jump off its end, swipe down again for the next one. HANG WALL is ridden with no button. Off the lap: back at the start of the piece, rolling.

**Measured in the game** (a pilot script, phone upright, not a person):

| | first lap, from standing | flying lap |
|---|---|---|
| floor only | 47.3 s | 46.6 s |
| all six pieces | 36.4 to 37.3 s (21 to 23 % faster) | 34.6 s (26 % faster) |

- What each piece wins alone (measured with a slightly stronger kicker push, so a little less now): OUTER WIRE .9 s, HANG WALL .7, TWO WIRES .9, SHORT WIRE 2.3, THE EYE 3.9, HOME WIRE 1.3. Rail not caught: 1.7 to 4 s lost. HANG WALL needs no catch.
- Race of 2 laps against ROSA, LIMO, AZUL (pilot): floor only = 4th by 5 to 10 s, the two big pieces = 2nd, all six = 1st. The ball costs about 1.5 s; after a knock she keeps rolling.
- Solid: 1130 points of floor and kicker, 255 of rail, no hole; 18 of 18 bullets stopped. Grenades ask the same question but were not thrown.
- Cost, phone upright: at most 90 draws / 216k triangles at 31 spots.
- Camera: pulled in before a floor that would hide her; about 2 % of a trick lap still hidden (passing THE EYE).

**Not in it:** a pipe (it belongs to THE PLUGHOLE), a look (grey until Colin has skated it), rivals that shoot.

## Her skates, measured (flat slab, 60 steps a second)
- push: 13.6 / 17.8 / 20.5 / 22.2 / 23.6 / 24.6 m/s after 1 to 6 s, top 27. Boost: 24 after one second, top about 27
- turn at 24 m/s: 11 to 12 m radius, out at 20 m/s; at 20: 8 to 9 m; at 16: 6 to 11 m
- jump at 24 m/s: tapped 19 m far, 1.5 m high; tapped double 43 m, 5.9 m high
- rail: caught from 3 m away, keeps her speed, leaves it with a small hop
- a flat wall holds her only 3 to 11 m, so a wall ride here is a CURVED wall

## Rules every layout is checked for
Floor 9 m wide. Lap 35 to 50 s (34 allowed). Tricks 15 to 25 % faster. No bend under 11 m, no climb over 24 %, floors at least 4.4 m apart where they cross, no trick piece through a floor, no bend on it under 8.5 m, no jump over 34 m, room between two pieces.

`node tools/derby/run.mjs` checks, `node tools/derby/neg.mjs` proves that it refuses five broken layouts, `node tools/derby/draw.mjs images/feedback/derby` draws.
