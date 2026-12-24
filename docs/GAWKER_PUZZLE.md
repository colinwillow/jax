# The slackjaw puzzle (night alley)

Code: `src/12z_alleypuzzle.js` (rules, plate, door, camera), the crowd in `src/12z_gawkers.js`. `?sb=nightalley`. Perf DEBUG: ALLEY PUZZLE ON / OFF (reload), ALLEY PUZZLE: RESET. Debug: `JAX.alp`.

Colin's idea: she is shut in the alley; the door beside the billboard opens only while the pressure plate behind her start is held down. The slackjaws are drawn to screens. Shoot their screen out and they shuffle to the next, until the whole crowd stands on the plate.

## The rules

- **Weight:** in pounds (LB): a slackjaw is 360, she is 120, a loose prop 18 (`ALP.kg`, `GWK.herW`). 2880 opens the door: a crowd of 8. She alone only shows what the plate does.
- **You can read it:** the SCALE on the back wall counts live, with a bar of 8 and the mark to reach; the cable lights PART of the way in proportion; the bar over the door shows the same share. The first body on it gets one short look at the scale and the lit piece (2.5 s, a tap skips).
- **Lock:** enough weight for half a second (standing or lying, so thrown ones count): it locks, green, for good.
- **What a slackjaw wants:** it stays with its screen until that goes dark. Then the nearest lit screen it can see from where it stands (in front of the glass, no wall between); if it sees none, the nearest lit one anyway. Lamps and neon signs do not count. Knocked down or thrown, it chooses again from where it gets up: thrown down the alley, it stays for the screen there.
- **Glued:** all of them stare at their screen, lit in its frame's colour; at a cut they sway together, at an ad's last frame they lean in (`gwkCut`).
- **The call:** when their screen dies they are lost in the dark for 1.5 s; then the next screen stutters on at twice its light, sweeps them with it and rings (`alpCall`); every head turns, then they walk. The watched screen stays the brightest, the others idle low, the lamps within 11 m of it draw in a little.
- **Never stuck:** the last screen comes back by itself after 6 s; every other dark screen comes back 60 s after the last shot, until it is solved. So any order works: shoot whatever they are watching, and only the last one always comes back.
- **The door:** two slabs, one sinks, one rises. It will not close on her or on a slackjaw, and it stays open while she is in the passage.
- **The plate** lies BEHIND where she starts (z -37.2, 2.8 x 2.6 m, room for 8): the opening view shows none of it. A slackjaw counts with half his belly over the edge; if a few stand on it and it is still short, the nearest one waiting beside it shuffles in.
- **The power story:** weight wakes the generator, light runs along the cable, the sign over the door goes from red NO POWER to green POWER with a ding, then the door opens. Off the plate: all of it back.
- **Camera (Dec 24):** the shared reveal camera (docs/CAMERA.md): the generator while the light runs off, a cut to the door as the light arrives, it opens, home. The ride below is the OLD one (perf CAMERA: REVEAL CAMERA).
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
| the big 16:9 screen 'last' (WEIGH TO WIN!, docs/ADS.md) | 10 | back wall, over the plate (z -40), 3.8 x 2.14 m |

**Colin's ads** play on all of them: docs/ADS.md. The light each one throws takes the colour of its frame.

## Easy to swap

- **Behind the door (Colin, for now):** a service corridor (x -14 to -24, z 33.3 to 36.3) that ends at the closed back door of a MART, its light spilling round the edges and through a small window: `alpExit` and the last pieces of `alpLeds`. The shop, about 14 x 10 m, goes behind it; x -24.6 to -39, z 29.8 to 39.8 is kept clear (one skyline tower removed). Its front doors will open into the city.
- Models: `src/12xb_alleypuzzle.js` (`NAA.pz`): door, plate, cable, housings, loose props. This part drives them and owns every collision box.

## Containment (not fixed, Colin's call)

Wall runs reach 9.5 m from a run (measured on the near wall, which is 9 m), and by the code's own numbers 13.8 m off a double jump. The near wall (9 m) and the plaza's two shoulders (12 m) are low enough. Past them there is only a drop, which puts her back at the start.

## Lift, carry, throw

Code: `src/12z_gawkcarry.js`. Hold the interact by a slackjaw: she squats, gets her arms round him, heaves him to her chest, staggers back, ducks under and takes him on her back (1.3 s). She carries him hunched over, knees bent, at 1.9 m/s, short slow steps; he wobbles a beat behind. The flick or fire is a two-handed throw-in: a dip, she straightens and heaves him overhead, leans back, steps, whips forward (he leaves her hands at .52 s), follows through (1.04 s in all).

It is one pose layer over her clips (`gkcBody`), driven by tables of keys (`GKS`: lift, idle, walk, throw; the numbers are explained above the table).

### Clips for Colin to record (motion capture)

Someone hauling something truly heavy: a full duffel or sandbag of 25 to 40 kg, about 1 m long, held across the back. Face one way throughout, start and end each clip as written, so they join up.

| slot | what | length | starts | ends |
|---|---|---|---|---|
| `lift` | squat, arms round it, heave to the chest, stagger a step, duck under, settle it across the back | 1.5 to 2.5 s | standing, relaxed, the load upright at arm's length in front | hunched, knees bent, load across the upper back, both hands on it beside the shoulders (POSE A) |
| `idle` | standing under it: breathing hard, small shifts of weight | 3 to 4 s, loops | POSE A | POSE A |
| `walk` | trudging straight ahead, slow, heavy, 4 full steps (2 left, 2 right). On a treadmill or on the spot is fine | 2 to 3 s, loops | POSE A, left foot just landed | the same, left foot just landed |
| `throw` | small dip, straighten and heave it overhead, lean back, step in with the left foot, whip forward, let go, follow through, recover | 1.2 to 2 s | POSE A | standing, relaxed, hands empty |

Good to have later: `put down` (POSE A to standing, 1 to 1.5 s) and `turn` on the spot under the load (90 degrees, left and right). They have no slot yet.

Deliver as FBX or GLB on a Mixamo skeleton (names `mixamorig...`), 30 fps, one clip a file, no root motion needed. Tell me at what second the load leaves the hands in `throw`.

`gkcSlot('lift', 'file.glb', { from, to })` puts a clip in (a file in `models/anims/reach`, or a path; from / to = the part to use, in seconds). The clip then moves her body; the keys only carry the slackjaw and her hands. It is fitted to the slot's length (lift 1.3 s, throw 1.04 s with the release at .52 s; idle and walk loop at their own speed). Those lengths change with his timing: `GKC.liftT`, `GKC.relT`, `GKC.swT`. Try one live: `JAX.carry.slot('lift', 'Picking_Up_Object.glb')`.

## Who may talk (every speech bubble in the game: `sayGate` in `src/12g_hublife.js`)

- A bubble shows only when she is close (5.5 m; the hologram 3.6), the speaker's head is in the picture, and nothing solid stands between the camera and that head (`sayClear`, every sixth frame, for somebody close only). It fades as she walks off, looks away or goes round a corner. The voice blip asks the same (`saying(id)`).
- Used by: the little robot at the alley's door, the hub's characters, the hatch's hologram. A new talker calls `sayGate(who, headPoint)` each frame and multiplies his bubble's opacity by it.
- The door robot never talks from the tunnel or the shop, wherever he or she is.
