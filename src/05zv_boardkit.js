// ================================================================ THE TWO BOARDS (Colin, Dec 23: "a fold-out hover board that just folds out, you jump on it, and then it folds away when you
// get off, or a skateboard, same thing, a futuristic skateboard that actually rolls"). This part is the THINGS: their shape, their paint, how they fold. 05zw_boards is the riding.
// Design sheet: images/reference/bigpush/boards/boards.webp. docs/BOARDS.md
//   ONE skinned mesh a board (one draw, one picture, ~4k triangles), each moving part on its own bone, each part modelled round its own HINGE. Everything is in the folded block at its true
//   size: the nose plate lies over the middle plate, the tail plate under it, the wheels lie flat (the hover pods telescoped) in the gaps between. No part is ever scaled or faded.
//   Board space: x = left, y = up (0 = the top of the grip), z = the nose. All sizes in metres.
var BDK = { tex: './textures/boards/plates.webp', px: 0, S: {}, img: null, look: null, n: 0 };
/* the plates picture: 4 x 4 tiles */
const BDT = { grip: 0, paint: 1, paint2: 2, gun: 3, vent: 4, hub: 5, tyre: 6, rib: 7, mech: 8, steel: 9, haz: 10, brass: 11, under: 12, dark: 13, fan: 14, plain: 15 };
const BDB = { M: 0, N: 1, NK: 2, T: 3, TK: 4, BF: 5, BR: 6, A0: 7, A1: 8, A2: 9, A3: 10, W0: 11, W1: 12, W2: 13, W3: 14, n: 15 };   /* the bones: middle, nose + its kick, tail + its kick, front + rear truck (pod), 4 arms (fins), 4 wheels (pod rings) */
/* the measures of each. t = plate, gap = what lies between two plates when it is folded, L = a plate's length, w = half the width */
const BDD = { skate: { t: .03, gap: .05, L: .3, w: .124, kz: .17, tz: .1, r: .06, wx: .12, wy: -.092, fx: .063, ky: 23, ground: .152 },
  hover: { t: .032, gap: .062, L: .3, w: .128, kz: .17, tz: .1, r: .1, ky: 11, ground: .3, s2: .03, s3: .058 } };
