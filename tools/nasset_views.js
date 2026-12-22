// the asset studio's sets (tools/nasset.mjs): build() places the asset, lamps [x, y, z, r, g, b, gain], neons [x, y, z, r, g, b, range, k], views name: [pos, look, fov, far?]
const ASSETS = {
  lamp: { wall: -.75, lamps: [[1.4, 5.6, 0, 1, .78, .45], [-4, 5.6, 9, 1, .72, .4]], neons: [[-2.5, 4, 3.5, 1, .25, .8, 8], [7, 5, 6, .3, .95, 1.1, 14, 1]], build: () => naaAdd('a', 'street lamp', [0, 0, 0, 0], K => naaLampPole(K, {}), K => naaLampPole(K, { far: true }), { lamp: 0, seed: 1 }),
    views: { full: [[3.4, 1.7, 7.6], [.6, 3.4, 0], 52], head: [[2.6, 4.9, 2.5], [.85, 6.1, 0], 42], foot: [[1.25, 1.25, 1.7], [0, .62, 0], 44], mid: [[1.3, 2.3, 1.8], [0, 2.6, 0], 46], far: [[3.4, 1.7, 7.6], [.6, 3.4, 0], 52, 1] } },
  wall: { wall: 0, lamps: [[.52, 3.7, 0, 1, .46, .12, 1.9]], neons: [[2.5, 4, 3.5, 1, .25, .8, 6]], build: () => naaAdd('a', 'wall lamp', [0, 0, 0, 0], K => naaLampWall(K, { out: .52 }), K => naaLampWall(K, { out: .52, far: true }), { lamp: 0, seed: 4 }),
    views: { near: [[1.7, 3.4, 1.6], [.3, 4.05, 0], 42], full: [[2.6, 1.7, 3.2], [.2, 3.2, 0], 50] } },
};
