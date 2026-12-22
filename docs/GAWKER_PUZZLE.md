# The slackjaw puzzle (night alley)

Code: `src/12z_alleypuzzle.js` (rules, plate, door, camera), the crowd in `src/12z_gawkers.js`. `?sb=nightalley`. Perf DEBUG: ALLEY PUZZLE ON / OFF (reload), ALLEY PUZZLE: RESET. Debug: `JAX.alp`.

Colin's idea: she is shut in the alley; the door beside the billboard opens only while the pressure plate behind her start is held down. The slackjaws are drawn to screens. Shoot their screen out and they shuffle to the next, until the whole crowd stands on the plate.

## The rules

- **Weight:** a slackjaw is 180, she is 60, a loose prop 9 (`ALP.kg`, `GWK.herW`). 1440 opens the door: a crowd of 8. She alone only shows what the plate does.
- **You can read it:** the SCALE on the back wall counts live, with a bar of 8 and the mark to reach; the cable lights PART of the way in proportion; the bar over the door shows the same share. The first body on it gets one short look at the scale and the lit piece (2.5 s, a tap skips).
- **Lock:** enough weight for half a second (standing or lying, so thrown ones count): it locks, green, for good.
- **What a slackjaw wants:** it stays with its screen until that goes dark. Then the nearest lit screen it can see from where it stands (in front of the glass, no wall between); if it sees none, the nearest lit one anyway. Lamps and neon signs do not count. Knocked down or thrown, it chooses again from where it gets up: thrown down the alley, it stays for the screen there.
- **Glued:** all of them stare at their screen, lit in its frame's colour; at a cut they sway together, at an ad's last frame they lean in (`gwkCut`).
- **The call:** when their screen dies they are lost in the dark for 1.5 s; then the next screen stutters on at twice its light, sweeps them with it and rings (`alpCall`); every head turns, then they walk. The watched screen stays the brightest, the others idle low, the lamps within 11 m of it draw in a little.
- **Never stuck:** the last screen comes back by itself after 6 s; every other dark screen comes back 60 s after the last shot, until it is solved. So any order works: shoot whatever they are watching, and only the last one always comes back.
- **The door:** two slabs, one sinks, one rises. It will not close on her or on a slackjaw, and it stays open while she is in the passage.
- **The plate** lies BEHIND where she starts (z -37.2, 2.8 x 2.6 m, room for 8): the opening view shows none of it. A slackjaw counts with half his belly over the edge; if a few stand on it and it is still short, the nearest one waiting beside it shuffles in.
- **The power story:** weight wakes the generator, light runs along the cable, the sign over the door goes from red NO POWER to green POWER with a ding, then the door opens. Off the plate: all of it back.
- **Camera:** only the solve rides the light along the cable to the door and back (6.8 s; a tap skips it). `alpRun(u)`: the light and the camera are one clock.
- **The little robot** by the door (`src/12z_alleybuddy.js`) wants in for a drink and says why he can't: the hint. His lines are `ALB.say`.

## Breaking a screen (build A, after Colin played it)

- One hit from anything breaks it: a round, melee, a slide, a blast, a slackjaw thrown or kicked through it.
- What counts as the screen is its glass AND its housing (`S.bk`, how deep the housing goes; `GWKBK` by slot). The TV on the crate faces the plaza, and rounds from the alley used to stop in the crate's back.
- Her vertical aim assist picks lit screens she faces (tier 2, under every enemy, up / down only), then lit street lamps and light boxes (tier 3, within 15 m).
- A round on its way to a lit screen goes past the slackjaws in between (`gwkToScreen`).
- A kick sends them along the kick, low (about 5 m out, .5 m up), with a thud, a short hit-stop and dust (`gwkSmack`); a kicked body ploughs on through its neighbours.

## The screens

One table for the models and the logic: `NAPS` in `src/12xb_alleypuzzle.js` (place, height, size, tilt). The plate, the generator and the door are `NAPZ` there.

| screen | atlas slot | where |
|---|---|---|
| the billboard | 4 | far wall |
| square wall screen 'pillar' | 7 | left wall, z 14.5 |
| square wall screen 'big' | 8 | left wall, z 3.6 |
| vending machine | 9 | right wall, z -11 |
| square wall screen 'last' | 10 | back wall, over the plate (z -40) |

**Colin's ads** play on all of them: docs/ADS.md. The light each one throws takes the colour of its frame.

## Easy to swap

- **Behind the door (Colin, for now):** a service corridor (x -14 to -24, z 33.3 to 36.3) that ends at the closed back door of a MART, its light spilling round the edges and through a small window: `alpExit` and the last pieces of `alpLeds`. The shop, about 14 x 10 m, goes behind it; x -24.6 to -39, z 29.8 to 39.8 is kept clear (one skyline tower removed). Its front doors will open into the city.
- Models: `src/12xb_alleypuzzle.js` (`NAA.pz`): door, plate, cable, housings, loose props. This part drives them and owns every collision box.

## Containment (not fixed, Colin's call)

Wall runs reach 9.5 m from a run (measured on the near wall, which is 9 m), and by the code's own numbers 13.8 m off a double jump. The near wall (9 m) and the plaza's two shoulders (12 m) are low enough. Past them there is only a drop, which puts her back at the start.

## Lift, carry, throw (build C)

Code: `src/12z_gawkcarry.js`. Hold the interact by a slackjaw: she squats, gets her arms round him, heaves him to her chest, staggers back, dips under and presses him over her head (1.25 s). She walks heavy with him: slow, short steps, knees bent; he wobbles a beat behind. The flick or fire is a two-handed throw-in: lean back, step, whip forward (he leaves her hands at .3 s), follow through.

It is one pose layer over her clips (`gkcBody`), driven by tables of keys (`GKS`: lift, idle, walk, throw; the numbers are explained above the table).

**Colin's own clips:** four slots with the same names. `gkcSlot('lift', 'file.glb', { from, to })` (a Mixamo clip in `models/anims/reach`, or a path; from / to in seconds of the clip) lays the clip over her body; the keys then only carry the slackjaw and her hands. A clip is fitted to the slot's length: lift 1.25 s, throw .82 s with the release at .3 s; idle and walk loop. Try one live: `JAX.carry.slot('lift', 'Picking_Up_Object.glb')`.
