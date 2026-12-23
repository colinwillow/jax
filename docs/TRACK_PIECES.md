# TRACK PIECES: showpieces for any track (`?sb=pieces`)

Colin: "one at a time, finished and fun alone in a short test strip". References: `images/reference/bigpush/tracks/sheet_rides.webp`, `sheet_moving.webp` (2 of my 4 pictures used).

**Play it:** `?sb=pieces` (all pieces on one lap over water), `?sb=pieces&p=cork` puts that piece first. Perf panel, VEHICLES/ROADS: TRACK PIECE: GO TO ... In the water = the drone brings the car back to the run-up. Showroom: LEVEL PIECES.

| file | what |
|---|---|
| `src/12zzx_rides.js` | A road that leaves the ground plane. A RIBBON = a line of frames over a GP gap of a road + a cross-section (flat, curled up, a tube). `rideAdd({...})`, options at the head of the file. Any car, the truck, the bike; idle when there is no ribbon |
| `src/12zzx_piecekit.js` | The painted steel round it: parts (`PCK.G.*`), instanced (`pckSet`, `pckPut`), or bent along a ribbon into one mesh (`pckBend`). The weapons' atlas + the flight's shader: no new texture, no new program |
| `src/12zzx_pieces.js` | The pieces (`PCS.*`), the test strip, the showroom rows |
| `tools/live/pieces.js` | On a held page (`tools/live/page.mjs . 9811 "roads&pc=1"`): `pcRun(id, v, {car, x, thr, secs, at})` drives one without drawing |

**On another track:** a straight of `PCS.<id>.len` metres with `gap: 1` and no walls, then `pieceAdd('cork', r, i0, i1)` once the road stands (i0, i1 = the samples at its two ends). It needs about 34 m of free space to each side and water or a pit 2 m under the road. It is solid for grenades, shots and feet by itself. Build it when the track is built, not at boot.

## 1. THE CORKSCREW (120 m)
The road climbs off the water, winds once round and sets her down again. Six C-shaped hoops hold it, each on two hydraulic legs. **Every hoop has two fingers that hang open; they bang shut over her one after the other as she comes,** the slits light up ahead of her, the legs give under her weight, a shot makes a hoop rock.
- Forgiving on purpose: it holds her above 11 m/s, a climb costs half, hands off she ends on the middle line. Slower than that and upside down = she drops, TOO SLOW.
- Tuning: `mag, gk, str, minV` in `PCS.cork`.

## 2. THE HALF PIPE (210 m)
The road's sides roll up into walls 8 m high. Carve up one, fly over the lip, turn over in the air, come down in it and up the other. A long flight gives a little boost and says how long it was. Life: flaps along both lips clap in a wave beside her, seven stadium lights turn after her.
- `edge: 'lip'`; `str` keeps a held stick from turning her round; where the wall isn't up yet the lip is a kerb. RBN.air = the pull in the air.

## 3. THE TUBE (240 m)
The road closes over her head; steer and she goes round the walls, over the roof and down the other side. Petals at both mouths fling open as she comes, light rings run ahead of her, two stretches are open cages with a wheel of blades turning round the outside (it speeds up near her, a shot spins it).
- `edge: 'wrap'`, `mag .82` (the wall holds her above about 20 m/s), windows = `PCKT.cages` + `skip` in the skin.

## 4. THE HOVER PAD (his idea, on the fun track since 12zzx_launch)
On the strip as it is: ramp, pad, the car folds to hover, a long flight to the road's other end.

## Cost (portrait 390 x 844, one piece in the picture, its own triangles)
cork 58k, half pipe 57k, tube 56k; 9 to 13 draws each. The whole picture on the strip: 143k to 231k triangles, 70 to 129 draws (the tube with the next pieces behind it is the 231k, 5% over the line; on a track with one piece it is about 175k). No new texture, no new shader program.

## Checked / not checked
- Driven by number: rambler, truck, bike, hero, buggy (cork); rambler, truck, bike (pipe, tube): slow, fast, stick held to a side, swinging. Grenades and bullets stop on every surface, a hoop reacts to a shot, the drone brings the car back.
- Not checked: a real phone; the feel with a thumb; rivals (nothing drives these pieces by itself yet: `rideAt(R, s, a, h)` gives them their place).
- Weak: from the seat inside the corkscrew the fingers are only seen at the top of the picture.

## Next
Loop through a broken building, folding road, crumbling bridge, water gate, giant fan (see the sheets), then the ball track.
