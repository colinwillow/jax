// ================================================================ CITY SCENE-OBJECT KIT, `CKO` (Colin, Dec 20 2026: "reusable city pieces IN OUR STYLE -- our dark block kit, pink + cyan
// neon accents, hazard stripes, self-lit glow parts, night first; never photoreal copies"). Refs: images/reference/city/props/ + the beat 1 mood
// (images/reference/city/beat1_landing_mood_colin.png). THIS PART MAKES PIECES; the beat workers place them.
// GROUP 1 (the beat 1 landing's list): torn sigil BANNERS on poles (the cloth sways), glowing CUBE LAMPS (flicker), TECH CRATES + TECH CASES, FLOOR CABLES,
//   RAILINGS with hazard posts, broken stone SLABS + a leaning slab, breakable BLOCK heaps (the city's own cells), MOSS clumps + hanging VINES.
// BUILT FROM THE KIT (05za): conBlk / conGlow / conTube / conSigil into a list, kitMat (vertex colour + aG glow + aAO shade: one program). Two ways to use a piece:
//   ckoBuild(id, L, F, o)       push its geometry into YOUR list L at frame F = { x, y, z, ry } -> merge it into your own draw (conMerge / mergeGeometries); returns its
//                               collider boxes (world [x0, y0, z0, x1, y1, z1]) for you to make solid
//   ckoPlace(id, x, y, z, ry, o) one INSTANCE from the piece's shared pool (every lamp in the city = 2 draws), its STATIC collider, alive (flicker / sway / hit reactions)
//   ckoCable(pts, o) / ckoRail(a, b, o) / ckoBlocks(x, y, z, w, d, h, o)  run pieces (a hose along points, a railing between two points, a breakable heap of cells)
// Hits: a shot / her melee / a blast on a placed piece -> sparks + a jolt (+ a lamp stutter). Every program is warmed at load (0 compiles in play).
// Sandbox ?sb=ckit (DEV): the lineup, day / night. Debug: JAX.cko (CKO, place, build, cable, rail, blocks, cost, kinds).
const CKO = { on: /[?&]sb=ckit\b/.test(location.search), K: {}, recs: [], t: 0, err: null, built: false, lbl: [],
  react: (() => { try { return localStorage.getItem('jax.ckoReact') !== 'OFF'; } catch (e) { return true; } })(),
  flick: (() => { try { return localStorage.getItem('jax.ckoFlick') !== 'OFF'; } catch (e) { return true; } })() };
const CKC = { dk: 0x2a2633, dk2: 0x3a3044, metal: 0x4a4256, metal2: 0x5c5468, stone: 0x6a6078, stone2: 0x7e7490, stone3: 0x463f52, pk: 0xff3ad2, cy: 0x3fe8ff, amber: 0xffb030,
  cloth: 0xc03a82, cloth2: 0x9a2a6a, haz: 0xd9a81e, hazK: 0x1c1a20, crate: 0x52657c, crate2: 0x637891, orange: 0xd8782a, moss: 0x5f8a32, moss2: 0x78a040, vine: 0x4a6236, leaf: 0x5e8a3a };
