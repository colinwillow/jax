// the asset studio's sets (tools/nasset.mjs): build() places the asset, lamps [x, y, z, r, g, b, gain], neons [x, y, z, r, g, b, range, k], views name: [pos, look, fov, far?]
const ASSETS = {
  lamp: { wall: -.75, lamps: [[1.4, 5.6, 0, 1, .78, .45], [-4, 5.6, 9, 1, .72, .4]], neons: [[-2.5, 4, 3.5, 1, .25, .8, 8], [7, 5, 6, .3, .95, 1.1, 14, 1]], build: () => naaAdd('a', 'street lamp', [0, 0, 0, 0], K => naaLampPole(K, {}), K => naaLampPole(K, { far: true }), { lamp: 0, seed: 1 }),
    views: { full: [[3.4, 1.7, 7.6], [.6, 3.4, 0], 52], head: [[2.6, 4.9, 2.5], [.85, 6.1, 0], 42], foot: [[1.25, 1.25, 1.7], [0, .62, 0], 44], mid: [[1.3, 2.3, 1.8], [0, 2.6, 0], 46], far: [[3.4, 1.7, 7.6], [.6, 3.4, 0], 52, 1] } },
  wall: { wall: 0, lamps: [[.52, 3.7, 0, 1, .46, .12, 1.9]], neons: [[2.5, 4, 3.5, 1, .25, .8, 6]], build: () => naaAdd('a', 'wall lamp', [0, 0, 0, 0], K => naaLampWall(K, { out: .52 }), K => naaLampWall(K, { out: .52, far: true }), { lamp: 0, seed: 4 }),
    views: { near: [[1.7, 3.4, 1.6], [.3, 4.05, 0], 42], full: [[2.6, 1.7, 3.2], [.2, 3.2, 0], 50] } },
  ...Object.fromEntries([['trashbag', 1.15, 2.1], ['dumpster', 2.9, 4.2], ['crate', 1.2, 2.3], ['cardbox', 1, 1.8], ['can', .13, .34], ['cup', .25, .6]].map(([id, sp, D]) => [id, { lamps: [[.6, 5.2, 1.2, 1, .72, .4, 1.4]], neons: [[-3, 2.6, 2.4, 1, .25, .8, 8, 1.1], [3.5, 3, -2, .3, .95, 1.1, 9, 1]], build: () => { const n = NAAP[id].n; for (let v = 0; v < n; v++) naaPut('a', id, v, [(v - (n - 1) / 2) * sp, 0, 0, id === 'dumpster' ? .25 - v * .5 : .5 - v * .4], v + 2); },
    views: { near: [[.15 * D, .5 * D, D * 1.05], [0, .12 * D, 0], 50], far: [[.15 * D, .5 * D, D * 1.05], [0, .12 * D, 0], 50, 1] } }])),
};
