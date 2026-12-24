# BUILDINGS YOU CAN GO INSIDE

Kind CITY PIECES. One building = one file `src/inside/<id>.js`; they share `src/inside/kit.js`. Neither is loaded until a building is asked for: only the small hook part `src/12zzz_inside.js` is in PARTS.
Look at one: `?sb=<id>`. Showroom row: `inside-<id>` (a doll's house; OUTSIDE puts the street side on).

## Add a building
1. `INS.rooms` in `12zzz_inside.js`: `id: ['NAME', 'SUBTITLE']`. Sandbox: a row in `SANDBOXES` and `SBF` (`10_update.js`), `SBISO.list` (`00_core.js`).
2. `src/inside/<id>.js`: `export default K => ({ id, W, D, H, atlas, build, fine, out, init, tick, lamps, floor, glows, outLamps, hit, moves })`. The arcade is the example.
3. Views for the test tool in `tools/inside_views.mjs`.
4. Place it anywhere: `INS.open(id, { x, y, z, q })` (q = quarter turns), `INS.kit.drop(R)`.

## How it works
- Space: the sill of the front door is 0, z goes into the house, x sideways, y 0 is the floor. Everything (solids, light, items) is written in that space; `K.world` / `K.local` translate.
- **The paint** (docs/PAINTED_STYLE.md): `python3 tools/inside_pack.py <id>` packs a building's art (8 x 4 cells of 256) from painted masters into `textures/inside/<id>.webp`; one line per cell, so a picture is swapped there and the building's code stays as it is. In the building: `sheet: '<id>'`, `K.cell(n, x0, y0, x1, y1)`. A paint, wall, planks, tiles or shutter takes its strokes and chips from `textures/inside/surfaces.webp` (the shared `surfaces_painted`, made grey so that the thing's own colour comes through; its clear part = bare chips). `carpet: [cell, cell]` = a painted floor. `B.face(...)` = a lump that wears a painted face.
- One shader and one painted sheet for the whole building. The kind number says what a face is: 0 paint, 1 floor, 2 wall, 5 light, 6 picture, 7 glowing picture, 8 glass (list: head of `kit.js`).
- Light: lamps are baked with shadows into a 0.5 m 3-D grid (about 0.1 s). Lamps with `w: 1` belong to a second grid that fades in with `R.pw` (the building waking up). Daylight comes through lamps with `sky: 1`.
- Items: up to 64 things with a power, a crack, a frame and a flash of their own, without a draw of their own.
- Inside and outside are three meshes. Doors and holes decide which are drawn. They are hidden, never freed.
- Outer walls carry `nc`: the camera may pass them, and they are drawn from inside only. Everything else stops the camera at once; close to a wall it rises over her shoulder.
- The leaves of a house door (`out: 1`) are not drawn while she is inside and the camera stands in the door or before it.
- `K.take` gives a machine the controls and the camera (HEARTBURN); `K.offer` shows the prompt.

## Tool
`node tools/inside.mjs <id> <outdir>` with `VIEWS`, `TIMES`, `DO`, `FLT`, `WIDE`. `... serve` stays up (one boot, 70 s): `curl -d '{"out":"dir","AGAIN":1,"VIEWS":"door,hall"}' localhost:9690` reloads the building's files and takes frames in seconds. `SWEEP: 60` puts her in 60 random spots and says where the camera ended in or behind something solid.

## The buildings
### LAST LIFE, the arcade (`?sb=arcade`)
Paint pass after Colin's note ("atlases are very generic"): every cabinet side is one whole painting (Cyan, the dreamer, the robot with its lily, Kuro), painted marquees, screens, carpet, coin doors, dolls with stitched faces, SLEEP HARDER across the sleeping giant's shutter, the dreamer's face split by the front doors, the house sign and the murals; the small game is drawn with the painted screen's own things. Own sheet: `images/reference/bigpush/inside/arcade_sheet.webp`. Two rows of machines stand closer to the middle; the clerk leans its cheek in its hand; the view turns to the giant when it wakes (a tap ends it).
A hall of dying machines round one giant sleeping cabinet. One machine still works: HEARTBURN (move to catch hearts, tap to shoot bombs, pull down to leave). Each heart brings some light back; fifteen wake the giant: lids, teeth fold down, the shutter rolls up, and its mouth is the way to the back door. The bored robot at the kiosk throws prizes.
Ways out: front door, mouth (once awake), hole in the roof (balcony + double jump, or jetpack). Breaks: stools, crates, screens. Also: a dance floor that plays notes.
Cost, phone, whole frame with her: 45 to 57 draws, 104k to 133k triangles; the building itself about 43k.
Weak: the carpet's wet spots mirror less than in the picture; far cabinets repeat.

### LOST SOCK, the laundromat (`?sb=laundry`)
Picture: `images/reference/bigpush/inside/laundry.webp`; painted sheets: `laundry_sheet.webp`, `laundry_pile.webp`; frames: `images/feedback/bigpush/inside/laundry.jpg`. 12 m wide, 20 m deep, 9 m high outside; the whole front is one washing machine.
- 24 washers in two rows on both sides, two painted whirls of washing that turn; some dead, some leaking foam. Hit one: the glass cracks, bursts, the water runs out, socks fly.
- OPEN the giant machine at the end: the drum slows, the water drains, the round door swings. Walk through the turning drum (floor .41 m) into the room of all lost socks: a mountain to climb (1.86 m), its king asleep on top. Come near and it sits up and throws socks; hit it and the crown flies off.
- THE THING TO DO: the robot on the bench has no head. The head goes round in the washer behind it. Break that window, run into the head to kick it home: within 1.9 m of the bench it hops back on (6 volts, a nod). A head that gets lost comes out of the washer again.
- Ways out: the front door, the back door behind the mountain (4.4, 20), the roof hole over the mountain (x -1.6..1.6, z 16.2..19.2).
- Camera: the giant's open door has a solid box a bit larger than itself, or the camera ends up behind it.
- 45-57 draws, 125k-157k triangles, one 2048 x 1024 sheet + the shared surfaces.

### HOTEL OF TUBES (`?sb=tubes`)
A shaft of 9.6 x 13 x 19.4 m, its walls a honeycomb of round sleeping tubes. Outside 12.7 m wide, 21 m high: the front is the same honeycomb, a pink tube to walk in through.
- **RING** the bell on the desk (tap, or hold the key): the clerk lifts its head, 15 windows sink into the wall one after another and 15 beds slide out, each 1.2 m above the last: a staircase from the left wall (x -4.8, z 8.9) across the back wall, round the shaft, out through the skylight. A shot looks up the shaft after them for 5.9 s; a stick, a jump or a shot ends it. RING again: they go back in, top first. Volts on the last bed.
- On the roof somebody sits in the bath. Ways out: front, the linen door (-1.2, 15.5), the skylight.
- Breaks: the windows below 5 m (pillows fall out), bags, the towel cart.
- `R.dir` 1 out / -1 in, `R.rg` seconds since the bell, `R.st[k]` the steps, `show(R, S, s)` one bed's state 0 .. 1. `COL` the sixteen columns, `who()` who sleeps where (-1 = a shut steel hatch: about half of them, or the wall turns into wallpaper).
- Checked headless: tap on RING; the whole climb by key presses, bed after bed to the roof (one fall, the test ran off a bed's end); front and back door; 40 camera spots on the floor clean, 8 on the beds looked at; day + night. Not checked: a real iPhone, gamepad, dream, the jetpack in the shaft.
- Cost: 44 to 76 draws, 91k to 168k triangles.
- `K.disc` caps are 'Y' (front) and 'y' (back), whatever way it looks.

### CHOP CHOP, the workshop (`?sb=chop`), later the garage's entrance
A hall of 18 x 18 x 8.8 m with a roller door 5.2 m wide (a car fits), a back door (6.6, 18) and a hole in the roof.
- **PAINT** (the box beside the booth, tap or hold the key): one job of 12.4 s. The wreck on the ceiling rail rides into the paint booth and comes out new; the car on the lift goes to the crusher with the shark's mouth and comes back as a cube you can kick (with volts); the lift lowers and lifts the painted one; the crane on the roof lets the next wreck down through the hole. Four paints in turn: shark, teal with the skull bonnet, yellow cab, acid green. A shot follows it; a stick, a jump or a shot ends it.
- `place(R, t)` puts everything at second t of the job: change the timing there and in `tick` (sounds, cube, sparks). `car(B, v)`: one shape, v -1 = the wreck, 0 .. 3 the paints; its belly at y 0, nose to +z (the parts are turned round). For the garage: `R.cars`, `VAR`.
- Breaks: tyre stacks, two tool cabinets, four paint barrels. A robot welds, nods off, and looks up when something is crushed.
- Checked headless: PAINT by a tap and the whole job; roller door, booth, back door on foot; up over the hanging car and out of the roof by jumps; 35 camera spots clean; 18 of 19 things break; day + night. Not checked: a real iPhone, gamepad, dream, standing on a car while it moves (it slides away under her).
- Cost: 46 to 67 draws, 85k to 118k triangles.

### BAD EGG, the diner (`?sb=diner`)
A tram that stopped here, 12.7 m wide, 20 m long, a cracked egg with a face on its roof. Outside it stands still; inside it rolls: the city scrolls past the windows, the lamps swing, every 34 s it brakes, stands and pulls out again (`R.v`, `R.x`).
- **ORDER** at the counter (z 6): the giant cook tosses the egg three times, slams it on a plate, the plate slides down the counter to her, **EAT** (health and volts). **PLAY** the jukebox: 9 s of music, the room pulses.
- Every broken thing makes him angrier (`mad(R, n)`); at 4 he turns red for 6 s and throws plates and pies at her. They do no damage.
- Breaks: stools, bottles, plates, windows, tickets, the pie cabinet, the jukebox. A guest sleeps in the soup.
- Ways out: front, back, the hatch in the roof (crate, fridge, double jump).
- Checked headless: ORDER, EAT and PLAY by taps; the rage; both doors on foot; up to the roof by jumps; 35 camera spots clean; 29 of 30 things break; day + night. Not checked: a real iPhone, gamepad, dream.
- Cost: 45 to 63 draws, 92k to 114k triangles.
- Picture kind 6.3 = 6.2 that scrolls: U is moved by the item's z.

### SPARE PARTS, the clinic for robots (`?sb=clinic`)
Outside a giant robot head with a bandage and two tired eyes that blink (12.7 m wide, 8.6 m, its sign to 12.2 m); in through its mouth, past the thermometer.
- **OPERATE** at the table: the surgeon on the ceiling rail takes the next heart (pink, amber, cyan, green) out of its tube, puts it into the open chest, welds, shocks twice; the heart starts, the room pulses with it, the patient sits up, looks at her and coughs out what the X-ray showed (duck, key, spring; and 3 volts). After 19.5 s its battery is flat and it falls back; the heart grows again in its tube. All of it is `R.op` in seconds, in `tick`.
- The back half of the table stands up by `REST` (.62 rad), so the open chest looks at the door; the patient falls back to that angle, not flat.
- `reach(m1, m2, s, t, side)`: two parts as an arm from s to the hand t. `bodyP(R, v, o)`: a point of the patient's body in the room, lying or sitting.
- Breaks: four jars (the head rolls out and can be kicked), four heart tubes (the heart falls out; a broken tube is new after 20 s and a heart grows in it), drips, stools, buckets of hands, monitor, X-ray, eye chart.
- Four small patients wait on chairs and turn their heads to the noise, or to her.
- Ways out: front, back door (3.6, 18), roof hatch (trolley, medicine cabinet, double jump).
- Checked headless: OPERATE by a tap, the whole operation, a second one with the next heart; both doors on foot; up to the roof by jumps; 35 camera spots clean; 20 of 20 things break; day + night. Not checked: a real iPhone, gamepad, dream.
- Cost: 47 to 63 draws, 94k to 118k triangles.

### DROOL, the club (`?sb=club`)
Outside the house is one loudspeaker (16.7 m wide, 11.7 m high, the sign to 16 m); its cone moves with the bass, and from 20 m away the music can be heard. A doorman, a red carpet.
- **The floor** (25 tiles, 25 items) shows the song: one column per instrument (kick, clap, hat, bass, tune), the height is how loud. One tile blinks **white** on the beat: step on it, the song gets one more layer (`R.en` .12 .. 1). The eighth is **the drop**: 11 s, the mirror ball comes down, confetti, 6 volts, everybody jumps, the octopus throws its arms up. Standing still lets it sink again.
- **NEXT SONG** at the mouth (three songs: `SONGS`, sixteenths; `step(R)` plays one; only sounds the game already has).
- The speaker wall is a face: two cones as eyes, lips, an octopus at the decks in its mouth. Eight guests in five kinds dance more the louder it is (`guest(n)`, `GUEST`); shoot one, it hops. A guest right before the camera is not drawn.
- Breaks: tables, bar stools, bottles, glasses, rope posts, small loudspeakers.
- Ways out: front, back door (-6.2, 20), stairs to the left balcony, a box, the hatch.
- Its own painted sheet: `images/reference/bigpush/inside/club_sheet.webp` (crowns painted out, one cell left out). No hero portraits on walls any more, here or in SLURP and YAWN (`docs/PAINTED_STYLE.md`).
- Checked headless: eight white tiles walked by key presses in 20 s, the drop; NEXT SONG by a tap; both doors on foot; up to the roof by jumps; 30 camera spots clean; all 18 things break; day + night. Not checked: how the music SOUNDS (nobody has listened to it), a real iPhone, gamepad, dream.
- Cost: 48 to 73 draws, 94k to 122k triangles.

### SLURP, the noodle kitchen (`?sb=noodles`)
A dark wooden house that wears a 12 m bowl of noodles as its roof. Inside: one pot, 7.4 m wide, and a cook who stirs it with an oar.
- **BOIL** (the yellow lever by the steps): five seconds, then the pot throws whoever is within 2.3 m of the egg in the middle out through the roof hatch. Above the bowl she is pushed the way she looks, so she lands beside the hatch. Four volts wait there. Timing: `T0`. The geyser is not drawn while the camera is within 2.9 m of its middle.
- The soup is hot: she hops out of it, no damage. Rafts to stand on: three eggs, a fishcake, a steel nut. The oar pushes her.
- The noodle machine stands to the side (`MX`), so its noodles do not hide the cook. Flat soup is drawn with `flat()`: triangles without an ink line, or it looks like a spider web.
- Breaks: steam baskets, stools, bowls, bottles, drying noodles, the tank with the eye.
- `R.g` belongs to the kit (the wall grid). A room must not use that name; the geyser's clock is `R.gy`.
- Its sheet: `images/reference/bigpush/inside/noodles_sheet.webp`.
- The roof bowl: cream glaze, two blue rings, red glaze running from the rim, two big half eggs.
- Weak: the painted floor cell is not used, its perspective is too strong.

### YAWN, the cinema (`?sb=cinema`)
The front is a mouth that yawns (teeth on a moving jaw, a uvula, two eyes with lids, the tongue is the carpet). Foyer with an usher and a bucket of popcorn that looks at you, a hall where everybody sleeps, and behind the screen a paper film set.
- **NEXT FILM** (left of the aisle, by the first step): the screen is twelve slats, each with a film on both sides; they turn one after the other. Four films, cells 16 to 23 of the sheet: `R.sl` holds two sets of slats, the set changes while a slat is edge-on.
- **Walk into the picture**: slats within 1 m of her open, and so do the ones between her and the camera, so the screen never hides her.
- **LAUNCH** (stand on the yellow stage): the rocket goes up through the roof, waits, comes back when nobody is on it (after 14 s at the latest). `stage()` moves the stage, its poles and its two solids; she is carried by moving `P.pos.y` with it.
- Own painted sheet: `images/reference/bigpush/inside/cinema_sheet.webp`. The black cell was a poster girl who looked too much like a known character: not used, not kept.
- For the next room: a solid made in `out()` for something on the roof starts at the ROOF, not at 0, or there is an invisible pillar in the hall. Parts that hang outside the front (`R.part` without `inn`) must be hidden while `R.in`, or the camera meets them when it stands in the doorway.
- Weak: the films are still pictures. The sleepers are simple.

`K.shot(R, seconds, from, look)`: a short camera shot when something big happens out of her view (hotel, workshop).

## HANDOVER (Dec 24, 01:30 UTC): nine buildings done, this worker stopped
All in `images/feedback/bigpush/inside/`: arcade, laundry, tubes, chop, diner, clinic, club, noodles, cinema. `kit.js` now belongs to the METROPOLIS worker (buildings made in small steps in the live city).

**Asked for and NOT done:**
1. (done for LAST LIFE and LOST SOCK, Dec 24: carved street art, `'on'` and `'in'` in `tools/inside_pack.py`; the marquees DROOL RACER and ROBOT LILY keep their tiny drivers) HOTEL OF TUBES, CHOP CHOP, BAD EGG and SPARE PARTS were not checked for the same rule.
2. HOTEL OF TUBES: a forgiving climb (wider landings or a lip at the corners; a fall lands on something that bounces her back to the last bed), tested with the stick.
3. Showroom rows of LAST LIFE and LOST SOCK: a dark box seen from behind. Leave out the front wall and the thin rails, turn the row (`yaw`) so the star wall faces the first view, start it lit. Probably true for the other rows too.
4. (done, see IN SMALL STEPS)

**Never checked for any building:** a real iPhone, a gamepad, the dream, the sounds by ear (the club's songs above all).

## IN SMALL STEPS (`at.slow`, the live city)
A building with `city: 1` takes its compressed sheet there: `node tools/inside_ktx.mjs <id>` (1024 x 512, one byte a pixel, kept once loaded).
`INS.open(id, { x, y, z, q, slow: true, tex: 1024 })` makes a building without holding a frame. The building files need nothing for it:
- `build / fine / out / init` run at once, but their builder (`QB`) only writes the shapes down, each with its place; `pour` makes them, about 5 ms a frame. Whoever reads `B.P` and friends gets the real points (everything noted so far is made first). A geometry from `B.geo()` in `init` is empty until then: do not read it there.
- The light grid, the uploads and the first draw of each big mesh have frames of their own. `tex: 1024` shrinks the sheet off the main thread (2.7 MB instead of 10.7).
- `K.warm()` makes the two programs once and keeps them; the city calls it under its loading cover.
- `R.steps` = the longest stretch of each stage (ms); `at.on(stage)` is called at each step.
Checked Dec 24: all nine buildings the slow way and in one go give the same points, solids and light, number for number. Longest step 5 to 15 ms (the workshop's `init`); it was one stop of about 316 ms.