/* (merge with mergeGeometries, NOT 05za conMerge: conMerge repaints every vertex from the hub's palette hash when CONPAL is on) */
function ckoMerge(L) { const g = mergeGeometries(L); for (const q of L) q.dispose(); L.length = 0; return g; }
const ckoH = (a, b, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
// ---- THE PIECES: build(K, o) pushes into K.body / K.glow / K.sway (the swaying part, built about its PIVOT) with the kit's helpers in the piece's own frame
function ckoKit() { const K = { body: [], glow: [], sway: [] }, F0 = { x: 0, y: 0, z: 0, ry: 0 };
  K.B = (w, h, d, x, y, z, col, opt = {}, L = K.body) => conBlk(L, opt.F || F0, w, h, d, x, y, z, col, opt);
  K.G = (w, h, d, x, y, z, col, k = 1.4, opt = {}, L = K.glow) => conGlow(L, opt.F || F0, w, h, d, x, y, z, col, k, opt);
  K.T = (pts, r, col, glow = 0, L = K.body) => conTube(L, pts.map(p => Array.isArray(p) ? new THREE.Vector3(...p) : p), r, col, glow);
  return K; }
const CKOK = {
  /* BANNER: a 5.2 m dark pole on a bolted footing, a crossbar with end caps + a cyan neon under it; the TORN magenta cloth (strips of uneven length, ragged tips,
     the triangle SIGIL in neon) hangs from the bar and SWAYS (its own pool, pivot on the bar) */
  banner: { box: [.3, 5.3, .3], tags: ['pole'], pivot: [0, 5.05, 0], build(K, o = {}) { const s = o.seed || 1, PK = o.col === 'cyan' ? CKC.cy : CKC.pk;
    K.B(.6, .12, .6, 0, .06, 0, CKC.metal); for (const [a, b] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) K.B(.07, .06, .07, a, .15, b, CKC.metal2, { ch: .01 });
    K.B(.16, 5.2, .16, 0, 2.7, 0, CKC.dk); K.B(.22, .3, .22, 0, .45, 0, CKC.dk2); K.B(.22, .2, .22, 0, 5.2, 0, CKC.dk2);
    K.B(1.8, .1, .1, 0, 5.1, .1, CKC.dk2); for (const sx of [-1, 1]) K.B(.14, .16, .14, sx * .92, 5.1, .1, CKC.metal2, { ch: .02 }); K.G(1.5, .035, .035, 0, 5.03, .16, CKC.cy, 1.3);
    const Ls = K.sway, P = { F: { x: 0, y: -5.05, z: .1, ry: 0 } };   /* the cloth, about the pivot (the bar) */
    for (let q = 0; q < 5; q++) { const ln = 2.3 + ckoH(s * 7, q, 31) * 1.2 - (q === 1 || q === 3 ? .55 : 0), x = -.6 + q * .3, col = q % 2 ? CKC.cloth2 : CKC.cloth;
      K.G(.3, ln, .03, x, 5.05 - ln / 2, 0, col, .12, Object.assign({ ch: .005 }, P), Ls);   /* (faintly self-lit: the torn pink reads at night) */
      for (const sd of [-1, 1]) K.G(.17, .22, .028, x + sd * .07, 5.05 - ln - .06, 0, col, .12, Object.assign({ ch: .004, rz: sd * .55 }, P), Ls); }   /* the ragged tips */
    K.B(.12, .18, .035, -.16, 3.4, .002, CKC.dk, Object.assign({ ch: .005, rz: .5 }, P), Ls); K.B(.1, .12, .035, .38, 3.1, .002, CKC.dk, Object.assign({ ch: .005, rz: -.4 }, P), Ls);   /* burn holes */
    conSigil(Ls, P.F, 0, 4.05, .03, .72, PK, 1.5); } },
  /* CUBE LAMP: a short post on a plate, a cap with corner pins, a GLOWING cube in a dark edge frame (pink / cyan); it flickers */
  cubeLamp: { box: [.5, 1.35, .5], tags: ['cover'], build(K, o = {}) { const C = o.col === 'cyan' ? CKC.cy : CKC.pk;
    K.B(.34, .08, .34, 0, .04, 0, CKC.metal); K.B(.13, .82, .13, 0, .48, 0, CKC.dk); K.B(.46, .07, .46, 0, .92, 0, CKC.dk2);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { K.B(.05, .42, .05, a * .2, 1.15, b * .2, CKC.dk, { ch: .01 }); }   /* the frame's 4 uprights */
    for (const y of [.96, 1.36]) for (const s of [-1, 1]) { K.B(.44, .04, .04, 0, y, s * .2, CKC.dk, { ch: .008 }); K.B(.04, .04, .44, s * .2, y, 0, CKC.dk, { ch: .008 }); }
    K.G(.34, .36, .34, 0, 1.16, 0, C, 1.7); K.B(.18, .04, .18, 0, 1.4, 0, CKC.metal2, { ch: .01 }); } },
  /* TECH CRATE: 1.3 x .95 x .95 blue-grey case (cover, a perch): a lid seam, orange corner plates, side handles, a lit SCREEN in a bezel, a hazard label, feet */
  techCrate: { box: [1.3, .95, .95], tags: ['cover', 'perch'], build(K, o = {}) { const C = o.col === 'pink' ? CKC.pk : CKC.cy;
    K.B(1.3, .78, .95, 0, .49, 0, CKC.crate, { ch: .06 }); K.B(1.34, .1, .99, 0, .9, 0, CKC.crate2, { ch: .04 }); K.B(1.32, .03, .97, 0, .82, 0, CKC.dk, { ch: .01 }); for (const sz of [-1, 1]) K.G(1.0, .025, .02, 0, .82, sz * .49, C, .9); K.G(.02, .025, .7, .66, .82, 0, C, .9);   /* the lid seam lit */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.B(.18, .24, .18, sx * .58, .2, sz * .4, CKC.orange, { ch: .03 }); K.B(.16, .14, .16, sx * .59, .88, sz * .41, CKC.orange, { ch: .03 }); }
    for (const sx of [-1, 1]) { K.B(.04, .05, .36, sx * .67, .62, 0, CKC.metal2, { ch: .01 }); for (const z of [-.16, .16]) K.B(.05, .1, .04, sx * .66, .62, z, CKC.metal2, { ch: .01 }); }
    K.B(.62, .3, .04, -.1, .5, .48, CKC.dk, { ch: .02 }); K.G(.52, .2, .02, -.1, .5, .5, C, 1.5); K.G(.08, .03, .02, .38, .62, .49, CKC.amber, 1.6);
    for (let i = 0; i < 4; i++) K.B(.06, .12, .02, .3 + i * .075, .42, .485, i % 2 ? CKC.hazK : CKC.haz, { ch: .004, rz: .5 });
    for (const sx of [-1, 1]) K.B(.16, .08, .8, sx * .45, .04, 0, CKC.dk, { ch: .02 }); } },
  /* TECH CASE: a small .8 x .48 x .5 hard case (a pickup look): a carry handle, latches, a pink status strip, corner guards */
  techCase: { box: [.8, .5, .5], tags: ['cover', 'pickup'], build(K, o = {}) { const C = o.col === 'cyan' ? CKC.cy : CKC.pk;
    K.B(.8, .4, .5, 0, .22, 0, CKC.crate2, { ch: .05 }); K.B(.82, .04, .52, 0, .3, 0, CKC.dk, { ch: .01 });
    for (const sx of [-1, 1]) { K.B(.06, .12, .04, sx * .22, .32, .26, CKC.metal2, { ch: .01 }); K.B(.06, .14, .06, sx * .12, .5, 0, CKC.dk, { ch: .01 }); }
    K.B(.3, .05, .07, 0, .57, 0, CKC.dk, { ch: .015 }); K.G(.44, .03, .02, 0, .18, .255, C, 1.6);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.B(.1, .1, .1, sx * .37, .06, sz * .22, CKC.orange, { ch: .02 }); } },
  /* SLAB: a broken patch of floor stone -- tiles cracked apart and tipped, a few chips (a low perch); o.seed picks the break */
  slab: { box: [2.4, .45, 2.0], tags: ['perch'], build(K, o = {}) { const s = o.seed || 1;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { if (ckoH(i, j, s) < .12) continue; const r = (k) => ckoH(i * 3 + k, j * 5 + k, s) - .5, col = ckoH(j, i, s + 3) < .5 ? CKC.stone : CKC.stone2;
      K.B(.74 + r(1) * .1, .2 + r(2) * .06, .9 + r(3) * .1, -.8 + i * .8 + r(4) * .08, .1 + Math.abs(r(5)) * .18, -.48 + j * .96 + r(6) * .06, col, { ch: .05, rx: r(7) * .28, rz: r(8) * .3, ry: r(9) * .2 }); }
    for (let k = 0; k < 5; k++) K.B(.16 + ckoH(k, 2, s) * .1, .1, .14, (ckoH(k, 4, s) - .5) * 2.2, .05, (ckoH(k, 6, s) - .5) * 1.8, CKC.stone3, { ch: .03, ry: k }); } },
  /* LEANING SLAB: a big broken wall slab propped at an angle (cover), a cyan crack line glowing in it, chips at its foot */
  slabLean: { box: [2.2, 1.6, .9], tags: ['cover'], build(K, o = {}) { const s = o.seed || 1;
    K.B(2.2, 2.2, .32, 0, 1.0, 0, CKC.stone2, { ch: .07, rx: -.55 }); K.B(1.0, .8, .3, .55, 1.65, -.37, CKC.stone, { ch: .06, rx: -.55, rz: .1 });
    K.G(.04, 1.2, .02, -.2, 1.0, .18, CKC.cy, .9, { rx: -.55, rz: .2 }); K.G(.5, .03, .02, .1, .7, .26, CKC.cy, .9, { rx: -.55, rz: -.3 });
    for (let k = 0; k < 4; k++) K.B(.24, .16, .22, -.8 + k * .5, .08, .55 + ckoH(k, 1, s) * .2, CKC.stone3, { ch: .04, ry: k * .9 }); } },
  /* MOSS: low clumps (two greens) over a footprint, a few small CYAN alien buds that glow at night */
  moss: { box: null, tags: [], build(K, o = {}) { const s = o.seed || 1, R = o.r || 1.1;
    for (let k = 0; k < 14; k++) { const a = ckoH(k, 1, s) * 6.283, d = Math.sqrt(ckoH(k, 2, s)) * R, w = .22 + ckoH(k, 3, s) * .3;
      K.B(w, .08 + ckoH(k, 4, s) * .08, w * (.7 + ckoH(k, 5, s) * .5), Math.cos(a) * d, .05, Math.sin(a) * d, k % 3 ? CKC.moss : CKC.moss2, { ch: .03, ry: a }); }
    for (let k = 0; k < 12; k++) { const a = ckoH(k, 7, s) * 6.283, d = ckoH(k, 8, s) * R * .8; K.G(.06, .08, .06, Math.cos(a) * d, .14, Math.sin(a) * d, CKC.cy, 1.1); } } },
  /* VINES: strands hanging from a ledge (its top at y 0, hanging down o.len m), curling, with leaf flecks and a few glowing buds */
  vines: { box: null, tags: [], build(K, o = {}) { const s = o.seed || 1, L = o.len || 2.6, n = o.n || 7, W = o.w || 2;
    for (let k = 0; k < n; k++) { const x = -W / 2 + W * (k + .5) / n + (ckoH(k, 1, s) - .5) * .2, ln = L * (.45 + ckoH(k, 2, s) * .55), pts = [];
      for (let q = 0; q <= 6; q++) { const u = q / 6; pts.push([x + Math.sin(u * 5 + k) * .08, -ln * u, .04 + u * u * .25 + Math.cos(u * 4 + k) * .05]); }
      K.T(pts, .028, CKC.vine); for (let q = 1; q < 6; q++) { const p = pts[q]; K.B(.12, .06, .02, p[0] + .05, p[1], p[2], q % 2 ? CKC.leaf : CKC.moss2, { ch: .005, rz: .6 * (q % 2 ? 1 : -1) }); }
      if (k % 2 === 0) { const p = pts[6]; K.G(.05, .06, .05, p[0], p[1] - .02, p[2], CKC.cy, 1.2); } }
    K.B(W + .2, .12, .3, 0, .02, .05, CKC.moss, { ch: .04 }); } },
};
// ---- POOLS: one instanced mesh per piece type + layer (body + glow in ONE geometry: the kit material draws both; the SWAY layer its own pool)
function ckoGeo(id, o = {}) { const K = ckoKit(); CKOK[id].build(K, o); const out = {}; const main = K.body.concat(K.glow); if (main.length) out.main = ckoMerge(main); if (K.sway.length) out.sway = ckoMerge(K.sway);
  for (const g of Object.values(out)) g.computeBoundingSphere(); return out; }
