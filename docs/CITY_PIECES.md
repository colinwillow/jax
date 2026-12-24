# CITY PIECES: the shared table

Small places the size and quality of the night alley. Not in the live city yet: the city grid places them later. Rules: `docs/BIG_PUSH.md`, `docs/WORKERS.md`.
Every place: floor y 0 at its mouths, mouths 6 or 12 m wide, own sandbox `?sb=<id>`, a small version in the showroom (kind CITY PIECES). "Heading" = the way the opening looks out, in the place's own metres (x right, z into the place, y up).

## Open air (kit: `src/12zzzz_opkit.js`)

| Place | Link | File | Footprint | Mouths (middle, width, heading) | Light | To find or do | Cost near the start (phone, upright; whole frame with her) | State |
|---|---|---|---|---|---|---|---|---|
| THE NAP YARD | `?sb=napyard` | `12zzzz_opnap` | x -9..9, z -12..11 | (0, -11.8) 6 m -z; (9.7, -5) 6 m +x | pink sign, amber pods, one acid lamp | shoot the king's clock crown: it rings, the pods stir, his chair walks off the hatch it sat on (loot) | ~65 draws, ~190k tris | look rounds done, headless only |
| THE CAR WASH | `?sb=carwash` | `12zzzz_opwash` | x -10..10, z -17..25 | (0, -17) 12 m -z; (0, 25) 6 m +z (drive through) | acid sign, cyan inside, pink out | drive the dirty car in: the belt takes it, brushes, suds, rinse; first time clean, every time after another paint (worn, not saved) | ~65 draws, ~155k tris with the car | look rounds done, headless only |
| THE STAIR ALLEY | `?sb=stairalley` | `12zzzz_opstair` | x -6..6, z -14..25, climbs to y 7.2 | (0, -14) 6 m -z, y 0; the top is a dead end | violet eye above, amber lanterns up the lane | shoot the eye: it goes red, the lanterns die one by one, UP IS DOWN swings upside down, it shuts, the door under it opens (loot) | ~55 draws, ~110k tris | look rounds done, headless only |
| THE CANAL ALLEY | `?sb=canal` | `12zzzz_opcanal` | x -8..8, z -14..26; the canal bed is at y -2.5 (needs a hole in the ground) | (0, -14) 6 m -z; (-5, 26) 6 m +z, both y 0 | acid green from the leak and the arch, one orange lamp on the quay | hit the red valve: the leak stops, the canal runs empty, his living room stands there (loot); after ~25 s the pipe swells and bursts again | ~45-80 draws, ~100-170k tris | look rounds done, headless only |
| THE ROOF LAUNDRY | `?sb=rooflaundry` | `12zzzz_oplaundry` | a roof x -8..8, z -15..13, y 0 is the roof (put it on a building about 26 m high) | no street mouth: the red stair door at (-4.7, -4.4) heading +x | teal machines, red door, a pink billboard behind | hit the red box: the clothes carousel spins up, the washing stands straight out, money flies off (loot), the man in the sling never looks up | ~50-85 draws, ~70-130k tris | look rounds done, headless only |
| THE NOODLE LANE | `?sb=noodlelane` | `12zzzz_opnoodle` | bent: x -6..4.4, z -14..18, then x up to 12 at z 12..18 | (0, -14) 6 m -z; (12.2, 15) 6 m +x | amber bar, red lanterns, a neon bowl, magenta at the bend | ring the bell on the bar: the cook throws a bowl, it lands on a guest as a hat; three rings, three hats (loot the first three times) | ~50-70 draws, ~105-215k tris | look rounds done, headless only |
| THE SCRAPYARD CORNER | `?sb=scrapyard` | `12zzzz_opscrap` | x -10.4..10.4, z -14..16.4 | (0, -14) 6 m -z; (-10.4, -7) 6 m -x | one sulphur floodlight, violet dark, red tail lamps | shoot the eye or the claw of the sleeping crane: it wakes, grabs a wreck, squeezes it into a cube, drops it (loot), dozes off | ~55-70 draws, ~75-200k tris | look rounds done, headless only |
| THE DEAD PLAYGROUND | `?sb=playground` | `12zzzz_opplay` | x -10..10, z -14..15 | (0, -14) 6 m -z; (10, -4.3) 6 m +x | one crooked magenta billboard over violet | press the green button: the rocket slide counts down, flies, bonks the billboard (loot), lands; the board hangs more askew each time. Roundabout, horse, duck, see-saw react to shots | ~50-70 draws, ~95-180k tris | look rounds done, headless only |
| THE PARKING DECK | `?sb=parkdeck` | `12zzzz_oppark` | x -6.2..10.2, z -14..16.2, floor ends in a jagged edge between z -5 and 11.6; needs ~30 m of free drop on its -x side | (1.5, -14) 6 m -z; (10.2, 6) 6 m +x | cold white tubes against a burning orange city | shoot the car that hangs over the edge: it falls, the pay machine pays out (loot), the VALET hoist brings it back up. Trolleys roll when hit, also over the edge | ~45-60 draws, ~75-130k tris | look rounds done, headless only |

