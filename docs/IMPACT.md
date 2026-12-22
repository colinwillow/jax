# IMPACT: things with weight (`src/12xe_impact.js`)

One shared blow for anything she kicks, yanks or slams: a ~70 ms hit pause, a deep bang, the whole object rocks on its base edges and settles in a few smaller swings, small things beside it hop, dust comes out from under it. **No camera shake, on purpose.** The weight decides everything: heavy = little + slow, light = a lot + quick.

```js
const I = impMake({ x, y, z, ry, hx, hz, h, kg: 90, surf: 'wood' }); // the middle of its BASE, its turn, HALF its footprint, height, weight
I.rest = () => { /* it stands still again */ };
impHit(I, { dir: [dx, dz], at: [x, y, z], f: 1 });                   // f: 1 her kick, ~.6 a slam, ~.3 a lid banging its stop; pause: false = no hit pause
// every frame while I.on:  mesh.updateMatrix(); mesh.matrix.premultiply(I.R);   (mesh.matrixAutoUpdate = false)
impAct('kick' | 'pull', [x, y, z], [dirX, dirZ], () => impHit(...)); // the point her sole / hand must land on, the way she faces: she slides in so it really touches (IMP.miss = what was left, m)
```

| thing | kg | first swing |
|---|---|---|
| trash can | 11 | 18 deg |
| crate | 60 | 8 deg |
| dresser, vending machine | 90 - 250 | 6 - 4 deg |
| dumpster | 320 | 3.4 deg |

- `surf`: 'metal' or 'wood' (the sounds). `gap`: free space behind it (m), so it doesn't tip through a wall. `wall: true`: bolted to a wall, it shudders.
- A baked night-alley pack item needs no second model: `impShow(pack, item, true)` lifts it out as a mesh of its own (it borrows the pack's vertices), `impShow(pack, item, false)` puts it back.
- Users: the dumpsters, the wall hatch, the trash can (`src/12xc_alleyopen.js`). Close up: the hold ring (KICK / PULL); a melee opens one, or slams an open one shut; walking off lets it fall shut.
- Perf MISC: NIGHT ALLEY: ALLEY INTERACTIONS = HOLD TO KICK / AUTO / OFF. Debug: `JAX.imp` (`IMP.hold` = freeze at that many seconds), strips: `STRIP=` in `tools/nareal.mjs`.