function ckoKind(id, o = {}) { const key = id + (o.col ? ':' + o.col : '') + (o.seed != null ? ':s' + o.seed : ''); if (CKO.K[key]) return CKO.K[key];
  const G = ckoGeo(id, o), cap = o.cap || 64, Kd = CKO.K[key] = { id, key, meshes: {}, n: 0, cap, tris: 0 };
  for (const [layer, g] of Object.entries(G)) { const m = new THREE.InstancedMesh(g, kitMat(), cap); m.count = 0; m.name = 'cko ' + key + ' ' + layer; m.castShadow = true; m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.userData.noLook = true; scene.add(m); Kd.meshes[layer] = m; Kd.tris += g.attributes.position.count / 3; }
  return Kd; }
const _ckoM = new THREE.Matrix4(), _ckoQ = new THREE.Quaternion(), _ckoE = new THREE.Euler(), _ckoV = new THREE.Vector3(), _ckoS = new THREE.Vector3(1, 1, 1), _ckoP = new THREE.Vector3();
function ckoPose(R) { const D = CKOK[R.id], j = R.jolt > .01 ? Math.sin(CKO.t * 38 + R.ph) * R.jolt * .04 : 0; _ckoE.set(j, R.ry, j * .7, 'YXZ'); _ckoQ.setFromEuler(_ckoE); _ckoM.compose(R.p, _ckoQ, R.sc || _ckoS);
  const M = R.Kd.meshes; if (M.main) { M.main.setMatrixAt(R.i, _ckoM); M.main.instanceMatrix.needsUpdate = true; }
  if (M.sway) { const pv = D.pivot || [0, 0, 0]; _ckoP.set(...pv).applyQuaternion(_ckoQ).add(R.p); _ckoE.set(R.sw || 0, R.ry, j * .7 + (R.sw2 || 0), 'YXZ'); _ckoQ.setFromEuler(_ckoE); _ckoM.compose(_ckoP, _ckoQ, R.sc || _ckoS); M.sway.setMatrixAt(R.i, _ckoM); M.sway.instanceMatrix.needsUpdate = true; } }
