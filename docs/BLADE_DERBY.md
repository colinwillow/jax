# THE BLADE DERBY: a rollerblade race park

Sheet: `images/feedback/derby/derby_all_four.jpg` (and one picture a layout beside it). Top down, 1 : 1 metres.

| | shape | lap, floor | lap, tricks | the big moment | what moves |
|---|---|---|---|---|---|
| THE BRAID | three rounds plaited into one ring, 10 crossings | 42 s | 34 s | a wire over the open middle | a steel ball rolling the wrong way |
| THE PLUGHOLE | a spiral up 15 m, then down under it | 36 s | 28 s | a jump into the pipe down the middle | a swinging plug |
| THE SKEWER | a straight street with a snake on top | 37 s | 29 s | one rail through four bends | a tram in the street |
| THE BOW TIE | two double bowls, a figure 8 | 36 s | 29 s | two flights through the crossing, one over, one under | a wrecking ball |

The times are worked out from her measured skates by `tools/derby`, not skated yet.

**Pick for the greybox: THE BRAID.** It is the one where other skaters go over and under you all lap long, its trick pieces are spread over the whole lap (six chances, not one), and a miss always lands on a floor.

## Her skates, measured (flat slab, 60 steps a second)
- push: 13.6 / 17.8 / 20.5 / 22.2 / 23.6 / 24.6 m/s after 1 to 6 s, top 27. Boost: 24 after one second, top about 27
- turn at 24 m/s: 11 to 12 m radius, out at 20 m/s; at 20: 8 to 9 m; at 16: 6 to 11 m
- jump at 24 m/s: tapped 19 m far, 1.5 m high; tapped double 43 m, 5.9 m high
- rail: caught from 3 m away, keeps her speed, leaves it with a small hop
- a flat wall holds her only 3 to 11 m, so a wall ride here is a CURVED wall

## Rules every layout is checked for
Floor 9 m wide. Lap 35 to 50 s (34 allowed). Tricks 15 to 25 % faster. No bend under 11 m, no climb over 24 %, floors at least 4.4 m apart where they cross, no trick piece through a floor, no bend on it under 8.5 m, no jump over 34 m, room between two pieces.

`node tools/derby/run.mjs` checks, `node tools/derby/neg.mjs` proves that it refuses five broken layouts, `node tools/derby/draw.mjs images/feedback/derby` draws.
