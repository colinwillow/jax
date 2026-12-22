# LOCKED DOORS ANSWER HER (src/12xi_doors.js)

One helper for every door that leads nowhere:

```js
lockedDoor([x, y, z], facing, [right, up, out], { name, w, h, stand, who, body, off })
```

- `[x, y, z]`: middle of the door's face, at the height of the floor in front (world). `facing`: turn of its outward normal (0 looks to +z, PI / 2 to +x).
- handle: metres from that point; `right` as seen by someone facing the door.
- `w`, `h`: the leaf (the prompt's reach, where the dust falls from). `stand`: how far out she stands (.66). Keep her clear of the door's own collider.
- `who`: what answers every third try on that door: `dog`, `flush`, `closed` (WE'RE CLOSED), `tv`, `peep` (a spy hole's slide; sound only so far).
- `body(j, dip, D)`: called every frame while it shakes. `j` = metres the leaf jumps along its normal, `dip` 0..1 = the handle. `off(D)`: once, when it is still again. Leave both out and the door itself stays still; the rest works.
- It returns `D`; `D.off = true` turns one door off (out of sight, open...).

What happens: the shared ring says TRY (tap it, or hold as before); she steps up, left hand on the handle (measured, she leans for what her arm lacks), two rattles, dust, clunk, then an inked symbol by her head (never the same twice running). Auto-cover (07e) is held off beside a door: it turned her back to it.

The alley registers its own three back doors and the roller shutter (`lkdAlley`): leaf and handle are index-only meshes on the pack's vertices, made on the first frames, shown only while they shake (+1 to +2 draws for .5 s, no new program).

Perf MISC: LOCKED DOORS. Debug: `JAX.doors.try(i)`, `.pop(i)`, `.answer(i)`, `.LKD.hold = seconds` freezes a try. Test: `node tools/alleydoors.mjs <outdir>`.

## The symbols (2711 was too big on the screen; now things in the world)
Extruded ink shapes with real thickness: a symbol is .27 m tall (never bigger than her head), up and to the side of her head; the bubble is .8 m wide, on the door. Real perspective, hidden by what stands in front, fogged, self-lit. One plain vertex-colour material, warmed under the loading cover; 1 draw while it shows. `o.bub: [right, up, out]` moves the bubble on a door. New shape = one function in `LKS` on a 100-unit sheet.

## The answers
`dog` and `tv` are CC0 recordings (audio/CREDITS.txt, `tools/sfx_real.py doors`), fetched when she first stands at such a door; the made ones play if they are missing. `LKD.ansT` = seconds of the last answer (12zp_doorlines waits for it). As heard through the door: audio_feedback/door_answers.mp3.
