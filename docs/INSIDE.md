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
- One shader and one 1024 sheet for the whole building. The kind number says what a face is: 0 paint, 1 floor, 2 wall, 5 light, 6 picture, 7 glowing picture, 8 glass (list: head of `kit.js`).
- Light: lamps are baked with shadows into a 0.5 m 3-D grid (about 0.1 s). Lamps with `w: 1` belong to a second grid that fades in with `R.pw` (the building waking up). Daylight comes through lamps with `sky: 1`.
- Items: up to 64 things with a power, a crack, a frame and a flash of their own, without a draw of their own.
- Inside and outside are three meshes. Doors and holes decide which are drawn. They are hidden, never freed.
- Outer walls carry `nc`: the camera may pass them, and they are drawn from inside only. Everything else stops the camera at once; close to a wall it rises over her shoulder.
- `K.take` gives a machine the controls and the camera (HEARTBURN); `K.offer` shows the prompt.

## Tool
`node tools/inside.mjs <id> <outdir>` with `VIEWS`, `TIMES`, `DO`, `FLT`, `WIDE`. `... serve` stays up (one boot, 70 s): `curl -d '{"out":"dir","AGAIN":1,"VIEWS":"door,hall"}' localhost:9690` reloads the building's files and takes frames in seconds. `SWEEP: 60` puts her in 60 random spots and says where the camera ended in or behind something solid.

## The buildings
### LAST LIFE, the arcade (`?sb=arcade`)
A hall of dying machines round one giant sleeping cabinet. One machine still works: HEARTBURN (move to catch hearts, tap to shoot bombs, pull down to leave). Each heart brings some light back; fifteen wake the giant: lids, teeth fold down, the shutter rolls up, and its mouth is the way to the back door. The bored robot at the kiosk throws prizes.
Ways out: front door, mouth (once awake), hole in the roof (balcony + double jump, or jetpack). Breaks: stools, crates, screens. Also: a dance floor that plays notes.
Cost, phone, whole frame with her: 45 to 57 draws, 104k to 133k triangles; the building itself about 43k.
Weak: the carpet's wet spots mirror less than in the picture; far cabinets repeat.
