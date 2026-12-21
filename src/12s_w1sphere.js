// ================================================================ WORLD 1, PIECE 3: THE GRAVITY SPHERE + its power node (docs/WORLD1_BEATS.md, PIECE SPECS 3).
// A 40 m ball floating 120 m over the slab with its OWN gravity (a GF.orb body with r = h = 40: a rounded box with no inner box IS a sphere, up = away
// from the centre), dressed as a mini planet (voxel buildings + plants), its POWER NODE half way round from where the cube's pad lands her, a SOCKET for
// piece 4's return launcher (aimed at the tower roof). REUSABLE: w1sBuild(W1S_T, { origin, rotY, sec }) -- everything is relative to the piece's origin
// (= the ball's centre) and rotation; ids are namespaced by the sector instance (sec). Events: secEmit nodeLit { id: 'sphere' } + secBeat 'sphere', once each (if the
// layout's power loop is loaded, else a window CustomEvent); I.spot() / secSpotSet 'sphere' = the node's world point (the HUD's "go here").
// SOLID BUILDINGS ON A BALL: her collision is axis-aligned boxes in HER frame. A building standing on the ball is turned off the world axes, so as a
// world STATIC box it would be inflated; instead each building is an oriented box handed to her in her own frame (GF.lcols, 00b gravOverlaps), and her
// frame's yaw is held to the piece's own tangent rule (w1sYaw: frame +z = the 'north' toward the axis A) so buildings, which use the same rule, stay
// lined up with her and their boxes stay tight. The rule's two poles (+-A) are kept clear of buildings.
// Sandbox: ?sb=w1sphere (DEV PLACES: W1 SPHERE) -- the city below, enemies off, her on the landing spot. perf DEBUG: W1 SPHERE rows. Debug: JAX.w1s.
const W1S = { sb: /[?&]sb=w1sphere\b/.test(location.search), list: [], built: false, err: 0, yawLock: true, cols: true, ui: null, fall: null, fallLog: [], twistN: 0 };
// ---- THE PLACEMENT TABLE (piece frame: origin = the ball's centre, the sector's axes turned by rotY). Directions are unit vectors from the centre.
//   land: where the cube's pad arc lands her (toward the cube, and up); the NODE is the far side (-land, half way round, ~18 s running).
//   tower: toward the tower roof (the return launcher's aim, piece 4). The SOCKET sits at sockAt deg along the route (165: by the node, 10.5 m
//   off, toward the tower; piece 4's planner leaves along the launcher's up, so the tower-facing half is clear -- scanned with lchPlan, flown in ?sb=world1).
//   The ROUTE is the great circle through land, node and tower (all three lie on it); the rule axis A is its pole (+-A: open ground, no buildings).
//   bld rows: [s deg along the route from the landing, t m off it (along A), w, d, h, (w2, d2, h2: a second tier on top, offset ox, oz)]
//   plants: a seeded scatter (data, not hand-placed): n trees + bushes anywhere but the route, the buildings and the clearings.
const W1S_T = { R: 40, land: [-.74, .59, -.31], tower: [-.29, -.71, -.64], aim: [-40, -100, -90], sockAt: 165, sockS: .42, path: 3.5, body: { R: 24, B: 8 },
  bld: [[14, 9, 6, 5, 4], [22, -10, 5, 6, 6, 3, 3, 3], [38, 8, 7, 6, 3], [47, -9, 5, 5, 8, 3, 3, 2, .5, .5], [62, 11, 6, 8, 5, 4, 4, 3], [70, -8, 4, 4, 3],
    [88, 9, 5, 5, 7], [96, -11, 8, 6, 4, 4, 3, 4, -1, 0], [114, 10, 6, 6, 5, 3, 4, 2], [124, -9, 5, 7, 6], [140, 9, 4, 4, 4], [148, -10, 6, 5, 9, 3, 3, 3],
    [164, 11, 5, 5, 5], [168, -10, 5, 6, 4], [192, 10, 6, 5, 6, 3, 3, 2], [196, -11, 5, 5, 3], [212, 9, 7, 6, 4], [222, -9, 5, 5, 7, 3, 3, 2],
    [238, 10, 5, 6, 5], [252, -10, 6, 6, 4, 4, 3, 3], [268, 9, 4, 5, 8], [284, -9, 6, 5, 5], [300, 11, 5, 5, 4, 3, 3, 3], [318, -10, 5, 6, 6], [336, 9, 6, 6, 3], [346, -8, 4, 4, 5]],
  plants: { n: 70, seed: 11, clear: 2.2 }, node: { plaza: 7 }, sock: { r: 2.6 } };
