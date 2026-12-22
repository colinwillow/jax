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