/* ---- building: triangles into plain lists */
function brdGeo() { const P = [], N = [], U = [], C = [], B = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const uv = (t, u, v) => [((t & 3) + .012 + Math.min(1, Math.max(0, u)) * .976) / 4, 1 - ((t >> 2) + .012 + (1 - Math.min(1, Math.max(0, v))) * .976) / 4];
  const G = { bone: 0, M: null, k: 1,
    tri(p, q, r, t, up, uq, ur, k = 1, nn) { const V = [p, q, r]; a.set(...p); b.set(...q); c.set(...r); if (G.M) { a.applyMatrix4(G.M); b.applyMatrix4(G.M); c.applyMatrix4(G.M); } n.copy(b).sub(a).cross(c.clone().sub(a)); if (n.lengthSq() < 1e-14) return; n.normalize();
      [a, b, c].forEach((v, i) => { P.push(v.x, v.y, v.z); const m = nn ? new THREE.Vector3(...nn[i]) : n; if (nn && G.M) m.transformDirection(G.M); N.push(m.x, m.y, m.z); U.push(...uv(t, ...[up, uq, ur][i])); const K = typeof k === 'number' ? [k, k, k] : k; C.push(...K); B.push(G.bone, 0, 0, 0); }); },
    quad(p, q, r, s, t, u0, v0, u1, v1, k, nn) { G.tri(p, q, r, t, [u0, v0], [u1, v0], [u1, v1], k, nn && [nn[0], nn[1], nn[2]]); G.tri(p, r, s, t, [u0, v0], [u1, v1], [u0, v1], k, nn && [nn[0], nn[2], nn[3]]); },
    /* a plate: an outline [x, z] (counter-clockwise seen from above), its edges chamfered; the chamfer is the ink line. T = { top, bot, side, edge } */
    plate(O, y0, y1, bev, T, o = {}) { const n = O.length, x = O.map(p => p[0]), z = O.map(p => p[1]), X0 = Math.min(...x), X1 = Math.max(...x), Z0 = Math.min(...z), Z1 = Math.max(...z);
      let area = 0; O.forEach((p, i) => { const q = O[(i + 1) % n]; area += p[1] * q[0] - q[1] * p[0]; }); if (area < 0) O = O.slice().reverse();
      const I = O.map((p, i) => { const q = O[(i + n - 1) % n], r = O[(i + 1) % n], e = (A, B) => { const dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; }, m = e(q, p), k = e(p, r), d = 1 + m[0] * k[0] + m[1] * k[1]; return [p[0] - (m[0] + k[0]) / d * bev * -1, p[1] - (m[1] + k[1]) / d * bev * -1]; });
      const pu = p => o.rot ? [(p[1] - Z0) / (Z1 - Z0), (p[0] - X0) / (X1 - X0)] : [(X1 - p[0]) / (X1 - X0), (p[1] - Z0) / (Z1 - Z0)], ek = o.edge === undefined ? .3 : o.edge, et = T.edge ?? BDT.plain;
      for (let i = 1; i < n - 1; i++) { G.tri([I[0][0], y1, I[0][1]], [I[i][0], y1, I[i][1]], [I[i + 1][0], y1, I[i + 1][1]], T.top, pu(I[0]), pu(I[i]), pu(I[i + 1]), o.kt ?? 1); G.tri([I[0][0], y0, I[0][1]], [I[i + 1][0], y0, I[i + 1][1]], [I[i][0], y0, I[i][1]], T.bot ?? T.top, pu(I[0]), pu(I[i + 1]), pu(I[i]), o.kb ?? 1); }
      let s = 0; for (let i = 0; i < n; i++) { const p = O[i], q = O[(i + 1) % n], a2 = I[i], b2 = I[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u0 = (s * 3.1) % .5, u1 = Math.min(1, u0 + l * 3.1), h = Math.min(.9, (y1 - y0) * 6); s += l;
        G.quad([p[0], y1 - bev, p[1]], [q[0], y1 - bev, q[1]], [b2[0], y1, b2[1]], [a2[0], y1, a2[1]], et, .3, .4, .6, .5, ek);
        G.quad([p[0], y0 + bev, p[1]], [q[0], y0 + bev, q[1]], [q[0], y1 - bev, q[1]], [p[0], y1 - bev, p[1]], T.side ?? BDT.gun, o.sideFull ? 0 : u0, o.sideFull ? 0 : .5 - h / 2, o.sideFull ? 1 : u1, o.sideFull ? 1 : .5 + h / 2, o.ks ?? 1);
        G.quad([a2[0], y0, a2[1]], [b2[0], y0, b2[1]], [q[0], y0 + bev, q[1]], [p[0], y0 + bev, p[1]], et, .3, .4, .6, .5, ek * .8); } },
    box(w, h, d, x, y, z, T, o = {}) { const c2 = o.cut || 0, W = w / 2, D = d / 2, O = c2 ? [[W, -D + c2], [W, D - c2], [W - c2, D], [-W + c2, D], [-W, D - c2], [-W, -D + c2], [-W + c2, -D], [W - c2, -D]] : [[W, -D], [W, D], [-W, D], [-W, -D]]; G.plate(O.map(p => [p[0] + x, p[1] + z]), y - h / 2, y + h / 2, Math.min(o.bev ?? .004, h * .4), typeof T === 'number' ? { top: T, side: T, bot: T } : T, o); },
    /* turned round y: rows of [radius, y, tile, colour]; the tile runs round `rep` times */
    lathe(R, seg = 16, rep = 2) { for (let j = 0; j < R.length - 1; j++) { const [r0, y0] = R[j], [r1, y1, t, k = 1] = R[j + 1]; if (t == null) continue; const sl = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r1 - r0) / sl * -1, nr = (y1 - y0) / sl;
        for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), cap = r0 < 1e-5 || r1 < 1e-5;
          const n0 = [s0 * nr, ny, c0 * nr], n1 = [s1 * nr, ny, c1 * nr], p = [s0 * r0, y0, c0 * r0], q = [s1 * r0, y0, c1 * r0], r = [s1 * r1, y1, c1 * r1], s = [s0 * r1, y1, c0 * r1];
          if (cap || t === BDT.hub || t === BDT.fan) { const m = Math.max(r0, r1, .0001), D = (x, z) => [.5 + x / m * .485, .5 + z / m * .485]; G.tri(p, q, r, t, D(p[0], p[2]), D(q[0], q[2]), D(r[0], r[2]), k); G.tri(p, r, s, t, D(p[0], p[2]), D(r[0], r[2]), D(s[0], s[2]), k); }
          else { const f = i / seg * rep % 1, g = f + rep / seg; G.quad(p, q, r, s, t, f, .15, Math.min(1, g), .85, k, [n0, n1, n1, n0]); } } } },
    tube(pts, r, t, k = 1, seg = 6) { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, 10, r, seg), q = g.toNonIndexed(), A = q.attributes.position, Nn = q.attributes.normal, u = q.attributes.uv; for (let i = 0; i < A.count; i += 3) { const v = j => [A.getX(i + j), A.getY(i + j), A.getZ(i + j)], m = j => [Nn.getX(i + j), Nn.getY(i + j), Nn.getZ(i + j)], w = j => [u.getY(i + j), u.getX(i + j)]; G.tri(v(0), v(1), v(2), t, w(0), w(1), w(2), k, [m(0), m(1), m(2)]); } g.dispose(); q.dispose(); },
    done() { const g = new THREE.BufferGeometry(), W = new Float32Array(B.length); for (let i = 0; i < W.length; i += 4) W[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(B, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); return g; } };
  return G; }