const W1SC = { stone: [.36, .33, .42], stone2: [.30, .27, .36], path: [.24, .22, .29], grass: [.24, .40, .22], grass2: [.30, .47, .24], bld: [.42, .38, .50], bld2: [.34, .31, .42],
  roof: [.52, .40, .30], trunk: [.33, .22, .16], leaf: [.22, .46, .26], leaf2: [.40, .52, .22], bush: [.28, .42, .30], win: [1.0, .55, .85], winC: [.35, 1.6, 2.0],
  seamOff: [.25, 1.5, 1.9], seamOn: [2.4, .55, 1.6], node: [.18, .16, .22], nodeOn: [2.6, .6, 1.8] };
function w1sRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const _w1v = new THREE.Vector3(), _w1v2 = new THREE.Vector3(), _w1v3 = new THREE.Vector3(), _w1q = new THREE.Quaternion(), _w1m = new THREE.Matrix4();
// the tangent rule: at the unit normal n, 'north' = A projected onto the tangent plane; the basis (x, n, north) as a quaternion (local y = up, z = north)
function w1sBasis(A, n, out = new THREE.Quaternion()) { const z = _w1v.copy(A).addScaledVector(n, -A.dot(n)); if (z.lengthSq() < 1e-8) z.set(1, 0, 0).addScaledVector(n, -n.x); z.normalize();
  const x = _w1v2.crossVectors(n, z).normalize(); _w1m.makeBasis(x, n, z); return out.setFromRotationMatrix(_w1m); }