The older blockout in the live city (`12zq_napyard`) is untouched; this is a new, smaller one.

## How the open-air kit works

- A place = one `opDef(id, { bounds, spawn, build(A), tick(A, dt), views, ... })`; the head of `12zzzz_opkit.js` lists what `A` can do. Shapes shared by places: `12zzzz_opshapes.js`. Slackjaws, sleepers: `12zzzz_oppeople.js`. Sandbox registration: `SANDBOXES` + `SBF` in `10_update.js`, `SBISO.list` in `00_core.js`.
- `opBuild(id, [x, y, z], quarterTurns)` builds one anywhere, `opDrop(A)` takes it away. The still place is one draw, each moving part one, air one, rain one. 12 lights at most, 8 glare rectangles, one still shadow map (1024) of the key lamp by night, of the sun otherwise.
- **Colours are linear.** A warm lamp is `[1, .30, .08]`, not `[1, .6, .4]`; pale numbers wash out.
- Four times come from the street's clock (`TIME.mode`).
- Tools: `tools/oplive.mjs` (boots once, then rebuilds a place and takes frames in seconds: use this for look rounds), `tools/opshot.mjs` (a clean boot, frames, cost).
- `JAX.op`: `stand(x, y, z, yaw)`, `cam({cam, at, fov, her})`, `hit(x, y, z)`, `time('DAY')`, `stat()`.

## Open air: handover

All nine open-air places are built, each with a sandbox, a showroom row and a sheet in `images/feedback/bigpush/openair/` (`minis.webp` = the showroom rows).