const brdMat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const BDGLOW = [2.4, 2.4, 2.4];
/* the three plates both boards share: a chamfered frame in her paint, a grip pad set on it, hinge knuckles */
function brdPlatesQ(G, D, hov) { const T = BDT, w = D.w, g = .004, t = D.t;
  const frame = { top: T.paint, side: T.paint2, bot: T.mech };
  G.bone = BDB.M; G.plate([[w, -.147], [w, .147], [-w, .147], [-w, -.147]], -t, -g, .005, { top: T.paint2, side: T.paint, bot: T.mech }); G.box(.182, .008, .25, 0, -g, 0, { top: T.grip, side: T.dark, bot: T.dark }, { cut: .022, bev: .003 });
  for (const s of [1, -1]) { G.box(.016, t * .86, .2, s * (w + .002), -g - t * .44, 0, { top: T.paint2, side: hov ? T.vent : T.paint, bot: T.gun }, { cut: .006, ks: hov ? BDGLOW : 1, sideFull: hov }); for (const z of [-.118, .118]) G.box(.03, .006, .03, s * .108, .001 - g, z, T.steel, { cut: .006, bev: .002 }); }
  /* hinge knuckles: two on the middle plate, one on each neighbour, on the joint's own axis */
  const knuckle = (x, y, z, W, m) => { G.M = brdMat(x, y, z, 0, 0, Math.PI / 2); G.lathe([[0, -W / 2], [.0095, -W / 2, m], [.0095, W / 2, m], [0, W / 2, m]], 8, 1); G.M = null; };
  for (const x of [-.075, .075]) { knuckle(x, -.006, .15, .036, T.brass); knuckle(x, -t - D.gap / 2, -.15, .036, T.brass); G.box(.03, D.gap / 2, .018, x, -t - D.gap / 4, -.143, T.steel, { bev: .003 }); }
  G.box(.17, .004, .2, 0, -t - .001, 0, { top: T.mech, side: T.dark, bot: T.under }, { cut: .02, bev: .0015 });
  /* the nose: from its hinge (0, 0, 0) forward; its pad, then the kick on its own hinge */
  const wing = (b, bk, s, y0) => { const Z = (a) => a.map(p => [p[0], p[1] * s]); G.bone = b;
    G.plate(Z([[w, .004], [w, D.kz - .002], [-w, D.kz - .002], [-w, .004]]), y0 - t, y0 - g, .005, s > 0 ? frame : { ...frame, top: T.paint2 }); G.plate(Z([[.088, .022], [.088, D.kz - .014], [-.088, D.kz - .014], [-.088, .022]]), y0 - g - .002, y0, .003, { top: T.grip, side: T.dark });
    for (const q of [1, -1]) G.plate(Z([[q * (w + .009), .03], [q * (w + .009), .13], [q * (w - .006), .15], [q * (w - .006), .012]]), y0 - t * .92, y0 - .007, .004, { top: T.gun, side: s > 0 ? T.paint : T.paint2, bot: T.gun });
    G.bone = bk; const e = D.L - D.kz; G.plate(Z(hov ? [[w, .002], [w + .004, .05], [.1, e], [-.1, e], [-w - .004, .05], [-w, .002]] : [[w, .002], [w, .045], [w - .022, .092], [.052, e], [-.052, e], [-w + .022, .092], [-w, .045], [-w, .002]]), -t, -g, .006, { top: s > 0 ? T.paint : T.plain, side: T.paint2, bot: T.under }, { sideFull: false });
    G.plate(Z([[.08, .014], [.07, .045], [.034, e * .6], [-.034, e * .6], [-.07, .045], [-.08, .014]]), -g - .002, 0, .003, { top: T.dark, side: T.dark });
    if (hov) { G.box(.15, .014, .012, 0, -t * .52, s * (e + .003), T.vent, { bev: .003, k: 1, ks: BDGLOW, sideFull: true }); }
    else { G.box(.075, .012, .014, 0, -t * .5, s * (e + .001), T.steel, { cut: .004, bev: .003 }); } for (const q of [1, -1]) { G.M = brdMat(q * .06, -t * .6, 0, 0, 0, Math.PI / 2); G.lathe([[0, -.022], [.008, -.022, T.brass], [.008, .022, T.brass], [0, .022, T.brass]], 7, 1); G.M = null; } };
  wing(BDB.N, BDB.NK, 1, 0); wing(BDB.T, BDB.TK, -1, t + D.gap / 2);
  for (const [b, y, x0] of [[BDB.N, -.006, 0], [BDB.T, 0, 0]]) { G.bone = b; for (const x of [x0]) { G.M = brdMat(x, y, 0, 0, 0, Math.PI / 2); G.lathe([[0, -.05], [.0095, -.05, T.steel], [.0095, .05, T.steel], [0, .05, T.steel]], 8, 1); G.M = null; } } }