// ---- THE BUILDER: one instance per placement. o.origin = the ball's centre in the world, o.rotY = the sector's turn, o.sec = the sector instance's id.
function w1sBuild(T = W1S_T, o = {}) {
  const I = { T, sec: o.sec || 's01', id: (o.sec || 's01') + ':sphere', c: (o.origin || new THREE.Vector3()).clone(), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.rotY || 0),
    R: typeof W1SV !== 'undefined' && W1SV.look === 'ROUND' && typeof W1SR !== 'undefined' ? W1SR.R : T.R, boxes: [],   /* the ROUND planet is a little one (12 m) */ lit: false, litT: 0, g: new THREE.Group(), stat: { draws: 0, tris: 0 }, colKey: '', colL: [] };
  const W = a => new THREE.Vector3(...a).applyQuaternion(I.q);
  I.land = W(T.land).normalize(); I.tower = W(T.tower).normalize(); I.A = new THREE.Vector3().crossVectors(I.land, I.tower).normalize(); I.B = new THREE.Vector3().crossVectors(I.A, I.land);
  I.dirAt = (s, t = 0) => { const a = s * Math.PI / 180; return new THREE.Vector3().addScaledVector(I.land, Math.cos(a) * I.R).addScaledVector(I.B, Math.sin(a) * I.R).addScaledVector(I.A, t).normalize(); };
  I.nodeN = I.land.clone().negate(); const sT = Math.atan2(I.tower.dot(I.B), I.tower.dot(I.land)) * 180 / Math.PI, sT2 = sT < 0 ? sT + 360 : sT;
  I.sockS = T.sockAt != null ? T.sockAt : 180 + (sT2 - 180) * T.sockS; I.sockN = I.dirAt(I.sockS);
  I.nodeP = I.c.clone().addScaledVector(I.nodeN, I.R); I.landP = I.c.clone().addScaledVector(I.land, I.R);
  const rnd = typeof W1SV !== 'undefined' && W1SV.look === 'ROUND' && typeof W1SR !== 'undefined';
  I.body = { c: I.c, h: I.R, r: I.R, R: rnd ? W1SR.reach[0] : T.body.R, B: rnd ? W1SR.reach[1] : T.body.B, w1s: I };   /* (the little round planet pulls from 10 m off its skin, full to 6) */   /* the GF.orb body (00b orbW reads its own R / B: the sphere's reach is bigger than the small cubes') */
  // the sockets other pieces use: the RETURN LAUNCHER (piece 4) stands at sockets.ret, its up = the ball's normal there, aimed at the tower roof
  const sockP = I.c.clone().addScaledVector(I.sockN, I.R);
  I.sockets = { ret: { pos: sockP, up: I.sockN.clone(), q: w1sBasis(I.A, I.sockN), aim: I.c.clone().add(W(T.aim)), id: I.id + ':ret' } };
  I.spot = () => I.nodeP.clone();
  if (typeof secSpotSet === 'function') secSpotSet(I.sec, 'sphere', () => I.nodeP.toArray());   /* the node's spot: the exit pad's cable + the HUD's go-here */
  // ---- THE LOOK: the VOXEL ball (12s_w1svox: real breakable blocks, the default) or the BLOCKOUT below (perf W1 SPHERE LOOK, reload)
  if (typeof w1srBuild === 'function' && W1SV.look === 'ROUND') { w1srBuild(I); I.plantN = 0; } else if (typeof w1svBuild === 'function' && W1SV.look === 'VOXEL') { w1svBuild(I); I.plantN = 0; } else {
  // ---- geometry: SOLID (ball, buildings, plants, the node's pedestal, the socket plate: one merged mesh), SELF-LIT (windows), SEAM (the planet's seam ring), NODE (the crystal)
  const solid = [], lit = [], put = (geo, col, m, list = solid) => { geo.applyMatrix4(m); const n = geo.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = col[0]; c[i * 3 + 1] = col[1]; c[i * 3 + 2] = col[2]; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (geo.index) geo = geo.toNonIndexed(); if (geo.attributes.uv) geo.deleteAttribute('uv'); list.push(geo); return geo; };
  const frameAt = (n, lift = 0) => { const q = w1sBasis(I.A, n); return { q, p: I.c.clone().addScaledVector(n, I.R + lift) }; };
  const mat = (F, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(F.p.clone().add(new THREE.Vector3(x, y, z).applyQuaternion(F.q)), F.q, new THREE.Vector3(sx, sy, sz));
  // the BALL: a faceted icosphere, painted per face (stone, a darker paved route, grass patches)
  { const g = new THREE.IcosahedronGeometry(I.R, 11), p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), R = w1sRng(5);
    for (let f = 0; f < n; f += 3) { const cx = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, cy = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, cz = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3;
      const d = _w1v3.set(cx, cy, cz).normalize(), off = Math.abs(d.dot(I.A)) * I.R, k = R(), gr = Math.sin(cx * .21 + cy * .13) * Math.sin(cz * .17 - cx * .09) > .25;
      const col = off < T.path ? W1SC.path : gr ? (k < .5 ? W1SC.grass : W1SC.grass2) : (k < .6 ? W1SC.stone : W1SC.stone2), v = .9 + .2 * R();
      for (let j = 0; j < 3; j++) { c[(f + j) * 3] = col[0] * v; c[(f + j) * 3 + 1] = col[1] * v; c[(f + j) * 3 + 2] = col[2] * v; } }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.translate(I.c.x, I.c.y, I.c.z); solid.push(g); }
  // BUILDINGS: each tier an oriented box (its collider), on the ball's normal at (s, t), sunk 0.9 m so the curving ground never shows under an edge
  const addBox = (F, cx, y0, cz, w, h, d, col, solidBox = true) => { put(new THREE.BoxGeometry(w, h, d), col, mat(F, cx, y0 + h / 2, cz));
    if (solidBox) I.boxes.push({ p: F.p.clone().add(new THREE.Vector3(cx, y0 + h / 2, cz).applyQuaternion(F.q)), q: F.q.clone(), hx: w / 2, hy: h / 2, hz: d / 2 }); };
  const windows = (F, cx, y0, cz, w, h, d) => { for (const [nx, nz, len] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]]) { const nw = Math.max(0, Math.floor((len - 1.2) / 1.6)), rows = Math.max(1, Math.floor((h - .8) / 2.2));
    for (let r = 0; r < rows; r++) for (let i = 0; i < nw; i++) { const u = (i - (nw - 1) / 2) * 1.6, y = y0 + 1.3 + r * 2.2; if (y > y0 + h - .6) continue;
      const px = cx + (nx ? nx * (w / 2 + .03) : u), pz = cz + (nz ? nz * (d / 2 + .03) : u), pl = new THREE.PlaneGeometry(.8, .7); const m = mat(F, px, y, pz).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(nx, nz)));
      put(pl, (i + r) % 3 ? W1SC.win : W1SC.winC, m, lit); } } };
  for (const b of T.bld) { const [s, t, w, d, h, w2, d2, h2, ox = 0, oz = 0] = b, n = I.dirAt(s, t), F = frameAt(n);
    addBox(F, 0, -.9, 0, w, h + 1.25, d, W1SC.bld); /* solid to the roof slab's top (h + .35) */ windows(F, 0, 0, 0, w, h, d); put(new THREE.BoxGeometry(w + .3, .35, d + .3), W1SC.roof, mat(F, 0, h + .17, 0));
    if (w2) { addBox(F, ox, h + .35, oz, w2, h2 + .3, d2, W1SC.bld2); windows(F, ox, h + .35, oz, w2, h2, d2); put(new THREE.BoxGeometry(w2 + .25, .3, d2 + .25), W1SC.roof, mat(F, ox, h + .35 + h2 + .15, oz)); } }
  // THE NODE: a pedestal (solid) + a crystal pillar (its own mesh: dark until lit, then pink) + four cradle posts; a clear plaza round it
  { const F = frameAt(I.nodeN); addBox(F, 0, -.8, 0, 3, 1.4, 3, W1SC.stone2); for (const [x, z] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) addBox(F, x, .6, z, .35, 1.8, .35, W1SC.bld2, false);
    const cg = new THREE.OctahedronGeometry(1, 0); cg.scale(.55, 1.7, .55); const cm = new THREE.MeshStandardMaterial({ color: new THREE.Color(...W1SC.node), roughness: .35, metalness: .3, emissive: new THREE.Color(...W1SC.nodeOn), emissiveIntensity: 0, flatShading: true });
    I.crys = new THREE.Mesh(cg, cm); I.crys.position.copy(F.p).add(new THREE.Vector3(0, 2.5, 0).applyQuaternion(F.q)); I.crys.quaternion.copy(F.q); I.crysQ = F.q.clone(); I.crysP = I.crys.position.clone(); I.g.add(I.crys); I.nodeF = F; }
  // THE SOCKET: a low octagonal plate where piece 4's launcher stands (a blockout marker; the launcher is theirs)
  { const F = frameAt(I.sockN); put(new THREE.CylinderGeometry(T.sock.r, T.sock.r + .3, .5, 8), W1SC.stone2, mat(F, 0, .05, 0)); }
  // PLANTS: voxel trees (trunk + two leaf blocks) and bushes, a seeded scatter off the route, the buildings and the clearings (no colliders: she brushes through)
  { const R = w1sRng(T.plants.seed), clear = [I.land, I.nodeN, I.sockN]; let n = 0, tries = 0;
    while (n < T.plants.n && tries++ < 4000) { const d = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); if (d.lengthSq() > 1 || d.lengthSq() < .01) continue; d.normalize();
      if (Math.abs(d.dot(I.A)) * I.R < T.path + 1.5) continue; if (clear.some(c => c.angleTo(d) * I.R < T.node.plaza)) continue;
      if (I.boxes.some(b => _w1v.copy(b.p).sub(I.c).normalize().angleTo(d) * I.R < Math.max(b.hx, b.hz) + T.plants.clear)) continue;
      const F = frameAt(d, -.2), k = R(), yaw = R() * 6.28, sc = .8 + R() * .6, Y = new THREE.Matrix4().makeRotationY(yaw);
      if (k < .62) { put(new THREE.BoxGeometry(.45, 2.4, .45), W1SC.trunk, mat(F, 0, 1.2 * sc, 0, sc, sc, sc).multiply(Y)); put(new THREE.BoxGeometry(2.2, 1.8, 2.2), R() < .5 ? W1SC.leaf : W1SC.leaf2, mat(F, 0, 2.9 * sc, 0, sc, sc, sc).multiply(Y));
        put(new THREE.BoxGeometry(1.3, 1.1, 1.3), W1SC.leaf2, mat(F, .2, 4.1 * sc, -.1, sc, sc, sc).multiply(Y)); }
      else put(new THREE.BoxGeometry(1.4, .9, 1.2), W1SC.bush, mat(F, 0, .45 * sc, 0, sc, sc, sc).multiply(Y)); n++; } I.plantN = n; }
  // merge: ONE draw each
  const mk = (list, m) => { const g = mergeGeometries(list); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); I.g.add(me); return me; };
  I.solid = mk(solid, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: .04, flatShading: true })); I.solid.castShadow = I.solid.receiveShadow = true;
  I.litM = mk(lit, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  // THE SEAM: a raised ring round the ball, half way between the landing and the node (cyan = the construct's; it turns pink when the node is lit)
  { const g = new THREE.TorusGeometry(I.R + .06, .16, 3, 160); g.lookAt(I.land); g.translate(I.c.x, I.c.y, I.c.z); I.seamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(...W1SC.seamOff), toneMapped: false }); I.seam = new THREE.Mesh(g, I.seamM); I.g.add(I.seam); }
  }   /* (the blockout) */
  scene.add(I.g);
  I.g.traverse(m => { if (m.isMesh) { I.stat.draws++; const gg = m.geometry; I.stat.tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } }); I.stat.tris = Math.round(I.stat.tris);
  W1S.list.push(I); w1sHooks(); return I; }
