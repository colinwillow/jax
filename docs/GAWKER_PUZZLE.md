# The slackjaw puzzle (night alley)

Code: `src/12z_alleypuzzle.js` (rules, plate, door, camera), the crowd in `src/12z_gawkers.js`. `?sb=nightalley`. Perf DEBUG: ALLEY PUZZLE ON / OFF (reload), ALLEY PUZZLE: RESET. Debug: `JAX.alp`.

Colin's idea: she is shut in the alley; the door beside the billboard opens only while the pressure plate by her start is held down. The slackjaws are drawn to screens. Shoot their screen out and they shuffle to the next, until the whole crowd stands on the plate.

## The rules

- **Weight:** she counts 8 (a cyborg), a slackjaw 1, a loose prop .4. At 8 the plate is down and the door opens. The 8 side lights show the count, so 3 slackjaws left on it after she steps off show 3 of 8.
- **Lock:** 8 slackjaws on it (standing or lying, so thrown ones count) for half a second: it locks, green, for good.
- **What a slackjaw wants:** it stays with its screen until that goes dark. Then the nearest lit screen it can see from where it stands (in front of the glass, no wall between); if it sees none, the nearest lit one anyway. Lamps and neon signs do not count. Knocked down or thrown, it chooses again from where it gets up: thrown down the alley, it stays for the screen there.
- **Never stuck:** the last screen comes back by itself after 6 s; every other dark screen comes back 60 s after the last shot, until it is solved. So any order works: shoot whatever they are watching, and only the last one always comes back.
- **The door:** two slabs, one sinks, one rises. It will not close on her or on a slackjaw, and it stays open while she is in the passage.
- **Camera:** the first step flies to the door and back (3.4 s, a tap skips it). The solve shows the crowd, then the door (5 s, a tap skips it). Later steps: none.

## Breaking a screen (build A, after Colin played it)

- One hit from anything breaks it: a round, melee, a slide, a blast, a slackjaw thrown or kicked through it.
- What counts as the screen is its glass AND its housing (`S.bk`, how deep the housing goes; `GWKBK` by slot). The TV on the crate faces the plaza, and rounds from the alley used to stop in the crate's back.
- Her vertical aim assist picks lit screens she faces (tier 2, under every enemy, up / down only).
- A round on its way to a lit screen goes past the slackjaws in between (`gwkToScreen`).
- A kick sends them along the kick, low (about 5 m out, .5 m up), with a thud, a short hit-stop and dust (`gwkSmack`); a kicked body ploughs on through its neighbours.

## The screens

| screen | atlas slot | where |
|---|---|---|
| the billboard | 4 | far wall |
| TV on a crate | 7 | plaza mouth |
| shop window TV | 8 | left wall, z 3.6 |
| vending machine | 9 | right wall, z -11 |
| TV hung over the plate (the last) | 10 | z -29.6 |

**Colin's ads:** each small screen shows 4 stills, cross-cut with a glitch by the shader (no texture upload while playing). A still is 128 x 128 px. `JAX.alp.stills(k, [url, url, url, url])`, k 0-3 in the table's order. The billboard keeps its one picture.

## Easy to swap

- **Behind the door (Colin, for now):** a service corridor (x -14 to -24, z 33.3 to 36.3) that ends at the closed back door of a MART, its light spilling round the edges and through a small window: `alpExit` and the last pieces of `alpLeds`. The shop, about 14 x 10 m, goes behind it; x -24.6 to -39, z 29.8 to 39.8 is kept clear (one skyline tower removed). Its front doors will open into the city.
- Models: `src/12xb_alleypuzzle.js` (`NAA.pz`): door, plate, cable, housings, loose props. This part drives them and owns every collision box.

## Containment (not fixed, Colin's call)

Wall runs reach 9.5 m from a run (measured on the near wall, which is 9 m), and by the code's own numbers 13.8 m off a double jump. The near wall (9 m) and the plaza's two shoulders (12 m) are low enough. Past them there is only a drop, which puts her back at the start.