function ckoTint(R, k) { for (const m of Object.values(R.Kd.meshes)) { m.instanceColor.setXYZ(R.i, k, k, k); m.instanceColor.needsUpdate = true; } }
function ckoCull(Kd) { const b = new THREE.Box3(); for (const R of CKO.recs) if (R.Kd === Kd) b.expandByPoint(R.p); if (b.isEmpty()) return; b.expandByScalar(7); for (const m of Object.values(Kd.meshes)) { m.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); m.frustumCulled = true; } }
/* PLACE one live instance (world frame; quarter turns keep the collider exact: colliders are axis-aligned) */
function ckoPlace(id, x, y, z, ry = 0, o = {}) { const D = CKOK[id]; if (!D) throw new Error('cko: no piece ' + id); const Kd = ckoKind(id, o); if (Kd.n >= Kd.cap) return null;
  const R = { id, Kd, i: Kd.n++, p: new THREE.Vector3(x, y, z), ry, o, tags: (D.tags || []).slice(), jolt: 0, hit: 0, ph: ckoH(x, z, 7) * 50, sc: o.scale ? new THREE.Vector3(o.scale, o.scale, o.scale) : null };
  CKO.recs.push(R); for (const m of Object.values(Kd.meshes)) { m.count = Kd.n; m.visible = true; } ckoPose(R);
  if (D.box && o.solid !== false) { const k = o.scale || 1, [w, h, d] = D.box.map(v => v * k), q = Math.abs(Math.sin(ry)) > .7, hw = (q ? d : w) / 2, hd = (q ? w : d) / 2;
    R.st = { min: new THREE.Vector3(x - hw, y, z - hd), max: new THREE.Vector3(x + hw, y + h, z + hd), m: null, surf: 'metal', cko: R }; STATIC.push(R.st); }
  ckoCull(Kd); return R; }