// ---- THE EVENT (the layout's power loop, 12s_world1: secEmit + secBeat)
function w1sEmit(I, name) { /* the layout's API (12s_world1): BOTH, once each -- sec:nodeLit { id } for the core's beam B, secBeat 'sphere' for the exit pad's segment; without it loaded, the same event by hand */
  if (typeof secEmit === 'function') secEmit(I.sec, name, { id: 'sphere' }); else window.dispatchEvent(new CustomEvent('sec:' + name, { detail: { sec: I.sec, id: 'sphere' } }));
  if (name === 'nodeLit' && typeof secBeat === 'function') secBeat(I.sec, 'sphere'); W1S.log = (W1S.log || []).concat(name + ' ' + I.sec).slice(-6); }
function w1sLight(I) { if (I.lit === true) return; I.lit = true; I.litT = 0; w1sEmit(I, 'nodeLit'); try { sfxSet('chime', .8, 1, 1); } catch (e) {}
  for (let q = 0; q < 26; q++) puff(I.crysP.clone(), new THREE.Vector3(rand(-3, 3), rand(-3, 3), rand(-3, 3)), rand(.3, .6), .12, .03, 0xffd0f0, 0xff3ab0, true, 1, 2); }
function w1sReset(I) { I.lit = false; I.litT = 0; if (I.crys) { I.crys.material.emissiveIntensity = 0; I.seamM.color.setRGB(...W1SC.seamOff); } }
// shots: the node lights; the ball + buildings stop bullets (they are not world STATIC boxes)
function w1sShot(p) { for (const I of W1S.list) { if (p.distanceTo(I.c) > I.R + 16) continue; if (I.round) { const r = w1srShot(p); if (r) return r; continue; }   /* the round planet: its core lights only when BLOWN (w1srCoreHit) */ if (I.vox) { if (!I.lit && p.distanceTo(I.crysP) < 1.4) { w1sLight(I); return 'block_glass'; } continue; }   /* the voxel ball: the game's own voxel carving takes the shot (02b voxShot) */ if (!I.lit && p.distanceTo(I.crysP) < 1.3) { w1sLight(I); return 'block_metal'; }
    if (p.distanceTo(I.c) < I.R) return 'rock'; for (const b of I.boxes) { _w1v.copy(p).sub(b.p).applyQuaternion(_w1q.copy(b.q).invert()); if (Math.abs(_w1v.x) < b.hx && Math.abs(_w1v.y) < b.hy && Math.abs(_w1v.z) < b.hz) return 'rock'; } } return null; }