function brdSkateGeo() { const G = brdGeo(), D = BDD.skate, T = BDT; brdPlatesQ(G, D, false); const lime = [.62, 1.5, .28];
  /* the trucks: a base plate, a kingpin and the hanger; bone = its own middle on the plate's underside */
  for (const b of [BDB.BF, BDB.BR]) { G.bone = b; G.box(.09, .012, .1, 0, -.005, 0, T.steel, { cut: .014, bev: .003 }); G.box(.052, .024, .05, 0, -.022, 0, T.gun, { cut: .008 }); G.plate([[.094, -.012], [.094, .012], [-.094, .012], [-.094, -.012]], -.046, -.03, .005, { top: T.steel, side: T.steel, bot: T.steel }); G.plate([[.034, -.02], [.034, .02], [-.034, .02], [-.034, -.02]], -.042, -.018, .004, { top: T.brass, side: T.brass, bot: T.brass });
    G.M = brdMat(0, -.028, .026, .4, 0, 0); G.lathe([[0, -.016], [.013, -.016, T.dark], [.013, -.005, T.brass], [.017, -.005, T.brass], [.017, .012, T.dark], [0, .012, T.dark]], 10, 1); G.M = null; }
  /* an arm: hinged at the plate's edge, the stub axle, a green spring over it; bone = its hinge */
  for (let i = 0; i < 4; i++) { const s = i & 1 ? -1 : 1, H = brdHinge(D), ax = D.wx - H[0], ay = D.wy - H[1]; G.bone = BDB.A0 + i;
    G.box(.02, Math.abs(ay) + .02, .026, s * (ax - .036) * .5 - s * .004, ay * .5, 0, T.steel, { cut: .005, bev: .003 }); G.M = brdMat(s * (ax - .027), ay, 0, 0, 0, Math.PI / 2); G.lathe([[0, -.012], [.012, -.012, T.steel], [.012, .012, T.steel], [0, .012, T.steel]], 8, 1); G.M = null;
    G.M = brdMat(s * (ax - .041), ay * .42, 0); const c = []; for (let q = 0; q <= 10; q++) c.push([q & 1 ? .0175 : .0125, -.021 + q * .0042, q ? T.tyre : null, q & 1 ? lime : lime.map(v => v * .35)]); G.lathe(c, 9, 1); G.M = null; }
  /* a wheel round its axle (x) */
  for (let i = 0; i < 4; i++) { const s = i & 1 ? -1 : 1, r = D.r, h = .0235, ink = .16; G.bone = BDB.W0 + i; G.M = brdMat(0, 0, 0, 0, 0, -s * Math.PI / 2);
    G.lathe([[0, h - .005], [.034, h - .005, T.hub, 1.25], [.036, h - .001, T.plain, ink], [r - .011, h, T.tyre], [r - .003, h - .006, T.tyre, .8], [r, h - .011, T.plain, ink], [r, -h + .011, T.tyre, .94], [r - .003, -h + .006, T.plain, ink], [r - .011, -h, T.tyre, .8], [.036, -h + .001, T.tyre], [.034, -h + .006, T.plain, ink], [0, -h + .006, T.hub]].reverse().map((v, j, A) => j ? [v[0], v[1], A[j - 1][2], A[j - 1][3]] : [v[0], v[1]]), 18, 3);
    G.lathe([[.009, h - .006], [.009, h + .004, T.brass], [0, h + .004, T.brass]], 6, 1); G.M = null; }
  return G.done(); }
