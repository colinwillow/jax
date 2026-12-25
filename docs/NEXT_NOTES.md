# FOCUS UNTIL THE WEEKLY RESET: MULTIPLAYER (Colin, Dec 24)

> **THE BIG PUSH IS OVER (Colin, Dec 25).** The weekly limit was used up and he pressed the reset. From now on usage is spent carefully: nobody has free rein any more, neither the orchestrator nor a worker. A worker finishes the job it was given, reports, and then WAITS for a message. No next item, no extra pass, no new job without Colin's go.

Colin: the rest of the allowance goes into multiplayer: maps that look, feel and play super cool; rock solid; levels that change, bend, break or move; interesting modes; building and robots that work really well; menus and online sync; racing, combat and the special modes and maps.

| area | who | first |
|---|---|---|
| online battles | ONLINE BATTLES | Mother Match with a friend |
| racing with people | RACING | same places, items and result on every phone; one moving piece per track |
| moving maps | MAPS THAT MOVE | shared kit, docs/MOVING_MAPS.md |
| big map | LONGWAVE | grey and drivable |
| battleground | BATTLEGROUND | fights inside budget, fair, the car worth it |
| robots | ROBOT TEAMWORK, BIG ONES, THE PIT | carry, drop, ride; the pit |
| menus | ONE MENU | alone / online / friends for every mode |
| speed | PERFORMANCE | the fullest match, no first-time hitches |

Paused until later: THE WORLD, the old city, new single-player places.

# Colin's notes, Dec 23 2026 (evening): NOT STARTED, he said "we don't need to do them right now"
Take them up after the weekly reset (Dec 23, 15:00 UTC). Tick with the build number.

1. [x: build 2899: start box + lamps, places, laps, result, race again] RACE + BLOW UP THE CARS, to film footage (first): on the race track, a little race against other cars, then shoot them and they blow up. Parts exist: `carsBreakHere()` (docs/BREAKAWAY.md), the rivals of the cube race's build 2.
2. [part: raised above the car + aims up / down by itself] CAR RETICLE further out: it sits over the car and can't be seen; it belongs well in front of the car. Check that the gamepad can move it up and down.
3. [x] CAR GUN, TOUCH: no vertical auto-aim while driving; flyers above can't be hit. It should aim up / down at targets while she shoots, as on foot.
4. [x 2893, not yet tried on a phone / a real pad] GAMEPAD, ON FOOT: running toward the camera while shooting, she fights between facing the shot and facing the run. She should face the shot and RUN BACKWARDS.
5. [x 2897, not yet tried on a phone / a real pad] ROLLERBLADES IN THE AIR: flipping, then jetpack or shooting: she keeps flipping. She should straighten out for both.
6. [x: build 2951: SELF-DESTRUCT, 12zzz_selfdestruct; 2907's teleporter stays as the OLD HELPER switch] TRACK RESCUE: the little helper that puts you back is too close to a known game's. His newer idea: off the track in a race = beep beep beep, the car explodes, re-folds out on the track; boost on the last beep = the bang throws it back (the last-second save). Possible second version, he likes it, NOT built: a giant sky-squid arm grabs the car and slams it back down on the track.
7. Track hives: he likes the little robots dropping things on the road ahead; shot ones drop power-ups. Keep both.
8. LATER: shooting from the car's fold-out turret while driving.

## Second round (same night, on the fun track with a gamepad), also for the morning
9. [x: build 2890] NIGHT RACES (first of these, "kinda hard to see" at night, he likes them): the road's edges light up. Glowing white lines, red + white kerbs that glow, a pink line, small lit markers every 10-30 ft that pop up / unfold or float beside the road at night. No glow balls; cheap (instanced, emissive).
10. [x] CAR GUN IS USELESS (with 2 + 3, urgent): RB while driving hits nothing: the shots seem blocked by his own car or go too low. The crosshair belongs ABOVE the car and out in front of it; bullets must never hit the car she sits in.
11. [x] GAMEPAD: right stick held UP in the car also shoots. It must not on a pad (RB shoots).
12. [x: build 2894] LANDING UPSIDE DOWN: a car flipped in the air no longer lands itself upright. It can land on its roof, and a button press flips it back over (as in Rocket League). It must NOT roll from plain driving: the wobble that never tips over is loved.
13. [x: build 2896] PEEL OUT: LT + RT held together = wheels spin, tail slides, smoke. Today it only reverses.
14. [x: build 2891] AIR FLIPS + BARREL ROLLS look cheesy, too fast: a boost up first, hang, then one slower, weighty flip, then the landing. Side rolls are a bit better than front / back.
15. Stick UP = wheelie is fine; stick DOWN stays the e-brake.
16. [ ] NEW MOTORCYCLES (he sends concept images in the morning: WAIT for them): the current one isn't cyberpunk or custom enough. Build a few out of our own separate pieces, like the hero cars, so they really transform and break apart, with guns on them. Do no more work on the old motorcycle.
17. [ ] GLOWING WAVE CRESTS (Dec 23, an idea, waits for his go): "the water still looks like water, but then you could have cresting glowing foam at certain parts", for certain NIGHT scenes. Picture: images/reference/water/glowing_wave_crest.webp (a thin, broken, blue-white line of light along a breaking wave, a soft glow under it on the water, everything else dark and real). The neon grid water is OUT: he prefers real, glossy water. Only the crest / foam glows, never the whole surface.

## Colin, Dec 24 (after playing the alley, the city, the garage and the showroom)
Being worked on: sideways view as high as upright; the camera's twitch on blades / boost / jet; the car too bright in the city; no car choice in the main menu; the dressing room's layout and a clear way out; the helper robot and the boom box rebuilt so they fold; x-ray hints and electric screens in the alley; smoother reveal camera; racing online on all four tracks; the open world as THE BAY.

Kept for later (his ideas, not started):
- **TWO IN A CAR:** a friend rides along, like a warthog: someone on the back can turn a mounted gun in all directions while you drive. Maybe every vehicle takes two; some have a gun on the back. Comes after racing online is solid (needs a second seat in the ride record and online).
- **BATTLE LEVELS IN DIFFERENT SIZES:** small ones on foot, no vehicles; big open ones you drive across. Each with its own dynamic: platforms, switches, vantage points, power-ups, robots, towers, hives. After the first battleground plays well.
- **X-RAY GOGGLES AS THE HINT TOOL everywhere:** stuck = pull out the goggles and see which things belong together (power lines, glowing screens). The alley is the first.
- **THE EVIL SCREENS:** an AI has everybody glued to TVs; you shut the screens down. Could be the thread through the alley-size places.
- The ball game keeps the name SMASHBALL (Colin, Dec 24).
- Plain (undressed base) versions of the other heroes are coming from Colin, for outfits.

## Left over on Dec 24, for after the reset
- HOW TO PLAY: the looks pass is NOT done. Rooms still pale purple in DREAM; wanted: docs/PASSES.md, dark walls and floors, wet ground, one light on what she does next, beside the alley, all five rooms. A fresh worker.
- Grenades fall through the floor in the other opkit places (read from the code; mended only in the how to play). His rule: whatever is thrown always lands. Mend for all, test in three places.
- BATTLEGROUND: the player's side still wins a little too often (34 of 96, even is 24). docs/BATTLEGROUND.md says where to look.
- CITY HEART: two layouts drawn (docs/CITY_HEART_PLAN.md). Proposed to Colin: plan A again, with the tall houses staying and the places built into them. Waits for his yes.
- City streets darker and wetter, so the neon signs reflect like in the alley (an idea told to Colin, no yes yet).