if (typeof bulletHit === 'function') bulletHit = (f => function (p) { const r = W1S.list.length ? w1sShot(p) : null; return r || f.apply(this, arguments); })(bulletHit);
// ---- HER FRAME ON THE BALL. Which instance owns her (null = none), the yaw rule (a twist she cannot see), her colliders in her frame
function w1sOwner() { const O = GF.orb; if (!O || GF.kind !== 'cube' || O.own === 'world') return null; const B = O.bodies[O.own]; return B && B.w1s || null; }
function w1sYaw(dt, P) { const I = w1sOwner(); if (!I || !W1S.yawLock) return; const u = _w1v3.set(0, 1, 0).applyQuaternion(GF.Qd);
  if (Math.abs(u.dot(I.A)) > .94) return;                                         /* near the rule's poles: leave her frame alone (no buildings there) */
  if (P.wr || P.wrKick || P.wrVault || P.wrLip || P.mantle) return;                 /* never mid wall run / vault / mantle: a frame change ends them */
  const z = _w1v.set(0, 0, 1).applyQuaternion(GF.Qd), want = _w1v2.copy(I.A).addScaledVector(u, -I.A.dot(u)).normalize(), a = z.angleTo(want);
  if (a < (P.grounded ? .035 : .26)) return;                                       /* only when it has drifted (2 deg standing, 15 deg in the air) */
  gravTwist(P, _w1q.setFromUnitVectors(z, want)); W1S.twistN++; }
// her colliders: each building box's 8 corners into her frame (gfL), their AABB -- tight while her frame keeps the rule's yaw. Cached per frame state.
function w1sLocalCols(a, b, c, d, e, f, out) { const I = w1sOwner(); if (!I || !W1S.cols) return; const Q = GF.Qd, key = Q.x + ',' + Q.y + ',' + Q.z + ',' + Q.w + ',' + GF.hs + ',' + GF.cube.c.x;
  if (key !== I.colKey) { I.colKey = key; const L = I.colL; L.length = 0;
    for (const B of I.boxes) { let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < 8; i++) { _w1v.set(i & 1 ? B.hx : -B.hx, i & 2 ? B.hy : -B.hy, i & 4 ? B.hz : -B.hz).applyQuaternion(B.q).add(B.p); gfL(_w1v, _w1v);
        x0 = Math.min(x0, _w1v.x); y0 = Math.min(y0, _w1v.y); z0 = Math.min(z0, _w1v.z); x1 = Math.max(x1, _w1v.x); y1 = Math.max(y1, _w1v.y); z1 = Math.max(z1, _w1v.z); }
      L.push(x0, y0, z0, x1, y1, z1); } }
  const L = I.colL; for (let o = 0; o < L.length; o += 6) if (d > L[o] && a < L[o + 3] && e > L[o + 1] && b < L[o + 4] && f > L[o + 2] && c < L[o + 5]) out.push(L[o], L[o + 1], L[o + 2], L[o + 3], L[o + 4], L[o + 5]); }
