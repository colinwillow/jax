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
