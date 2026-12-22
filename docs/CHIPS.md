# CHIPS: shots break the shell (`src/12xf_chips.js`)

A round chips the surface it hits and shows what is under it. Hits close together merge into one bigger hole; a grenade takes a big bite. Only the picture changes, never the collider.

| surface | what shows |
|---|---|
| stone | a ragged chip, pale broken stone; brick where the hole gets big |
| plaster | brick right away |
| metal | a dent, bright scraped rim |
| wood | long pale splinters |
| ground | a small dark pit |

```js
chipAt(p, n, 'stone', { r, clip: [u0, v0, u1, v1], col: [r, g, b] }); // any zone: the point, the face's normal, the surface
chipShot(p, dir);   // finds the drawn face near p along dir, its surface type and edges, chips it, throws flakes
chipBlast(p, R);    // every face a blast reaches
```

- **One draw, one program.** Each plane is cut in a 1.28 m grid; a cell that is hit gets a 64 x 64 tile of one shared 512 x 512 one-byte map (256 KB). The map holds how far each point is inside the broken area, so hits merge by themselves. The wall's own shader isn't touched, so it works on walls, floor and models alike.
- **At most 64 cells**; past 56 the oldest heals away over 1.6 s.
- **Surface type** comes from the model's material number, the alley's box kind, or a collider's `surf` elsewhere. Screens, signs, bags, glass, cardboard, people and breakable blocks don't chip.
- Nothing marks a wall as `plaster` yet: pass it to `chipAt`.
- Perf MISC: BULLET CHIPS = NIGHT ALLEY (default) / EVERYWHERE (test) / OFF. Debug: `JAX.chips` (`shot`, `blast`, `clear`).