// install the two hooks (chained: another piece may add its own)
function w1sHooks() { if (W1S.hooked) return; W1S.hooked = true; GF.pre.push(w1sYaw); GF.lcols.push(w1sLocalCols); } /* (00b gravTick / gravOverlaps), only once a sphere is built */
// ---- per frame: the node (touch), its lit animation, the fall-off log
function w1sTick(dt) { const P = player;
  for (const I of W1S.list) { if (!I.lit && !I.round && P.pos.distanceTo(I.crysP) < 3.6) w1sLight(I); /* she touches it standing at the pedestal (its crystal is 2.5 m up) */
    if (I.round) { w1srTick(dt); w1svTick(dt); w1sRetArm(I); continue; } if (I.vox) { w1svTick(dt); continue; }
    I.crys.quaternion.copy(I.crysQ).multiply(_w1q.setFromAxisAngle(_w1v.set(0, 1, 0), clock * (I.lit ? 1.6 : .3)));
    if (I.lit) { I.litT += dt; const k = Math.min(1, I.litT / 1.2); I.crys.material.emissiveIntensity = k * (1.1 + .25 * Math.sin(clock * 4)); I.seamM.color.setRGB(...W1SC.seamOff.map((v, i) => v + (W1SC.seamOn[i] - v) * k)); } }
  // FALLING OFF: from an ESCAPE (the world owns her again, high up) to her landing -- the drop, the impact speed, any health lost
  const O = GF.orb; if (!O) return; const onW = O.own === 'world';
  if (onW && !P.grounded && !W1S.fall && P.pos.y > 60 && W1S.wasOwned) W1S.fall = { y0: P.pos.y, t: 0, vMin: 0, hp0: P.hp };
  W1S.wasOwned = !onW || (W1S.wasOwned && !P.grounded);
  if (W1S.fall) { const F = W1S.fall; F.t += dt; F.vMin = Math.min(F.vMin, P.vel.y);
    if (P.grounded || !onW) { F.y1 = P.pos.y; F.drop = +(F.y0 - F.y1).toFixed(1); F.hp1 = P.hp; F.land = !onW ? 'recaptured' : 'ground'; F.vImpact = +F.vMin.toFixed(1); F.t = +F.t.toFixed(2);
      W1S.fallLog.push(F); if (W1S.fallLog.length > 6) W1S.fallLog.shift(); W1S.fall = null; } } }
// ---- JOIN THE SHARED GF.orb (the sector's one gravity table): the cube piece's w1OrbAdd (05zo) creates it if nobody has yet (ceil 4000, y0 = the slab top)
//      and pushes the body, so the build order never matters; without that part loaded, the same table by hand. Returns the body's index; I.orbI.
function w1sOrbJoin(I, slabY, home) { if (typeof w1OrbAdd === 'function') return I.orbI = w1OrbAdd(I.body, slabY, home);
  if (!GF.orb) { GF.orb = { bodies: [], ws: [], own: 'world', y0: slabY, ceil: 4000, band: 12, R: 10, B: 5, gC: 2, hyst: 1.25, touch: 1.2, drift: .12, turn: 5, turnAcc: 18, wOwn: 1, ww: 1, wc: 0, log: [], home: home.clone() };
    GF.g = 1; GF.rc.lift = 0; GF.cube.c.copy(I.body.c); GF.cube.h = I.R; GF.cube.r = I.R; GF.hs = I.R; }
  GF.orb.bodies.push(I.body); return I.orbI = GF.orb.bodies.length - 1; }
// THE RETURN LAUNCHER is DEAD (unlit: no glow, no throw) until the core is blown -- then it ARMS (its pad lights) as the way home. (Colin walked onto it by
// accident and was thrown back to the city before he had seen the puzzle.) Whoever made it (the sandbox, the World 1 layout, piece 4), it is the one on the socket.
function w1sRetArm(I) { if (typeof LCH === 'undefined' || !LCH.list || !I.sockets || typeof lchLive !== 'function') return; const want = !!I.lit; if (I.retWant === want && I.retN === LCH.list.length) return;
  I.retWant = want; I.retN = LCH.list.length; for (const L of LCH.list) if (L.p && L.p.distanceTo(I.sockets.ret.pos) < 3) lchLive(L, want); }