/* BUILD into the caller's own list (merge it into your draw); returns world collider boxes [x0, y0, z0, x1, y1, z1] (none made solid here) */
function ckoBuild(id, L, F, o = {}) { const D = CKOK[id], K = ckoKit(); D.build(K, o); const M = new THREE.Matrix4().compose(new THREE.Vector3(F.x, F.y || 0, F.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), F.ry || 0), new THREE.Vector3(1, 1, 1));
  for (const g of K.body.concat(K.glow)) { g.applyMatrix4(M); L.push(g); }
  if (K.sway.length) { const pv = D.pivot || [0, 0, 0], P = new THREE.Matrix4().makeTranslation(...pv); for (const g of K.sway) { g.applyMatrix4(P).applyMatrix4(M); L.push(g); } }
  if (!D.box) return []; const [w, h, d] = D.box, q = Math.abs(Math.sin(F.ry || 0)) > .7, hw = (q ? d : w) / 2, hd = (q ? w : d) / 2; return [[F.x - hw, F.y || 0, F.z - hd, F.x + hw, (F.y || 0) + h, F.z + hd]]; }
// ---- RUN PIECES (one merged draw per call: an instanced mesh of 1, the same program)
function ckoMesh(L, name) { if (!L.length) return null; const g = ckoMerge(L); g.computeBoundingSphere(); const m = new THREE.InstancedMesh(g, kitMat(), 1); m.setMatrixAt(0, new THREE.Matrix4());
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); m.name = 'cko ' + name; m.castShadow = m.receiveShadow = true; m.userData.noLook = true;
  m.boundingSphere = g.boundingSphere.clone(); scene.add(m); (CKO.runs || (CKO.runs = [])).push({ name, m, tris: g.attributes.position.count / 3 }); return m; }
/* FLOOR CABLE: a fat hose along world points (y = the floor), clamps every ~2.5 m, a connector box at each end with a lit pin, a thin pink / cyan glow line on top */
function ckoCable(pts, o = {}, L = null) { const own = !L; L = L || []; const P = pts.map(p => new THREE.Vector3(p[0], (p[1] || 0) + .12, p[2])), C = new THREE.CatmullRomCurve3(P), len = C.getLength(), col = o.col === 'cyan' ? CKC.cy : CKC.pk, n = Math.max(8, Math.round(len * 2));
  const S = C.getSpacedPoints(n); conTube(L, S, .12, CKC.dk2); conTube(L, S.map(p => p.clone().setY(p.y + .1)), .025, col, .7);
  for (let k = 3; k < n - 2; k += 5) { const p = S[k], t = C.getTangentAt(k / n), F = { x: p.x, y: p.y - .12, z: p.z, ry: Math.atan2(t.x, t.z) }; conBlk(L, F, .4, .3, .3, 0, .14, 0, CKC.metal, { ch: .04 }); conBlk(L, F, .5, .06, .12, 0, .02, 0, CKC.metal2, { ch: .01 }); }
  for (const u of [0, 1]) { const p = S[u ? n : 0], t = C.getTangentAt(u ? 1 : 0), F = { x: p.x, y: p.y - .12, z: p.z, ry: Math.atan2(t.x, t.z) }; conBlk(L, F, .55, .4, .7, 0, .2, 0, CKC.dk, { ch: .05 }); conGlow(L, F, .3, .06, .04, 0, .3, u ? .36 : -.36, col, 1.6); }
  return own ? ckoMesh(L, 'cable') : null; }
/* RAILING from a to b (world, at y): HAZARD POSTS every ~1.6 m (yellow / black bands, an amber cap light on the end posts), two rails, a cyan strip on the top
   rail; a collider per post (a low wall she cannot walk through, can vault) */
function ckoRail(a, b, o = {}, L = null) { const own = !L; L = L || []; const y = a[1] || 0, dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), Fm = { x: (a[0] + b[0]) / 2, y, z: (a[2] + b[2]) / 2, ry }, boxes = [];
  for (const yy of [.55, 1.05]) conBlk(L, Fm, .07, .07, len, 0, yy, 0, CKC.metal, { ch: .015 }); conGlow(L, Fm, .03, .03, len - .1, 0, 1.1, 0, CKC.cy, 1.4);
  const n = Math.max(1, Math.round(len / 1.6)); for (let q = 0; q <= n; q++) { const t = q / n, x = a[0] + dx * t, z = a[2] + dz * t, F = { x, y, z, ry };
    conBlk(L, F, .26, .08, .26, 0, .04, 0, CKC.metal2, { ch: .02 }); for (let k = 0; k < 5; k++) { if (k % 2) conBlk(L, F, .14, .2, .14, 0, .14 + k * .2 + .1, 0, CKC.hazK, { ch: .015 }); else conGlow(L, F, .14, .2, .14, 0, .14 + k * .2 + .1, 0, CKC.haz, .14); }   /* the yellow bands faintly self-lit: they read at night */
    conBlk(L, F, .18, .06, .18, 0, 1.17, 0, CKC.dk, { ch: .015 }); if (q === 0 || q === n) conGlow(L, F, .12, .1, .12, 0, 1.25, 0, CKC.amber, 1.6);
    const st = { min: new THREE.Vector3(x - .15, y, z - .15), max: new THREE.Vector3(x + .15, y + 1.2, z + .15), m: null, surf: 'metal' }; if (o.solid !== false) STATIC.push(st); boxes.push(st); }
  if (own) ckoMesh(L, 'rail'); return boxes; }