function brdHoverGeo() { const G = brdGeo(), D = BDD.hover, T = BDT; brdPlatesQ(G, D, true); const ink = .16;
  /* a pod = three rings, each telescoped into the one above; light between them, the fan underneath */
  const ring = (r, h, last) => { const L = [[r - .02, 0], [r - .004, 0, T.gun], [r, -.004, T.plain, ink], [r, -h * .36, T.gun, 1.15], [r - .003, -h * .40, T.plain, ink], [r - .003, -h * .6, T.vent, [1.1, 3.4, 3.8]], [r, -h * .64, T.plain, ink], [r, -h + .004, T.gun, 1.15], [r - .004, -h, T.plain, ink], [r - .02, -h, T.steel]]; if (last) L.push([0, -h - .002, T.fan, [1.5, 1.9, 1.9]]); G.lathe(L.map((v, i, A) => v).reverse().map((v, j, A) => j ? [v[0], v[1], A[j - 1][2], A[j - 1][3]] : [v[0], v[1]]), 22, 4); };
  for (const b of [BDB.BF, BDB.BR]) { G.bone = b; G.box(.12, .008, .12, 0, -.001, 0, T.steel, { cut: .03, bev: .002 }); ring(D.r, .031, false); }
  for (const [b, r, l] of [[BDB.W0, D.r - .005, 0], [BDB.W1, D.r - .01, 1], [BDB.W2, D.r - .005, 0], [BDB.W3, D.r - .01, 1]]) { G.bone = b; ring(r, .031, l); }
  /* the fins: hinged along the plate's side, folded flat against it */
  for (let i = 0; i < 4; i++) { const s = i & 1 ? -1 : 1, f = i < 2 ? 1 : -1; G.bone = BDB.A0 + i; G.plate([[0, -.05], [0, .05], [s * .05, f > 0 ? .012 : -.012 - .02], [s * .068, f * -.03 - .02], [s * .068, f * -.03 - .036]].map(p => [p[0], p[1]]), -.006, .006, .003, { top: i < 2 ? T.paint : T.paint2, side: T.gun, bot: T.haz }); }
  G.bone = BDB.M; for (const s of [1, -1]) G.tube([[s * .112, -D.t + .004, .13], [s * .122, -D.t - .014, .07], [s * .12, -D.t - .02, 0], [s * .122, -D.t - .014, -.07], [s * .112, -D.t + .004, -.13]], .0072, T.rib);
  return G.done(); }