// ---- THE SANDBOX: ?sb=w1sphere. The city below, enemies off, the ball 160 m up over her start; she starts on its landing spot.
function w1sSandbox() { W1S.built = true; ENEMY.on = false; try { enemyHide(); } catch (e) {} const P = player;
  const C = new THREE.Vector3(P.pos.x, 160, P.pos.z + 40), I = w1sBuild(W1S_T, { origin: C, rotY: 0, sec: 'sb' }); W1S.sbI = I;
  w1sOrbJoin(I, 0, P.pos);
  // piece 4's LAUNCHER (12s_w1launch), when loaded: a stand-in for the cube's top-face pad where the cube's top is in the sector (centre - (120, 17, 50)),
  // thrown at the landing spot into the sphere's pull, and the RETURN launcher on the socket aimed at the tower roof (sandbox only: in the sector both are piece 4's)
  if (typeof lchMake === 'function') { const at = I.c.clone().add(new THREE.Vector3(-120, -17, -50)); W1S.padAt = at;
    STATIC.push({ min: at.clone().add(new THREE.Vector3(-6, -1, -6)), max: at.clone().add(new THREE.Vector3(6, 0, 6)), m: null });
    const m = new THREE.Mesh(new THREE.BoxGeometry(12, 1, 12), new THREE.MeshStandardMaterial({ color: 0x4a4458, roughness: .9 })); m.position.copy(at).add(new THREE.Vector3(0, -.5, 0)); m.receiveShadow = true; scene.add(m);
    W1S.lchIn = lchMake({ id: 'sb:cubePad', p: at.clone(), up: new THREE.Vector3(0, 1, 0), to: { p: I.landP.clone(), orb: I.orbI }, apex: 12 });
    const R0 = I.sockets.ret; W1S.lchRet = lchMake({ id: 'sb:ret', p: R0.pos.clone(), up: R0.up.clone(), to: { p: R0.aim.clone() }, apex: 16 }); }
  if (/[?&]sheet=2\b/.test(location.search) && typeof w1ssSheet === 'function') { W1S.sheet = w1ssSheet(new THREE.Vector3(P.pos.x + 300, 400, P.pos.z)); P.pos.copy(W1S.sheet.at).add(new THREE.Vector3(0, .2, 0)); P.vel.set(0, 0, 0); w1sUI(); return; }   /* the SUB-ASSEMBLY sheet (12s_w1ssub) */
  if (/[?&]sheet=1\b/.test(location.search) && typeof w1spSheet === 'function') { W1S.sheet = w1spSheet(new THREE.Vector3(P.pos.x + 300, 400, P.pos.z)); P.pos.copy(W1S.sheet.at).add(new THREE.Vector3(0, .1, -(W1SP_SHELF.length * 9) / 2 - 2)); P.vel.set(0, 0, 0); camYaw = P.yaw = 0; w1sUI(); return; }   /* the PARTS SHEET (12s_w1sparts) */
  w1sPut('land'); w1sUI(); try { lootToast('W1 SPHERE', 0x7fe8ff); } catch (e) {} }
// put her on the ball (above a spot, falling onto it: the TOUCH capture takes her) -- 'land', 'node', 'sock', or the ARC: the last 2.4 s of a pad's flight in
function w1sPut(where) { const I = W1S.sbI || W1S.list[0], P = player; if (!I) return; P.vel.set(0, 0, 0);
  if (GF.orb && GF.orb.own !== 'world') { orbTake('world', P); orbFlat(true); }
  if (where === 'pad' && W1S.padAt) { P.pos.copy(W1S.padAt).add(new THREE.Vector3(0, .05, 0)); P.grounded = true; P.air = 0; return; }
  if (where === 'arc') { const T = I.landP.clone().addScaledVector(I.land, 2), h = _w1v.copy(I.land).setY(0).normalize(), S = T.clone().addScaledVector(h, 55).add(new THREE.Vector3(0, -30, 0)), t = 2.4;
    P.pos.copy(S); P.vel.subVectors(T, S).divideScalar(t); P.vel.y += .5 * GRAV * t; P.dlaunch = true; P.dlT = 0; /* a launch flies its own arc (no air drag / air control: 05g DL) */ }
  else { const n = where === 'node' ? I.land.clone().negate().applyAxisAngle(I.A, .12) : where === 'sock' ? I.sockN.clone().applyAxisAngle(I.A, .06) : I.land; P.pos.copy(I.c).addScaledVector(n, I.R + 1.2); }
  P.grounded = false; P.air = .1; P.jumps = 1; JET.fuel = JET.max; if (typeof camLook !== 'undefined') { camLook.copy(P.pos); camPos.copy(P.pos).add(new THREE.Vector3(0, 2, -5)); } }
