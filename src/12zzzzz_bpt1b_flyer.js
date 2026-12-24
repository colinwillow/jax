// ================================================================ THE PIT: THE FLYER'S BODY. docs/TEAMWORK.md, docs/THE_PIT.md
// Same way as the three in one (12zzzzz_bpt1_crowd): every frame is worked out once and baked into the picture of numbers; one draw a side. A cube as big as the others': the upper half's sides and lid are the wings,
// folded twice; they fold out flat. One big round eye, two claws that hang down (the cables of the team moves come out between them: 12zzzzz_bpt4_team). No part changes size.
const BPY = { n: ['co', 'hd', 'mz', 'tl', 'wi0', 'wi1', 'wo0', 'wo1', 'lg0', 'lg1'], T: 1.7, up: .55 /* how far the claws hang below the belly */ };
BPB.flyer = q => {
  q('co', .045, 0, k => { k.box(1.26, .8, 1.8, 0, .5, 0, { l: 'hull', r: 'hull', b: 'u3', f: 'mach', d: 'metal', x: 'main' }, 0, 0, 0, .1); bpcT(k, [.9, 1.0, 1.3, -.2], [1.12, .6, .9, -.25], { t: 'haz', x: 'edge' }); });
  q('co', 0, 1.5, k => { for (const s of [-1, 1]) k.box(.3, .22, .06, s * .32, .5, -.92, 'warm', 0, 0, 0, 0); });
  q('hd', .045, 0, k => { k.box(1.12, .84, .86, 0, 0, 0, { l: 'pod', r: 'pod', t: 'cap', x: 'main' }, 0, 0, 0, .14); k.add(new HVKit().turn(8, [[.4, .38, 'edge'], [.38, .52]], { top: 'ink' }), new THREE.Matrix4().makeRotationX(HCPI / 2)); });
  q('hd', 0, 1.9, k => k.add(new HVKit().turn(8, [[.27, .5, 'warm'], [.2, .58, 'warm']], { top: 'warm' }), new THREE.Matrix4().makeRotationX(HCPI / 2)));
  q('hd', 0, 0, k => { for (const s of [-1, 1]) k.box(.14, .14, .6, s * .3, -.46, .34, 'metal', 0, 0, 0, 0); });
  q('mz', 0, 2.6, k => { for (const s of [-1, 1]) k.box(.22, .22, .5, s * .3, -.46, .85, 'warm', 0, 0, 0, 0); });
  q('tl', .04, 0, k => { for (const s of [-1, 1]) bpcT(k, [0, .1, .5, 0, s * .4], [.85, .08, .3, -.12, s * .5], { l: 'g2', r: 'g2', x: 'main' }); });
  for (const i of [0, 1]) { const s = i ? -1 : 1, art = (a, b) => i ? { l: a, r: b, x: 'rim' } : { r: a, l: b, x: 'rim' };
    q('wi' + i, .045, 0, k => { bpcT(k, [0, .17, 1.8, 0], [.94, .14, 1.62, -.06], art('u1', 'u2')); }); q('wo' + i, .045, 0, k => { bpcT(k, [0, .14, 1.62, -.06], [.94, .1, .84, -.36], art('g1', 'hull')); });
    q('lg' + i, .035, 0, k => { bpcT(k, [-.5, .24, .3], [0, .28, .44], { x: 'metal' }); bpcT(k, [-.92, .3, .16, .16], [-.46, .26, .4, .04], { f: 'haz', x: 'main' }); void s; }); } };
function bpyPose(m, t) { const O = {}, L = (a, b, u) => a + (b - a) * u, b = m === 'build', e = (a, c) => { const u = b ? Math.max(0, Math.min(1, (t - a) / (c - a))) : 1; return u * u * (3 - 2 * u); }, k = (a, c) => { const u = b ? Math.max(0, Math.min(1, (t - a) / (c - a))) : 1; return u >= 1 ? 1 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; }, at = (P, M) => new THREE.Matrix4().multiplyMatrices(P, M);
  const wi = k(.25, .85), wo = k(.55, 1.1), lg = k(.95, 1.45), hd = k(.6, 1.2), tl = k(1.0, 1.55), ph = t * HCPI * 2, fl = b ? 0 : m === 'fire' ? .25 : .5, f = m === 'fire' ? Math.exp(-((t * 2) % 1) * 5) : 0, cyc = m === 'fire' ? ph * 3 : ph, a1 = Math.sin(cyc) * fl, a2 = Math.sin(cyc - 1.1) * fl * 1.1;
  const T = bpgM(0, BPY.up * lg - (b ? 0 : Math.sin(cyc) * .07) , -f * .12, -f * .12, 0, 0); O.co = T; O.hd = at(T, bpgM(0, L(1.42, 1.02, hd), L(.44, 1.02, hd), L(0, .12, hd), 0, 0)); O.mz = at(O.hd, bpgM(0, 0, 0, 0, 0, 0, f > .4 ? 1 : 0)); O.tl = at(T, bpgM(0, .95, -.74, L(1.35, -.55, tl), 0, 0));
  for (const i of [0, 1]) { const s = i ? -1 : 1; O['wi' + i] = at(T, bpgM(s * L(.86, .62, wi), .92, 0, 0, 0, -s * (wi * 1.42 - a1))); O['wo' + i] = at(O['wi' + i], bpgM(0, .94, 0, 0, 0, s * (L(1.5, -.12, wo) + a2))); O['lg' + i] = at(T, bpgM(s * L(.78, .5, lg), L(.4, .15, lg), L(-.45, .2, lg), L(-1.57, .25 + (b ? 0 : Math.sin(cyc * (m === 'fire' ? 1 : 1) + i) * .12), lg), 0, s * lg * .18)); }
  return O; }
bpcKind = (f0 => function (kind, styles) { if (kind !== 'flyer') return f0(kind, styles); const D = [], c = {}, n = BPY.n.length; let fr = 0; const clip = (nm, k, f) => { c[nm] = [fr, k]; for (let i = 0; i < k; i++) { const O = f(i); fr++; for (const b of BPY.n) { const e = O[b].elements; D.push(e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]); } } };
  clip('build', Math.ceil(BPY.T * BPC.fps) + 1, i => bpyPose('build', Math.min(BPY.T, i / BPC.fps))); clip('walk', 14, i => bpyPose('walk', i / 14)); c.idle = c.walk; clip('fire', 24, i => bpyPose('fire', i / 24));
  const T = new THREE.DataTexture(new Float32Array(D), n * 3, fr, THREE.RGBAFormat, THREE.FloatType); T.needsUpdate = true; T.generateMipmaps = false; const id = {}; BPY.n.forEach((b, i) => { id[b] = i; }); const lo = bpcBody('flyer', id), B = { kind, T, c, n, frames: fr, len: BPY.T, stride: 1, lo, tris: [lo.index.count / 3, 0] }; B.m = styles.map((e, s) => [bpcMesh(lo, bpcMat(e, T), BPCMAX, 'pitmob_flyer' + s)]); return BPC.K.flyer = B; })(bpcKind);
//@GAME