/* the one point an arm turns 90 degrees about to take its wheel from lying flat between the plates to standing on its axle: a real hinge, so it is found, not guessed */
function brdHinge(D) { const y0 = -D.t - D.gap / 2, wx = [D.fx, y0], r = [-wx[1], wx[0]], a = D.wx - r[0], b = D.wy - r[1]; return [(a - b) / 2, (a + b) / 2]; }
/* ---- HER PAINT: the plates picture with her colours, print and stickers laid under its ink and wear (white plate x paint). One picture for both boards */
const BDLOOK = { cyan: { a: '#2fd3e6', b: '#ff4aa0', p: 'graffiti_wild', st: ['skulls.3'] }, pink: { a: '#ff4aa0', b: '#a6ea2c', p: 'graffiti_wild', st: ['skulls.1'] }, dark: { a: '#7a49d6', b: '#ff4aa0', p: 'tiger_glitch', st: ['skulls.5'] }, hot: { a: '#ff7426', b: '#2fd3e6', p: 'flames', st: ['skulls.2'] }, lime: { a: '#a6ea2c', b: '#ff4aa0', p: 'toxic_camo', st: ['skulls.7'] } };
const brdLookOf = id => (typeof styMine === 'function' && styMine()) || BDLOOK[/^cyan|cyber/.test(id) ? 'cyan' : /pink|bunny|peach|honey/.test(id) ? 'pink' : /kuro|gillie|bug|roach/.test(id) ? 'lime' : /mammoth|havoc|kilo|rodeo/.test(id) ? 'hot' : 'dark'];
async function brdPaintQ(S, look) { const key = JSON.stringify(look); if (S.look === key) return; S.look = key; const px = BDK.px || (BDK.px = typeof LOWQ !== 'undefined' && LOWQ ? 512 : 1024), q = px / 4, cv = S.cv || (S.cv = document.createElement('canvas')); if (cv.width !== px) cv.width = cv.height = px; const x = cv.getContext('2d');
  const im = BDK.img || (BDK.img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = BDK.tex + '?v=' + BUILD; }));
  let fill = null, stk = []; try { fill = await pntFill({ c: look.a, p: look.p, t: 1 }, look.b); } catch (e) {} for (const id of look.st || []) try { stk.push([await stkImg(id), id]); } catch (e) {}
  if (S.look !== key) return; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(im, 0, 0, px, px); const cell = (t, f) => { x.save(); x.beginPath(); x.rect((t & 3) * q, (t >> 2) * q, q, q); x.clip(); x.translate((t & 3) * q, (t >> 2) * q); f(); x.restore(); };
  /* the tail's plate is a second painted one: over the plain tile */ cell(BDT.plain, () => { x.drawImage(im, im.width / 4, 0, im.width / 4, im.width / 4, 0, 0, q, q); });
  const col = (t, c, k = 1) => cell(t, () => { x.globalCompositeOperation = 'multiply'; x.globalAlpha = k; x.fillStyle = c; x.fillRect(0, 0, q, q); }), prt = (t, z, ox, c) => cell(t, () => { x.globalCompositeOperation = 'multiply'; if (fill) { x.translate(-ox * q, -ox * q * .6); x.scale(z, z); x.drawImage(fill, 0, 0, q, q); x.drawImage(fill, q, 0, q, q); x.drawImage(fill, 0, q, q, q); x.drawImage(fill, q, q, q, q); } else { x.fillStyle = c; x.fillRect(0, 0, q, q); } });
  prt(BDT.paint, 1.5, .1, look.a); col(BDT.paint2, look.b); prt(BDT.under, 1.9, .5, look.a); col(BDT.tyre, look.b); prt(BDT.plain, 1.5, .4, look.a);
  for (const [t, k, r, u, v] of [[BDT.under, .66, .2, .5, .5], [BDT.plain, .5, -.25, .5, .55]]) if (stk.length) cell(t, () => { const s = stk[t === BDT.under ? 0 : stk.length - 1], c = stkCut(s[0], s[1]); x.translate(u * q, v * q); x.rotate(r); x.drawImage(c, -k * q / 2, -k * q / 2, k * q, k * q); });
  if (!S.tex) { S.tex = new THREE.CanvasTexture(cv); S.tex.colorSpace = THREE.SRGBColorSpace; S.tex.anisotropy = 4; } S.tex.needsUpdate = true; if (S.mat && S.mat.map !== S.tex) { S.mat.map = S.tex; S.mat.needsUpdate = true; } BDK.n++; }
/* ---- one board: { mesh, mats[15] (world), pose(M, p) } */
function brdMake(kind) { const g = kind === 'hover' ? brdHoverGeo() : brdSkateGeo(), S = { kind, D: BDD[kind], geo: g, L: Array.from({ length: BDB.n }, () => new THREE.Matrix4()) };
  S.bones = S.L.map((m, i) => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; b.name = 'board_' + i; return b; }); S.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .15 }); S.mat.name = 'board';
  /* a little light of its own everywhere, more in the painted colours (at night the wheels went maroon), and the slits (vertex colour over 2) shine */ S.mat.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('#include <emissivemap_fragment>', 'float bdMx = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), bdSt = ( bdMx - min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) ) / max( bdMx, .02 ); totalEmissiveRadiance += diffuseColor.rgb * ( .2 + .34 * smoothstep( .35, .8, bdSt ) + .4 * step( 1.9, vColor.g ) * step( 1.4, vColor.b ) );'); }; S.mat.customProgramCacheKey = () => 'board2';
  S.cv = document.createElement('canvas'); S.cv.width = S.cv.height = 4; S.tex = new THREE.CanvasTexture(S.cv); S.tex.colorSpace = THREE.SRGBColorSpace; S.tex.anisotropy = 4; S.mat.map = S.tex; S.cv = null; const T0 = S.tex; S.tex = null; S.t0 = T0;
  S.mesh = new THREE.SkinnedMesh(g, S.mat); S.mesh.bind(new THREE.Skeleton(S.bones, S.L.map(() => new THREE.Matrix4())), new THREE.Matrix4()); S.mesh.frustumCulled = false; S.mesh.castShadow = true; S.mesh.receiveShadow = false; S.mesh.name = 'board ' + kind; S.mesh.visible = false; return S; }