function w1sUI() { if (W1S.ui || typeof perfRow !== 'function') return; const row = (lbl, fn) => { const b = document.createElement('button'); const l = () => b.textContent = typeof lbl === 'function' ? lbl() : lbl; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('DEBUG', b); return b; };
  row('W1 SPHERE: PUT HER ON THE LANDING SPOT', () => w1sPut('land')); row('W1 SPHERE: PUT HER BY THE NODE', () => w1sPut('node')); row('W1 SPHERE: PUT HER ON THE RETURN SOCKET', () => w1sPut('sock'));
  row('W1 SPHERE: TEST ARC IN (a pad flight into its pull)', () => w1sPut('arc')); if (W1S.padAt) row('W1 SPHERE: PUT HER ON THE CUBE-PAD STAND-IN (the piece 4 launcher fires her at the landing)', () => w1sPut('pad')); row('W1 SPHERE: RESET THE NODE', () => W1S.list.forEach(w1sReset));
  row(() => 'W1 SPHERE: YAW LOCK ' + (W1S.yawLock ? 'ON (her frame keeps the buildings\' yaw)' : 'OFF (plain transport: building boxes inflate)'), () => W1S.yawLock = !W1S.yawLock);
  row(() => 'W1 SPHERE: BUILDINGS ' + (W1S.cols ? 'SOLID' : 'NOT SOLID'), () => W1S.cols = !W1S.cols);
  if (typeof W1SR !== 'undefined') row(() => 'W1 SPHERE PUZZLE: ' + W1SR.puzzle + (W1SR.puzzle === 'COLOUR' ? ' (colour lock: slam every section on the same colour before the time runs out)' : W1SR.puzzle === 'BANDS' ? ' (spinning bands: lock every gap in line -> the shaft to the core)' : ' (none: a plain tunnel)') + ' -- reload', () => { W1SR.puzzle = W1SR.puzzle === 'COLOUR' ? 'BANDS' : W1SR.puzzle === 'BANDS' ? 'NONE' : 'COLOUR'; try { localStorage.setItem('jax.w1spuz2', W1SR.puzzle); } catch (e) {} });
  if (typeof W1SV !== 'undefined') { row(() => 'W1 SPHERE LOOK: ' + W1SV.look + (W1SV.look === 'ROUND' ? ' (the little round block planet)' : W1SV.look === 'VOXEL' ? ' (the 40 m stepped voxel ball)' : ' (the faceted blockout)') + ' -- reload', () => { W1SV.look = W1SV.look === 'ROUND' ? 'VOXEL' : W1SV.look === 'VOXEL' ? 'BLOCKOUT' : 'ROUND'; try { localStorage.setItem('jax.w1slook2', W1SV.look); } catch (e) {} });
    row(() => 'W1 SPHERE REGROW: ' + (W1SV.regrow === 'OFF' ? 'OFF (holes stay)' : 'SLOW (a hole refills after 60 s)'), () => { W1SV.regrow = W1SV.regrow === 'OFF' ? 'SLOW' : 'OFF'; try { localStorage.setItem('jax.w1sregrow', W1SV.regrow); } catch (e) {} });
    row('W1 SPHERE: PUT HER AT THE TUNNEL (drop to the core)', () => w1svPutTunnel(false)); row('W1 SPHERE: PUT HER ON THE CORE', () => w1svPutTunnel(true)); row('W1 SPHERE: BLAST THE SHELL (6 craters)', () => w1svBlast(6)); }
  const info = document.createElement('div'); info.style.cssText = 'font:11px monospace;color:#bfe;white-space:pre-wrap;padding:4px'; perfRow('DEBUG', info); W1S.ui = info;
  setInterval(() => { if (!W1S.ui || !W1S.ui.isConnected) return; const I = W1S.list[0], O = GF.orb, P = player; if (!I || !O) return; const F = W1S.fallLog[W1S.fallLog.length - 1];
    W1S.ui.textContent = `W1 SPHERE ${I.stat.draws} draws ${I.stat.tris} tris · ${I.boxes.length} boxes · ${I.plantN} plants\nowner ${O.own === 'world' ? 'WORLD' : 'SPHERE'} · skin ${(P.pos.distanceTo(I.c) - I.R).toFixed(1)} m · node ${I.lit ? 'LIT' : 'dark'} ${P.pos.distanceTo(I.crysP).toFixed(0)} m · twists ${W1S.twistN}\n${O.log.slice(-2).join('\n')}` + (F ? `\nlast fall: ${F.drop} m, ${F.t} s, impact ${F.vImpact} m/s, hp ${F.hp0} -> ${F.hp1} (${F.land})` : ''); }, 500); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1S.sb && !W1S.built && model && !selecting) w1sSandbox(); if (W1S.list.length && !selecting) w1sTick(dt); if (typeof w1spTick === 'function' && !selecting) w1spTick(dt); /* the seams' pulse + the parts sheet's movers */ } catch (e) { if (!W1S.err++) console.warn('w1sphere', e); } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1s = { W1S, W1S_T, build: (o) => w1sBuild(W1S_T, o), join: w1sOrbJoin, put: w1sPut, light: () => W1S.list.forEach(w1sLight), reset: () => W1S.list.forEach(w1sReset) }; }, 0);
