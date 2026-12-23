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

## Handover (Dec 23, stopped on the orchestrator's word)
1. **Folding road + crumbling bridge: written, NEVER RUN.** `docs/wip/track_pieces_moving.patch` (`git apply` it; if index.html / PARTS.txt refuse, add `12zzx_piecemove` before `12zzx_pieces` by hand). It passed the syntax check only: no drive, no picture. It adds `src/12zzx_piecemove.js`, `R.hole(s, a)` in the rides (no road there now: she drops through), the two pieces on the strip and two showroom rows. First: load the strip, `pcRun('fold', 30)`, `pcRun('bridge', 30)`, slow ones too, then look. Reference: `sheet_moving.webp`.
2. **The tube's cost**: 231k triangles upright on the strip with the next pieces behind it (budget 220k). The tube alone in the scene drew 156k. Its own 56k: skin 17.6k, rings 12k, legs 5.9k, lamps 5.6k. Ways: a coarser skin (`across` 1.6, 2 m steps) and a far version of a neighbour's skin, which is always drawn whole.
3. **The three showroom rows: NOT YET** (the showroom worker's check, Dec 23; no errors, 7 to 12 draws). Too small and low in the frame: show a short stretch twice as large (one bend; one mouth of the tube), not the whole road. Half pipe and tube look alike: turn the petals and the high walls with the light masts to the camera (`yaw`, docs/SHOWROOM.md). The road is flat pale grey there: `rideSkin` uses a plain material in the showroom (`R.show`), so it needs dark worn asphalt and kerbs that read. All in `pieceShow` (`12zzx_pieces.js`) + `rideSkin`. Still open too: no real phone, no thumb.
4. Then: loop through a broken building, water gate, giant fan (both sheets have them), and **the ball track**: first the layout from three sides + the table of beats every 5 s, then a grey drive (`docs/CUBE_TRACK.md`, "Later: the ball"). Nothing of the ball is started. The cube race's look and feel has its own worker ("cube race look"): don't touch `12zzy_cbr*`, `12zzz_cbrlook`, `12zzzz_cbrrace`; ask them if the ball needs a change there. 2 of 4 pictures are left.
5. Working fast: hold a page open, `pcRun(id, v, { at })` then `/__shot`. The ride's camera runs in the draw loop, so stepping without drawing leaves it behind; `at` settles it.