/* BREAKABLE BLOCKS: a heap of the city's own cells (01 addCell, the PJ block styles: dark foundation + bolted grey), a ragged broken top, a few tipped off;
   x / y / z = the heap's min corner in world metres, w / d / h its size. Placed at run time: no self-rebuild unless o.record. -> { sid, n } */
function ckoBlocks(x, y, z, w, d, h, o = {}) { const sid = nextSid++, I0 = Math.round(x / CELL), J0 = Math.round(y / CELL), K0 = Math.round(z / CELL), I = Math.round(w / CELL), J = Math.round(h / CELL), Kk = Math.round(d / CELL), s = o.seed || 1; let n = 0;
  for (let i = 0; i < I; i++) for (let k = 0; k < Kk; k++) { const top = J - Math.floor(ckoH(i, k, s) * Math.min(J, 3) * (o.rag ?? 1)); for (let j = 0; j < top; j++) {
      const fam = j === 0 ? 'pj5' : ckoH(i, j + k * 3, s + 1) < .18 ? 'pj6' : 'pj0'; addCell(I0 + i, J0 + j, K0 + k, FAMCOL[fam] || 0x56525e, sid, fam); n++; } }
  if (o.hold) ANCHSID.add(sid); try { cellsDirty(); } catch (e) {} return { sid, n }; }
// ---- HITS: shots / her melee / blasts on placed pieces (no-ops while none are placed)
function ckoAt(p, pad = .15) { for (const R of CKO.recs) { const s = R.st; if (s && p.x > s.min.x - pad && p.x < s.max.x + pad && p.y > s.min.y - pad && p.y < s.max.y + pad && p.z > s.min.z - pad && p.z < s.max.z + pad) return R; } return null; }
function ckoHit(R, k, p, src) { if (!CKO.react) return; R.jolt = Math.max(R.jolt, k); R.hit = Math.max(R.hit, .3 + .4 * k); if (src !== 'blast' && p) for (let i = 0; i < (src === 'melee' ? 10 : 6); i++) {
    const v = new THREE.Vector3(rand(-1, 1), rand(-.2, 1.2), rand(-1, 1)).normalize().multiplyScalar(rand(3, 7)); puff(p, v, rand(.18, .34), .06, .02, facH(0xffffff), facH(R.id === 'cubeLamp' ? 0x60f0ff : 0xffc060), true, 1, 1.5, -10); }
  if (src === 'melee') try { sfxSet('imp_metal', .55, .9, 1.1); } catch (e) {} }
bulletHit = (f => function (p, dir, dmg) { if (CKO.recs.length) try { const R = ckoAt(p); if (R) { ckoHit(R, .6, p, 'shot'); return 'block_metal'; } } catch (e) {} return f.apply(this, arguments); })(bulletHit);
explode = (f => function (p, R = 2.3) { const out = f.apply(this, arguments); if (CKO.recs.length && p) try { for (const Q of CKO.recs) { const d = Q.p.distanceTo(p); if (d < R + 2.5) ckoHit(Q, Math.min(1.4, 1.6 - d / (R + 2.5)), null, 'blast'); } } catch (e) {} return out; })(explode);
melSweep = (f => function (m) { const r = f.apply(this, arguments); if (CKO.recs.length && m && m.last) try { for (const b of m.last) { const R = ckoAt(b); if (R && !m.hitT.has(R)) { m.hitT.set(R, m.t); ckoHit(R, 1.2, b, 'melee'); } } } catch (e) {} return r; })(melSweep);
// ---- THE TICK: lamps flicker, banners sway in the wind, jolts settle
function ckoTick(dt) { CKO.t += dt; const t = CKO.t; for (const R of CKO.recs) { let pose = false;
    if (R.jolt > .01) { R.jolt = Math.max(0, R.jolt - dt * 3); pose = true; } else if (R.jolt) { R.jolt = 0; pose = true; } R.hit = Math.max(0, R.hit - dt);
    if (R.Kd.meshes.sway) { R.sw = Math.sin(t * 1.3 + R.ph) * .07 + Math.sin(t * 3.1 + R.ph * 2) * .025 + (R.hit > 0 ? Math.sin(t * 20) * .15 * R.hit : 0); R.sw2 = Math.sin(t * .9 + R.ph) * .03; pose = true; }
    if (pose) ckoPose(R);
    if (R.id === 'cubeLamp') { let k = .92 + .08 * Math.sin(t * 7 + R.ph); if (CKO.flick && Math.sin(t * 1.1 + R.ph) > .985) k = Math.sin(t * 61) > 0 ? .3 : 1; if (R.hit > 0) k *= Math.sin(t * 70) > 0 ? 1.4 : .15; ckoTint(R, k); } } }
