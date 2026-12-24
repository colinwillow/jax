# THE RACE GARAGE: from picking to GO in one shot (`?sb=racegarage`)

Colin (Dec 24): the garage is UNDERGROUND. Everybody picks in their own bay, drives out onto a round plate and finds the others there. The plate rises and turns; an iris opens in the ground, the plate comes up through it, the ring opens into the starting row, the cars roll off, the iris shuts "like a puck". The loading hides in it.

![plan](../images/reference/bigpush/racegarage/plan.webp)
![storyboard](../images/reference/bigpush/racegarage/storyboard.webp)

(The plan is cut from the real shapes: `python3 tools/racegarage/plan.py out.webp`, 4 s. The storyboard shows the older idea, a hall ON the track with a big door: only its mood still counts.)

## What is where
| file | what |
|---|---|
| `src/12zzzzz_rgkit.js` | the shapes and how they move, no game in it: `rgBuild(material)`, `rgPose(R, state)` |
| `src/12zzzzz_racegarage.js` | the game: seats, picks, bots, getting in, driving out, the arrival, the camera, input |
| `tools/racegarage/view.mjs` | the shapes without the game in 3 s |
| `tools/racegarage/strip.mjs` | a strip of the sequence from a live page |

## How it goes
1. **PICK**, each in their own bay (`S.ph` 'bay'). NEXT = get in, the door folds up, drive onto the plate, nose in ('in' -> 'on'). CHANGE reverses back in ('back').
2. On the plate you wait, look around (drag / right stick), the others come out of their doors one by one. Everybody 'on' = the arrival starts.
3. **The arrival** is a piece of its own: `RGARR.iris = { end, roll, stops, snd, pose(T) }`. A dropship for the battleground would be another one. (Its camera still lives in `rgCamPose`: move it in when the second one comes.)

| seconds | |
|---|---|
| 0.3 to 3 | the iris slides open: eight wedges, each along its neighbours, so shut has no gap |
| 0.9 to 5.2 | the plate rises 13 m and turns 45 degrees |
| 5.4 to 7.5 | the ring opens at the front into the row |
| 7.6 to 12 | the cars roll to their boxes; the camera stays behind the hole |
| 8.8 to 11.25 | the ring folds back and sinks, the iris shuts, the puck comes up flush; the camera follows over it |

A tap jumps to the next stage.

**OWN BAY / ALL IN THE RING**: test menu (PICKING) and perf VEHICLES (RACE GARAGE). Default OWN BAY.

## Tricks to know
- **The hole in the road**: a disc over it writes "far" into the depth (its test must be ALWAYS: the test takes the depth the shader writes), then the garage is drawn after everything else (every group in it has renderOrder 9). The sea plane lies higher than the hall's floor, so it is hidden while the hole is open.
- Camera under the road = only the garage and the sky are drawn. Above: the hall's walls go, then the hall.
- Needs about 30 m of flat road, 24 m wide (hole 22.8 m).

## Online (proposed Dec 24, no answer yet)
`rgPick(seat, { h, r, l })` is the one door for every pick. Messages: `pick` (hero, outfit, ride, paint, ready), `go` (seat order + seed, the host's), `in` (my track is ready), `race` (the moment of GO). Seat = lane = grid box.

## Into the race (step 3): no page change
The page is the race's own (`sb=roads&fun=1&race=1&rg=1`, 15j_racemode); its film is replaced by ours.
- The ring's three bots ARE three of its five rivals (`RGBOX`: seat -> box on the grid); the other two wait in the front row.
- While you wait on the plate your pick is put on for real (`rgReal`: hero, then ride). The arrival waits for it.
- When it starts, the real grid is set up unseen (`rgRaceOn`). At the end the real cars take over in one frame (`rgGive`), standing exactly where the copies stood. The hall is freed; the shut iris stays (2 draws).
- The three rivals keep their real faces until they are 60 m off; the race's own driver is one small figure for all.
- The game's camera does not run while `DBG.camHook` is set and needs 1.15 s to come round: so the hook goes at the swap, and only the PICTURE is held and blended (`rgCamGive`).
- The page's own parked buggy stood in the middle of the grid: it is put on the grass.
- AGAIN after the race = the race's own AGAIN (no garage).

Checked: a whole lap by the autopilot after it (`tools/race/lap.sh`), finish, places, 0 errors.
Measured (headless, software drawing): hall built in 180-350 ms, a ring car 100-126 ms, hero + ride put on 58 ms; textures in the scene about 88 MB by counting pixels (138-145 textures). No phone yet.

![to go](../images/feedback/racegarage/3_to_go_sideways.webp)
![to go, upright](../images/feedback/racegarage/3_to_go_upright.webp)

## The show, second pass
- Iris opening: the camera is low behind your car and looks up over it at the blades, goes up through the hole ahead of the plate, then back over the road.
- Waiting on the plate: the view drifts over the others by itself until you touch.
- The shut iris lies 2 cm above the solid road (measured at 24 points; 2 of them, outside the middle, read 21 cm BELOW another surface). So it has no collider of its own: wheels and grenades should rest on the road under it. Not tried with a real grenade.
- PLAY > RACE on the fun track opens this garage first. Test menu, VEHICLES: "RACE STARTS: IN THE GARAGE / ON THE GRID" (`jax.racegarage`). THE PEAK and CUBE RACE start as before.
- Online: seats, grid boxes and the clock come from 15l_netrace (same four boxes). Not joined yet.

Triangles upright: 125-175k underground, 208-224k on the road, but up to 259k for a moment as the camera comes out of the hole (T 3.6) and 236k just before the swap (T 13.4). The budget is 220k.

![the show](../images/feedback/racegarage/4_upright.webp)

## Not there yet
- The track building itself ahead of you.
- The real pickers + the track menu (4), the look (5).
- If you pick the same hero as a rival there are two of them.
- 8 players (a second plate); THE PEAK and other tracks.
