// ================================================================ THE BATTLEGROUND, ITS PLAN (Colin, Dec 24: "a true multiplayer map... four people, everybody has one vehicle... ups and downs, water and swamps and roads and trees").
//   docs/BATTLEGROUND.md. ?sb=battle = ?sb=roads&bat=1. Only numbers here, no picture: the game (12zzzzz_battle) and the tool that times the ways (tools/battle/measure.mjs) read this same file.
//   Metres, x east, z south, y 0 = the ground, the water at -1.6. A road point: [x, z, y, { br: a deck, the ground runs on under it }]. A home = the middle of a base; f = which way its gate looks (to the crossing).
const BGP = (() => {
  const S = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, hsh = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
  const N = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = t => t * t * (3 - 2 * t), a = hsh(i, j), b = hsh(i + 1, j), c = hsh(i, j + 1), d = hsh(i + 1, j + 1); return (a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v)) * 2 - 1; };
  /* a channel: > 0 inside, metres from its edge */
  const chan = (x, z, L) => { let m = -1e9; for (let i = 0; i < L.length - 1; i++) { const [a, b, w] = L[i], [c, d, e] = L[i + 1], dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); m = Math.max(m, w + (e - w) * t - Math.hypot(x - a - dx * t, z - b - dz * t)); } return m; };
  const hill = (x, z, cx, cz, r, h) => h * S(1, 0, Math.hypot(x - cx, z - cz) / r), D = { br: 1 };
  const homes = [{ n: 'CITY', x: -90, z: -80, y: 1, c: 0xff3f95 }, { n: 'QUARRY', x: 92, z: -76, y: 4, c: 0xffa31a }, { n: 'WOODS', x: 88, z: 84, y: 3.6, c: 0x86d62a }, { n: 'SWAMP', x: -92, z: 80, y: -.4, c: 0x8f6bff }];
  const riv = [[4, -120, 12], [2, -96, 21], [0, -78, 22], [-5, -54, 12], [1, -28, 9], [0, 0, 13], [-2, 26, 9], [6, 50, 9], [-4, 74, 13], [-30, 92, 12], [-62, 104, 14]], water = (x, z) => chan(x, z, riv) + 1.1 * N(x * .1, z * .1);
  /* the land, corner by corner */
  const H = (x, z) => { let h = .25 + .5 * N(x * .035, z * .035) + .16 * N(x * .12, z * .12);
    /* QUARRY: benches cut in a half ring behind the home, a deep floor in front */ { const dx = x - 92, dz = z + 76, r = Math.hypot(dx, dz), out = S(-.5, .35, (dx * .66 - dz * .75) / Math.max(r, 1)); h += 4 * S(46, 30, r) + out * (4.5 * S(21, 23.5, r) + 4.5 * S(30, 32.5, r) + 4 * S(39, 42, r)); }
    /* WOODS: hills */ h += 3.4 * S(50, 26, Math.hypot(x - 88, z - 84)); for (const [a, b, r, m] of [[-34, -6, 16, 4.2], [-8, -36, 17, 4.6], [28, -26, 18, 5], [-26, 26, 17, 4.4], [26, 18, 22, 6.5], [2, 30, 18, 5.5]]) h += hill(x, z, 88 + a, 84 + b, r, m);
    /* CITY: flat */ h += (1 - h) * S(52, 38, Math.max(Math.abs(x + 90), Math.abs(z + 80)));
    /* SWAMP: hardly over the water, pools everywhere */ h += (-1.55 + .75 * N(x * .085 + 9, z * .085) + .25 * N(x * .2, z * .2) - h) * S(54, 36, Math.hypot(x + 86, z - 78));
    const w = water(x, z); if (w > -6) h = Math.min(h, w > 0 ? -1.6 - Math.min(3.2, w * .55) : -1.6 + Math.max(0, h + 1.6) * S(0, 6, -w));
    for (const q of homes) h += (q.y - h) * S(21, 15, Math.max(Math.abs(x - q.x), Math.abs(z - q.z) * 1.15)); h += 9 * S(114, 128, Math.max(Math.abs(x), Math.abs(z))) * (1 + .5 * N(x * .06, z * .06)); return h; };
  const P = { id: 'B', name: 'THE KNOT', say: 'one loop, crossing itself on two levels under the landmark', S, N, homes, H, water, mark: { x: 0, z: 0, y: 1, h: 32 },
    /* [x, z, w, d, h] */ blocks: [[-55, -72, 13, 13, 13], [-58, -98, 14, 16, 11], [-104, -52, 14, 14, 12], [-116, -84, 10, 26, 10], [-84, -110, 24, 12, 14], [-38, -62, 11, 12, 9], [-94, -30, 12, 14, 9], [-36, -104, 12, 14, 12]],
    wood: (x, z) => Math.hypot(x - 80, z - 76) < 50 && N(x * .16, z * .16) > .22 && Math.max(Math.abs(x - 88), Math.abs(z - 84)) > 19 ? 1 : 0,
    roads: [{ n: 'loop', closed: 1, pts: [[0, 0, 7, D], [14, 13, 6.9, D], [23, 21.5, 6], [30, 28, 5.4], [44, 42, 3.8], [58, 58, 3.6], [70, 62, 3.6], [78, 53, 3.6], [79, 38, 3.4], [71, 24, 3], [66, 10, 2.8], [72, -5, 3.2], [80, -20, 3.8], [81, -36, 4], [73, -47, 4], [60, -48, 3.8], [45, -39, 2.8], [30, -26, 1.6], [15, -13, .9, D], [0, 0, .8, D], [-15, 13, .6, D], [-30, 26, .2], [-45, 39, -.3], [-60, 52, -.5], [-73, 53, -.5], [-81, 42, -.4], [-80, 26, .1], [-70, 13, .5], [-66, -2, .8], [-74, -16, 1], [-80, -31, 1], [-77, -46, 1], [-65, -54, 1], [-50, -46, 1.6], [-36, -33, 3.6], [-24, -22, 5.8], [-14, -13, 6.9, D]] },
      { n: 'gate', pts: [[-72, -51, 1], [-77.5, -59, 1], [-85, -64, 1], [-90, -69, 1]] }, { n: 'gate', pts: [[79, -42, 4], [88, -54, 4], [92, -64, 4]] }, { n: 'gate', pts: [[76, 57, 3.6], [84, 66, 3.6], [88, 72, 3.6]] }, { n: 'gate', pts: [[-74, 52, -.5], [-79, 59, -.4], [-87, 64, -.4], [-92, 69, -.4]] },
      { n: 'high street + THE JUMP', jump: 1, pts: [[-73, -78, 1], [-68, -82, 1], [-59, -86.5, 1], [-46, -84.5, 1], [-32, -82, 1.6], [-21, -81, 3.4, { gap: 2 }], [21, -80, 3.6], [32, -79, 2.6], [48, -76, 3], [62, -73, 3.8], [75, -74, 4]] },
      { n: 'boardwalk', pts: [[-75, 78, -.4], [-62, 82, -.4, D], [-44, 80, -.4, D], [-24, 76, -.2, D], [-4, 79, .2, D], [16, 82, 1], [36, 82, 2.6], [56, 84, 3.4], [71, 82, 3.6]] }],
    /* the throwers on foot: the one in the woods stands nearer its home, so all four take 7.2 s */
    launch: homes.map(h => { const k = Math.hypot(h.x, h.z), b = h.n === 'WOODS' ? 8 : 15; return { a: [h.x * (1 - b / k), h.z * (1 - b / k)], b: [h.x / k * 23, h.z / k * 23], T: 3.1 }; }),
    rails: [{ n: 'TRAM WIRE', pts: [[-58, -98, 12], [-30, -108, 11], [0, -110, 9], [30, -104, 8], [62, -92, 5.5]] }, { n: 'CONVEYOR', pts: [[108, -56, 13], [112, -30, 11], [106, 0, 9], [110, 30, 8], [104, 62, 5]] }, { n: 'LOG FLUME', pts: [[62, 104, 9], [34, 108, 8], [6, 104, 6], [-24, 106, 5], [-60, 100, 1.5]] }, { n: 'PIPELINE', pts: [[-110, 58, 1.5], [-104, 32, 3], [-108, 4, 4.5], [-102, -24, 4], [-104, -40, 2.4]] }],
    jumps: [[-21, -81, 21, -80], [70, 30, 84, 10]], water2: [[-18, -78], [-4, -50], [1, -24], [-1, 26], [4, 50], [-8, 72], [-34, 92]] };
  return P; })();