// ---- WARM-UP: the kit material's INSTANCED variant (+ its shadow) in the scene from load, so the loader compiles it (the merged runs share the pool's program)
setTimeout(() => { try { const g = ckoMerge([ckoKitOne()]); const w = new THREE.InstancedMesh(g, kitMat(), 1); w.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -70, 0));
    w.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); w.castShadow = w.receiveShadow = true; w.visible = false; w.name = 'cko warm'; scene.add(w); CKO.warm = w; } catch (e) { CKO.err = 'warm ' + e.message; } }, 0);
function ckoKitOne() { const L = []; conBlk(L, { x: 0, y: 0, z: 0, ry: 0 }, .2, .2, .2, 0, 0, 0, CKC.dk); return L[0]; }
// ---- cost: per piece type = its draws (main + sway, all instances) + its triangles each
function ckoCost() { const out = {}; for (const Kd of Object.values(CKO.K)) if (Kd.n) out[Kd.key] = { n: Kd.n, draws: Object.keys(Kd.meshes).length, tris: Math.round(Kd.tris) };
  for (const r of CKO.runs || []) out[r.name] = out[r.name] ? { n: out[r.name].n + 1, draws: out[r.name].draws + 1, tris: out[r.name].tris + Math.round(r.tris) } : { n: 1, draws: 1, tris: Math.round(r.tris) }; return out; }
// ================================================================ THE LINEUP SANDBOX (?sb=ckit): every piece on a kit floor in the void, day + night, its cost on its label
if (CKO.on) { try { QUIET.r = 1e9; } catch (e) {} try { HIVE.built = 1; } catch (e) {} try { SKYLIFE.on = false; } catch (e) {} try { WXC.mode = 'CLEAR'; } catch (e) {}
  genChunkG = function* (cx, cz) { const ch = { cx, cz, keys: [], sids: [], statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [] }; chunks.set(cx + ',' + cz, ch); ch.skip = 1; return ch; }; }
function ckoSandbox() { CKO.built = true; const X = -4000, Z = -4000, P = player, lab = (s, x, y, z, k) => CKO.lbl.push({ s, p: new THREE.Vector3(X + x, y, Z + z), k }); CKO.site = [X, Z];
  { const L = []; for (let x = -20; x < 20; x += 2) for (let z = -8; z < 10; z += 2) conBlk(L, { x: X + x + 1, y: 0, z: Z + z + 1, ry: 0 }, 1.96, .3, 1.96, 0, -.15, 0, ckoH(x, z, 2) < .5 ? CKC.stone3 : CKC.stone, { ch: .04 });
    for (let x = -20; x < 20; x += 4) conGlow(L, { x: X + x + 2, y: 0, z: Z + 3.2, ry: 0 }, 2.6, .02, .1, 0, .005, 0, CKC.pk, 1.1); ckoMesh(L, 'sandbox floor'); }
  const S = (id, x, z, ry, o, s) => { const R = ckoPlace(id, X + x, 0, Z + z, ry, o); if (s) lab(s, x, (CKOK[id].box ? CKOK[id].box[1] : 1) + .5, z, R.Kd.key); return R; };
  S('banner', -17, -4, 0, {}, 'BANNER (torn, sigil, sways)'); S('banner', -14.5, -4, 0, { col: 'cyan', seed: 2 });
  S('cubeLamp', -11.5, -4, 0, {}, 'CUBE LAMP'); S('cubeLamp', -10.2, -4, 0, { col: 'cyan' });
  S('techCrate', -7, -4, 0, {}, 'TECH CRATE'); S('techCrate', -7, -2.6, Math.PI / 2, { col: 'pink' }); S('techCase', -4.6, -4, .3, {}, 'TECH CASE');
  S('slab', -1, -4, 0, { seed: 1 }, 'BROKEN SLAB'); S('slabLean', 3, -4, 0, { seed: 1 }, 'LEANING SLAB');
  ckoBlocks(X + 6, 0, Z - 5.5, 3, 2, 2.5, { seed: 3 }); lab('BREAKABLE BLOCKS (city cells)', 7.5, 3, -4.5, null);
  S('moss', 11.5, -4, 0, { seed: 1 }, 'MOSS'); { const R = S('vines', 15.5, -6, 0, { seed: 1 }); R.p.y = 3; ckoPose(R); ckoBlocks(X + 14, 0, Z - 7, 3, 1, 3, { seed: 5, rag: 0 }); lab('VINES (on a ledge)', 15.5, 3.6, -6, 'vines:s1'); }
  ckoCable([[X - 16, 0, Z + 1], [X - 11, 0, Z + 2.2], [X - 6, 0, Z + .8], [X - 1, 0, Z + 2]], { col: 'pink' }); lab('FLOOR CABLE', -8, .8, 1.5, 'cable');
  ckoRail([X + 2, 0, Z + 1.5], [X + 10, 0, Z + 1.5]); lab('RAILING + HAZARD POSTS', 6, 1.8, 1.5, 'rail');
  P.pos.set(X, .1, Z + 7); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI; P.safe = P.pos.clone(); P.grounded = true; CKO.home = P.pos.clone();
  try { ENEMY.on = false; enemyHide(); } catch (e) {} ckoLook(); ckoUI(); }