- **The small ones**: no fog, more light, a house seen from behind steps aside (`A.face`; `opHouse` uses it by itself), low walls. A place with a lid leaves it off when `A.mini`. A row may give `yaw` and `pit` (the showroom's camera when it opens).
- **A new place**: its own `src/12zzzz_op<name>.js`, then a line in `src/PARTS.txt` and in `index.html` (same order), `SANDBOXES` and `SBF` in `src/10_update.js`, `SBISO.list` in `src/00_core.js`. First look whether the link name is taken: `laundry` once clashed with the laundromat.
- **Looking**: `tools/oplive.mjs` for rounds, a clean boot at the end, `tools/showroom.mjs <out> op-<id> up,evening` for the small one. In `JAX.op.stand` give four numbers; a word puts NaN into the camera until the page is loaded again.
- **Not checked for any of the nine**: a real iPhone, texture memory, a gamepad, the sounds by ear. Also not: walking the stairs with the stick, the buggy through the wash, a trolley going over the deck's edge, shooting the playground's horse, duck, roundabout and see-saw.
- **Weak**: the street stubs outside the side mouths are dark (noodle lane, playground); the deck's city looks dull by day; the scrapyard's far car walls are plain.
- **All four reference pictures are used up.** Ideas in the same spirit, not started: a bus stop where the bus never comes, an underpass market, a dry fountain square, a tram that became a bar.

## Buildings you can go inside (kit: `src/inside/kit.js`, doc: `docs/INSIDE.md`)

| Place | Link | File | Footprint | Mouths (middle, width, heading) | Light | To find or do | Cost near the start (phone, upright; whole frame with her) | State |
|---|---|---|---|---|---|---|---|---|
| LAST LIFE, THE ARCADE | `?sb=arcade` | `src/inside/arcade.js` | x -9..9, z -1..18.4, 14 m high | doors, not 6 m mouths: front (0, 0) 3.2 m -z; back (0, 18) 2.6 m +z; hole in the roof | green eyes, pink crown, amber kiosk, violet shaft through the roof | play the one machine that works; 15 hearts wake the giant, its mouth opens the way out the back | 46 to 56 draws, 97k to 130k tris | finished, headless only |
| LOST SOCK, THE LAUNDROMAT | `?sb=laundry` | `src/inside/laundry.js` | x -6.4..6.4, z -0.8..20.4, 9 m high (washing line on the roof to 12 m) | doors: front (0, 0) 2.7 m -z; back (4.4, 20) 2.2 m +z; hole in the roof | cyan and green washers, pink lamp, amber in the hidden room | OPEN the giant machine and walk through its drum to the king of lost socks; give the robot on the bench its head back | 45 to 57 draws, 125k to 157k tris | finished, headless only |
| HOTEL OF TUBES | `?sb=tubes` | `src/inside/tubes.js` | x -6.9..6.9, z -1.1..16.3, 21 m high (aerials to 24 m) | doors: front (0, 0) 2.7 m -z; back (-1.2, 15.5) 2.0 m +z; skylight | amber, cyan and pink windows, a pink tube in the middle, violet from above | RING the bell: 15 beds slide out into a staircase to the roof | 44 to 76 draws, 91k to 168k tris | finished, headless only |
| CHOP CHOP, THE WORKSHOP | `?sb=chop` | `src/inside/chop.js` | x -9.4..9.4, z -3.8..18.8 (a car sticks out of the front, 6 m up), 11 m high (crane on the roof to 17 m) | roller door front (0, 0) 5.2 m -z, a car fits; back door (6.6, 18) 2.0 m +z; hole in the roof | pink from the paint booth, amber lamps, green screen | PAINT: a wreck gets painted, the old car gets crushed to a cube, the next comes through the roof | 46 to 67 draws, 85k to 118k tris | finished, headless only |
| BAD EGG, THE DINER | `?sb=diner` | `src/inside/diner.js` | x -6.6..6.6, z -1..21.2, 7 m high (egg on the roof to 11.5 m) | doors: front (-0.6, 0) 2.4 m -z; back (-0.6, 20) 2.0 m +z; hatch in the roof | pink tubes, amber lamps, blue from the windows | ORDER an egg from the giant cook, EAT it; break too much and he throws plates; PLAY the jukebox | 45 to 63 draws, 92k to 114k tris | finished, headless only |
| SPARE PARTS, THE CLINIC | `?sb=clinic` | `src/inside/clinic.js` | x -7.5..7.5 (the ears), z -4..19.3 (the thermometer), 8.6 m high, sign to 12.2 m | doors: front (0, 0) 3.4 m -z; back (3.6, 18) 2.0 m +z; hatch in the roof | green tubes, surgeon's white, four coloured tubes | OPERATE: a heart for the patient, it sits up and coughs out a duck | 47 to 63 draws, 94k to 118k tris | finished, headless only |
| DROOL, THE CLUB | `?sb=club` | `src/inside/club.js` | x -8.6..8.6, z -4.6..21.3 (the red carpet), 11.7 m high, sign to 16 m | doors: front (0, 0) 2.6 m -z; back (-6.2, 20) 2.0 m +z; hatch in the roof | pink, cyan, violet; the floor in five colours | step on the white tile eight times: the drop; NEXT SONG | 48 to 73 draws, 94k to 122k tris | finished, headless only; not listened to |