const _bdkM = new THREE.Matrix4(), _bdkA = new THREE.Matrix4(), _bdkB = new THREE.Matrix4(), bdkS = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, bdkE = (a, b, u) => bdkS((u - a) / (b - a)), bdkO = (a, b, u) => { let x = Math.min(1, Math.max(0, (u - a) / (b - a))); return x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };   /* bdkO: runs past its stop and settles onto it */
/* pose every part. M = the middle plate's place (world), q = { k: 0 folded .. 1 open, steer, roll (the deck's, taken out again by the trucks), spin, load (m the springs are pushed in), pitchF / pitchR (the pods) } */
function brdPose(S, M, q) { const D = S.D, k = q.k, hov = S.kind === 'hover', PI = Math.PI, B = BDB, put = (i, m) => S.bones[i].matrixWorld.copy(m), rx = a => _bdkB.makeRotationX(a), tr = (x, y, z) => _bdkB.makeTranslation(x, y, z);
  const a = bdkO(.04, .56, k), b = bdkO(.12, .66, k), kk = bdkO(.5, .78, k), leg = bdkO(.5, .88, k), ky = D.ky * PI / 180;
  put(B.M, M); const N = S.L[B.N].copy(M).multiply(tr(0, 0, .15)).multiply(rx(-PI * (1 - a))), T = S.L[B.T].copy(M).multiply(tr(0, -D.t - D.gap / 2, -.15)).multiply(rx(-PI * (1 - b))); put(B.N, N); put(B.T, T);
  put(B.NK, _bdkA.copy(N).multiply(tr(0, 0, D.kz)).multiply(rx(-ky * kk))); put(B.TK, _bdkA.copy(T).multiply(tr(0, D.t + D.gap / 2, -D.kz)).multiply(rx(ky * kk)));
  for (const f of [0, 1]) { const st = f ? -1 : 1, base = S.L[f ? B.BR : B.BF].copy(f ? T : N).multiply(tr(0, (f ? D.gap / 2 : -D.t), st * D.tz));
    if (hov) { base.multiply(rx((f ? q.pitchR : q.pitchF) * leg || 0)).multiply(_bdkB.makeRotationZ((q.podRoll || 0) * leg)); put(f ? B.BR : B.BF, base); put(f ? B.W2 : B.W0, _bdkA.copy(base).multiply(tr(0, -D.s2 * leg, 0))); put(f ? B.W3 : B.W1, _bdkA.copy(base).multiply(tr(0, -D.s3 * leg, 0)));
      for (const i of [0, 1]) { const s = i ? -1 : 1; put(B.A0 + f * 2 + i, _bdkA.copy(f ? T : N).multiply(tr(s * (D.w + .012), (f ? D.t + D.gap / 2 : 0) - .012, st * .08)).multiply(_bdkB.makeRotationZ(s * (-PI / 2 + (PI / 2 - .32 + (q.fin || 0)) * leg)))); } continue; }
    base.multiply(_bdkB.makeRotationY((q.steer || 0) * st * leg)).multiply(_bdkB.makeRotationZ(-(q.roll || 0) * leg)); put(f ? B.BR : B.BF, base);
    const H = brdHinge(D); for (const i of [0, 1]) { const s = i ? -1 : 1, n = f * 2 + i, ld = Math.atan2(q.load || 0, .09), A = S.L[B.A0 + n].copy(base).multiply(tr(s * H[0], H[1] + D.t, 0)).multiply(_bdkB.makeRotationZ(s * (-PI / 2 * (1 - leg)))); put(B.A0 + n, A);
      put(B.W0 + n, _bdkA.copy(A).multiply(tr(s * (D.wx - H[0]), D.wy - H[1] + (q.load || 0) * leg, 0)).multiply(rx(q.spin || 0))); } }
  S.mesh.skeleton.update(); }
/* the folded block's own middle, from the middle plate (so it can be worn and thrown about its centre) */
const brdBlockC = D => (D.t + D.gap - 2 * D.t - D.gap - D.t - 0) / 2;