function ckoLook() { try { ground.visible = false; } catch (e) {} try { TBD.g.visible = false; } catch (e) {} try { for (const S of WSH.list) S.group.visible = false; } catch (e) {} try { for (const g of mtnL) g.visible = false; } catch (e) {} try { for (const id in HZN.g) HZN.g[id].visible = false; } catch (e) {}
  if (!CKO.bg) CKO.bg = new THREE.Color(0x0c0818); scene.background = CKO.bg; if (scene.fog) { scene.fog.color.setHex(0x120c22); scene.fog.near = 60; scene.fog.far = 260; } }
function ckoUI() { if (CKO.ui) return; const bar = document.createElement('div'); bar.id = 'ckoui'; bar.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 74px);transform:translateX(-50%);z-index:42;display:flex;gap:5px;font:800 10px system-ui,sans-serif';
  for (const [l, f] of [['DAY', () => setTime('DAY')], ['NIGHT', () => setTime('NIGHT')], ['BLAST', () => explode(new THREE.Vector3(CKO.site[0] - 6, .6, CKO.site[1] - 3), 2.3, 1)]]) { const b = document.createElement('button'); b.textContent = l;
    b.style.cssText = 'padding:6px 8px;border-radius:9px;border:1px solid rgba(255,90,210,.55);background:rgba(18,8,18,.8);color:#ffd0f0'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); }); bar.appendChild(b); }
  document.body.appendChild(bar); CKO.ui = bar; const el = document.createElement('div'); el.id = 'ckolbl'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:41;font:800 9px system-ui,sans-serif;color:#ffe0f4;text-shadow:0 1px 2px #000,0 0 6px #000'; document.body.appendChild(el); CKO.labEl = el;
  const prev = scene.onBeforeRender; scene.onBeforeRender = function (r, sc, cam) { const o = prev ? prev.apply(this, arguments) : undefined; try { if (cam === camera && !selecting) ckoLabels(cam); } catch (e) {} return o; }; }
function ckoLabels(cam) { const el = CKO.labEl; if (el.children.length !== CKO.lbl.length) { el.innerHTML = ''; for (const L of CKO.lbl) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;transform:translate(-50%,-100%);text-align:center;white-space:pre'; el.appendChild(d); L.el = d; } }
  const C = ckoCost(), W = innerWidth, H = innerHeight; for (const L of CKO.lbl) { _ckoV.copy(L.p).project(cam); const on = _ckoV.z < 1 && Math.abs(_ckoV.x) < 1.1 && Math.abs(_ckoV.y) < 1.1 && cam.position.distanceTo(L.p) < 22; L.el.style.display = on ? '' : 'none'; if (!on) continue;
    L.el.style.left = ((_ckoV.x + 1) / 2 * W | 0) + 'px'; L.el.style.top = ((1 - _ckoV.y) / 2 * H | 0) + 'px'; const c = L.k && C[L.k], t = L.s + (c ? '\n' + c.draws + ' draw' + (c.draws > 1 ? 's' : '') + ' all · ' + (c.tris / 1000).toFixed(1) + 'k tris' : ''); if (L.el.textContent !== t) L.el.textContent = t; } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (CKO.on && !CKO.built && model && !selecting) ckoSandbox(); if (CKO.recs.length && !selecting) ckoTick(dt);
    if (CKO.on && CKO.built && !selecting) { ckoLook(); if (player.pos.y < -20 || player.pos.distanceTo(CKO.home) > 200) { player.pos.copy(CKO.home); player.vel.set(0, 0, 0); } }
    if (CKO.ui) { CKO.ui.style.display = selecting ? 'none' : 'flex'; CKO.labEl.style.display = selecting ? 'none' : ''; } } catch (e) { if (!CKO.err) { CKO.err = String(e && e.stack || e).slice(0, 300); console.warn('cko', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.cko = { CKO, kinds: Object.keys(CKOK), place: ckoPlace, build: ckoBuild, cable: ckoCable, rail: ckoRail, blocks: ckoBlocks, cost: ckoCost, err: () => CKO.err, time: m => { try { setTime(m); } catch (e) {} return TIME.mode; } };
  if (typeof perfRow !== 'function') return; const row = (label, k, key, on, off) => { const b = document.createElement('button'), l = () => b.textContent = label + ': ' + (CKO[k] ? on : off); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CKO[k] = !CKO[k]; try { localStorage.setItem(key, CKO[k] ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('MISC', b); };
  row('CITY KIT HIT REACTIONS', 'react', 'jax.ckoReact', 'ON (shots / melee / blasts: sparks + a jolt)', 'OFF'); row('CITY KIT LAMP FLICKER', 'flick', 'jax.ckoFlick', 'ON (cube lamps stutter now and then)', 'OFF'); }, 0);
