// ---------------------------------------------------------------- WORLD 1, PIECE 1: THE PUZZLE CORE tower + its beams (docs/WORLD1_BEATS.md, PIECE SPECS 1).
// The sector's centrepiece and landmark: a 60 m stepped tower (30 x 30 m base -> 14 x 14 m top), a LEDGE every 10 m that she reaches with one wall run
// from the ledge below (measured headless, build 2280: from a standstill 1 m off a face she still hits it at the run's 6.8 m/s and climbs 9.55 m -- the
// narrow ledges need no run-up), a LAUNCHER SOCKET on the top deck aimed at the gravity cube (the launcher is piece 4's), two BEAMS from the top to the
// cube / sphere nodes (dark cables until each nodeLit, then a pink-white beam charging in from the node), a third BEAM from the base arcing over the
// roofs to the exit pad's 'core' segment, and a HOLLOW BASE (the hive yard) whose doors open on coreOpen (2 of 2).
// THE LOOK (build 2326+): built from the kit (12s_w1kparts: parts -> sub-assemblies -> w1kTower) on the same tiers + colliders: corner buttresses, face bays
// (stone panels, pink bands, glyph screens behind armour shutters), ledge edges with guard rails at the corners, the door set, the crown (pylons, the two
// beam emitters aimed at their nodes, the spire, the socket) and the finished hive room; a far LOD (THREE.LOD at W1K.lodD m).
// STATES: DEAD (cyan trim breathing, bands + screens sputtering dim), HALF (the cube side: its beam charges in, then its bands light top-down, its shutters
// part, its emitter's prongs open), FULL (both), OPEN (the bolts retract, the leaves part, the seams sweep pink, beam C on).
// REUSABLE: w1kBuild(sec, { origin, rot | rotY, nodes: { cube, sphere }, exitSeg, beamC }) builds one instance from the placement table W1KT (its own frame:
// base centre at 0, +Y up, the door on -Z), dropped at origin (world) turned by rot / rotY (multiples of 90 deg: the colliders are axis-aligned STATIC boxes).
// nodes / exitSeg are WORLD points (the receiver spot on each sub-world, the pad segment). Every id / event is namespaced by sec.
// EVENTS (the layout's API, 12s_world1): listens secListen(sec, 'nodeLit') (id 'cube' / 'sphere'); at 2 of 2 emits secEmit(sec, 'coreOpen', { id: 'core' }) +
// secBeat(sec, 'core') once; secSpotSet(sec, 'core') = the top deck centre. rot = the layout's quarter turns (or rotY in radians).
// BUDGET (spec): <= 20 draws, <= 40k tris. Drawn: stone 1 + moving stone 1 + glow 1 (near OR far) + beams 3 = 6 draws; tris on W1K.stat(). 0 programs in play.
// SANDBOX ?sb=w1core: one instance on a 140 m deck 200 m up in the sky, mock cube / sphere / exit segment (not part of the piece), two floor plates that
// fire nodeLit cube / sphere as their pieces will. Perf DEBUG: W1 CORE rows. Debug: JAX.w1core.
const W1K = { lodD: 170, sb: /[?&]sb=w1core\b/.test(location.search) && !W1KP.sheet, list: [], built: false, fog: true, padY: 200, err: null };
const W1KT = {   // the PLACEMENT TABLE, the piece's own frame (metres)
  tierH: 10, tiers: [15, 13.4, 11.8, 10.2, 8.6, 7.0],          // half widths: a 1.6 m ledge at every step, 30 m -> 14 m
  wall: 2, roof: 1.5, door: { w: 12, h: 8.5, t: 1 },             // the hollow base (the hive yard): 26 x 26 x 8.5 m inside, the door on -Z
  pylon: { s: 1.2, h: 8 },                                       // the crown: 4 corner pylons above the top deck (the beams' emitters)
  socket: { off: 2.5, s: 4, h: .3 },                             // the launcher socket: 2.5 m toward the cube from the deck centre
  strip: { w: .55, h: 6.2, gap: 4.2 },                           // the glowing panels on each tier face
  beam: { cable: .28, shell: .9, segs: 32, liftC: 45 },          // beam C arcs liftC m above its higher end (over the roofs)
};
// ---- the events: the layout's power loop (12s_world1, loaded before this part): secListen / secEmit for signals, secBeat for the beat, secSpotSet for its go-here
const w1kEmit = (name, sec, id) => secEmit(sec, name, { id });   /* -> window 'sec:' + name, detail { sec, id } */
// ---- the piece's boxes in its own frame: [x0, y0, z0, x1, y1, z1, collider?]. The hollow base, the solid tiers 1-5, the crown pylons, the socket collar
function w1kBoxes(T) { const B = [], H = T.tierH, w0 = T.tiers[0], W = T.wall, dw = T.door.w / 2, dh = T.door.h, inH = H - T.roof;
  B.push([-w0, 0, w0 - W, w0, inH, w0, 1], [-w0, 0, -w0 + W, -w0 + W, inH, w0 - W, 1], [w0 - W, 0, -w0 + W, w0, inH, w0 - W, 1]);       /* N, W, E walls */
  B.push([-w0, 0, -w0, -dw, inH, -w0 + W, 1], [dw, 0, -w0, w0, inH, -w0 + W, 1], [-dw, dh, -w0, dw, inH, -w0 + W, 1]);                     /* S wall: two jambs + the lintel over the door */
  B.push([-w0, inH, -w0, w0, H, w0, 1]);                                                                                                   /* the base roof = the first ledge */
  for (let k = 1; k < T.tiers.length; k++) { const w = T.tiers[k]; B.push([-w, k * H, -w, w, (k + 1) * H, w, 1]); }
  const top = T.tiers.length * H, wt = T.tiers[T.tiers.length - 1], s = T.pylon.s;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.push([sx * wt - (sx > 0 ? s : 0), top, sz * wt - (sz > 0 ? s : 0), sx * wt + (sx < 0 ? s : 0), top + T.pylon.h, sz * wt + (sz < 0 ? s : 0), 1]);
  return B; }
// ---- the BEAM material (the tower's look is the kit's two masters: 12s_w1kparts); one program (key w1kBeam), drawn under the loader (W1KBWARM below)S
function w1kBeamMat(U) { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aPart; varying float vPart; varying vec2 vAl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPart = aPart; vAl = uv;');
    sh.fragmentShader = 'uniform float uOn, uT, uLen; varying float vPart; varying vec2 vAl;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float al = vAl.x, front = smoothstep(0., .04, uOn * 1.08 - (1. - al));                  /* al 0 = the tower end, 1 = the node: the charge comes IN from the node */
        float run = fract(al * uLen / 9. + uT * 1.6), pk = smoothstep(.0, .12, run) * (1. - smoothstep(.12, .5, run));
        if (vPart < .5) { vec3 c = vec3(.07, .06, .1); diffuseColor = vec4(mix(c, vec3(2.4, .6, 1.7), front * (.35 + .65 * pk)), 1.); }   /* the cable */
        else { float rim = pow(1. - abs(vAl.y * 2. - 1.), 1.5); diffuseColor = vec4(mix(vec3(2.4, .5, 1.6), vec3(2.8, 2.3, 2.7), pk), front * (.18 + .5 * pk) * (.4 + .6 * rim)); } }`); };
  m.customProgramCacheKey = () => 'w1kBeam'; m.userData.noAccent = 1; return m; }
// ---- one beam: a cable + a shell along a path (straight, or arced up by lift), as one mesh / one draw. a, b WORLD points; al 0 at a (the tower)
function w1kBeam(a, b, lift, U, T) { const mid = a.clone().lerp(b, .5); mid.y = Math.max(a.y, b.y) + 2 * lift;   /* a quadratic peaks half way to its control point: the arc tops out ~lift m above the higher end */ const path = lift > 0 ? new THREE.QuadraticBezierCurve3(a, mid, b) : new THREE.LineCurve3(a, b);
  const sg = lift > 0 ? T.beam.segs : 4, g1 = new THREE.TubeGeometry(path, sg, T.beam.cable, 6, false), g2 = new THREE.TubeGeometry(path, sg, T.beam.shell, 8, false);   /* a straight beam needs no length segments (its pulses are per pixel) */
  const g = new THREE.BufferGeometry(), cat = (k, f) => { const x = g1.getAttribute(k).array, y = g2.getAttribute(k).array, o = new Float32Array(x.length + y.length); o.set(x); o.set(y, x.length); return new THREE.BufferAttribute(o, f); };
  for (const [k, f] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, cat(k, f)); const nA = g1.getAttribute('position').count, nB = g2.getAttribute('position').count;
  g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(nA + nB).fill(1, nA), 1)); const i1 = g1.index.array, i2 = g2.index.array, ix = new Uint32Array(i1.length + i2.length); ix.set(i1); for (let i = 0; i < i2.length; i++) ix[i1.length + i] = i2[i] + nA; g.setIndex(new THREE.BufferAttribute(ix, 1));
  g.computeBoundingSphere(); g1.dispose(); g2.dispose(); U.uLen.value = path.getLength(); const m = new THREE.Mesh(g, w1kBeamMat(U)); m.frustumCulled = true; m.renderOrder = 3; return m; }
// ---- THE BUILDER
function w1kBuild(sec, o = {}) { const T = W1KT, origin = new THREE.Vector3(...(o.origin || [0, 0, 0])), rotY = o.rot !== undefined ? -(o.rot | 0) * Math.PI / 2 : Math.round((o.rotY || 0) / (Math.PI / 2)) * (Math.PI / 2),   /* rot: the layout's quarter turns (its secTf turns the other way from three's rotation.y) */ H = T.tierH, top = T.tiers.length * H;
  const root = new THREE.Group(); root.name = 'w1core:' + sec; root.position.copy(origin); root.rotation.y = rotY; scene.add(root); root.updateMatrixWorld(true);
  const toW = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(root.matrixWorld), toL = v => root.worldToLocal(v.clone());
  const nodes = o.nodes || {}, nCube = nodes.cube ? new THREE.Vector3(...nodes.cube) : toW(-80, 119, 40), nSph = nodes.sphere ? new THREE.Vector3(...nodes.sphere) : toW(40, 160, 90), exitSeg = o.exitSeg ? new THREE.Vector3(...o.exitSeg) : toW(215, 0, 285);
  const lc = toL(nCube), ls = toL(nSph), le = toL(exitSeg), dC = new THREE.Vector2(lc.x, lc.z).normalize(), dS = new THREE.Vector2(ls.x, ls.z).normalize();
  // the COLLIDERS (the blockout's boxes, unchanged: the climb is measured on them), world AABBs
  const colliders = []; for (const b of w1kBoxes(T)) if (b[6]) { const p = toW(b[0], b[1], b[2]), q = toW(b[3], b[4], b[5]); colliders.push({ min: p.clone().min(q), max: p.clone().max(q), m: null, surf: 'stone', w1core: sec }); }
  const wt = T.tiers[T.tiers.length - 1], sock = new THREE.Vector2(dC.x, dC.y).multiplyScalar(T.socket.off), sockYaw = Math.atan2(lc.x - sock.x, lc.z - sock.y);
  // THE FINISHED TOWER (12s_w1kparts w1kTower): full detail near, the far LOD past W1K.lodD m (a THREE.LOD: one set drawn at a time); one material set per instance
  const mats = w1kMats(); mats.U.uTop.value = top; const tw = { T, dC, dS, lc: new THREE.Vector3(lc.x, lc.y, lc.z), ls: new THREE.Vector3(ls.x, ls.y, ls.z), sock: [sock.x, sock.y], sockYaw };
  let emit = null; const uN = [], uF = [], nearG = w1kBuildMeshes((S, G) => { emit = w1kTower(S, G, Object.assign({}, tw, { lod: 0, units: uN })); }, {}, mats), farG = w1kBuildMeshes((S, G) => w1kTower(S, G, Object.assign({}, tw, { lod: 1, units: uF })), {}, mats);
  const lod = new THREE.LOD(); lod.addLevel(nearG, 0); lod.addLevel(farG, W1K.lodD); root.add(lod); for (const c of colliders) c.m = nearG.children[0];
  // the door's collider while shut (the leaves themselves slide in the shaders: motion channel 3)
  const dw = T.door.w / 2, dz = -T.tiers[0] + T.wall / 2, dp = toW(-dw, 0, dz - T.door.t / 2), dq = toW(dw, T.door.h, dz + T.door.t / 2), doorBox = { min: dp.clone().min(dq), max: dp.clone().max(dq), m: nearG.children[0], surf: 'metal', w1core: sec };
  // the BEAMS: A / B from the emitters' lenses (aimed at their nodes), C from the base face toward the exit pad
  const de = new THREE.Vector2(le.x, le.z), ax = Math.abs(de.x) > Math.abs(de.y), eL = ax ? [Math.sign(de.x) * (T.tiers[0] + .3), H - 1, 0] : [0, H - 1, Math.sign(de.y) * (T.tiers[0] + .3)];
  const mkU = () => ({ uOn: { value: 0 }, uT: { value: 0 }, uLen: { value: 1 } }), UA = mkU(), UB = mkU(), UC = mkU();
  const bA = w1kBeam(toW(emit.A.x, emit.A.y, emit.A.z), nCube, 0, UA, T), bB = w1kBeam(toW(emit.B.x, emit.B.y, emit.B.z), nSph, 0, UB, T), bC = w1kBeam(toW(...eL), exitSeg, T.beam.liftC, UC, T); scene.add(bA, bB, bC); bC.visible = o.beamC !== false;   /* beamC false: the exit pad draws the core's cable itself */
  try { warmObj(root); for (const m of [bA, bB, bC]) warmObj(m); } catch (e) {}
  // the launcher socket (piece 4 mounts its launcher here): +Z aimed (in yaw) at the cube node
  const socket = new THREE.Object3D(); socket.name = 'w1core:' + sec + ':launchSocket'; socket.position.set(sock.x, top + .35, sock.y); socket.rotation.y = sockYaw; root.add(socket); socket.userData.aim = nCube.clone();
  for (const c of colliders) STATIC.push(c); STATIC.push(doorBox);
  // the BREAKABLE UNITS (his rule: the OUTER pieces break -- face-bay panels, corner buttresses, ledge lips; the core, doors, shutters, screens, crown,
  // emitters, spire, socket and the hive room stay solid): drawn by the kit until a shot / blast / melee reaches one, then CELLIFIED (w1kBreakUnit)
  root.updateMatrixWorld(true); const units = uN.map((u, i) => { const b = u.box.clone().applyMatrix4(root.matrixWorld); return { kind: u.kind, n: u, f: uF[i], box: b, broken: false }; });
  const bb = new THREE.Box3(); for (const u of units) bb.union(u.box); bb.expandByScalar(1);
  const I = { sec, root, lod, nearG, farG, mats, D: {}, units, bb, brokenN: 0, beams: [bA, bB, bC], UA, UB, UC, colliders, doorBox, socket, top, nodes: { cube: nCube, sphere: nSph }, exitSeg, lit: { cube: false, sphere: false }, open: false, openT: -1, kA: 0, kB: 0, kO: 0,
    hiveAt: toW(0, 0, 0), topAt: toW(0, top, 0), doorAt: toW(0, 0, -T.tiers[0] - 4) };
  secListen(sec, 'nodeLit', d => { if (!I.gone) w1kNode(I, d.id); }); secSpotSet(sec, 'core', () => I.topAt.toArray());   /* the core beat's spot: the top deck (the layout's call: a cable from 60 m reads over the roofs); the hive spot (the layout's) = hiveAt */
  W1K.list.push(I); return { root, launchSocket: socket, colliders, hiveAt: I.hiveAt, doorAt: I.doorAt, state: () => w1kState(I), light: id => w1kNode(I, id), reset: () => w1kReset(I), dispose: () => w1kDispose(I), I }; }
function w1kState(I) { const n = (I.lit.cube ? 1 : 0) + (I.lit.sphere ? 1 : 0); return I.open ? 'open' : n === 2 ? 'full' : n === 1 ? 'half' : 'dead'; }
function w1kNode(I, id) { if (id !== 'cube' && id !== 'sphere') return; if (I.lit[id]) return; I.lit[id] = true; const at = id === 'cube' ? I.nodes.cube : I.nodes.sphere;
  try { sfxSet('whoosh', .5, .5, .6); sfxSet('clang', .35, .6, .7); } catch (e) {}
  if (I.lit.cube && I.lit.sphere && !I.open) { I.openT = 3.2; } }   /* 2 of 2: the beams finish charging, then the base opens */
function w1kOpenNow(I) { if (I.open) return; I.open = true; const i = STATIC.indexOf(I.doorBox); if (i >= 0) STATIC.splice(i, 1);
  try { sfxSet('stone', .6, .5, .6); sfxSet('clang', .5, .45, .55); if (typeof shk === 'function') shk('misc', .1); } catch (e) {}
  try { for (let q = 0; q < 24; q++) puff(I.doorAt.clone().add(new THREE.Vector3(rand(-6, 6), rand(0, 8), rand(-1, 2))), new THREE.Vector3(rand(-1, 1), rand(.5, 2), rand(-2, 0)), rand(1, 1.8), .25, rand(1, 1.6), 0xe8e0f4, 0x8a80a0, false, .5, 1.8, 1.4); } catch (e) {}
  w1kEmit('coreOpen', I.sec, 'core'); secBeat(I.sec, 'core'); }
function w1kReset(I) { I.lit.cube = I.lit.sphere = false; I.open = false; I.openT = -1; I.kA = I.kB = I.kO = 0; if (!STATIC.includes(I.doorBox)) STATIC.push(I.doorBox); }
function w1kDispose(I) { I.gone = true; for (const c of [...I.colliders, I.doorBox]) { const i = STATIC.indexOf(c); if (i >= 0) STATIC.splice(i, 1); }
  for (const g of [I.nearG, I.farG]) g.children.forEach(m => m.geometry.dispose()); for (const m of I.beams) { m.geometry.dispose(); if (m.parent) m.parent.remove(m); } scene.remove(I.root); const k = W1K.list.indexOf(I); if (k >= 0) W1K.list.splice(k, 1); }
function w1kTick(I, dt) { const e = (k, on, r) => on ? Math.min(1, k + dt / r) : Math.max(0, k - dt / .4);
  I.kA = e(I.kA, I.lit.cube, 1.2); I.kB = e(I.kB, I.lit.sphere, 1.2);   /* each beam charges in from its node (1.2 s), THEN its side of the tower lights top-down, its shutters part, its emitter's prongs open */
  I.UA.uOn.value = I.kA; I.UB.uOn.value = I.kB;
  if (I.openT > 0) { I.openT -= dt; if (I.openT <= 0) w1kOpenNow(I); }
  w1kDrive(I.mats.U, { a: I.kA >= 1, b: I.kB >= 1, open: I.open }, I.D, dt);   /* the bolts retract, then the leaves part (3 s): 12s_w1kparts */
  I.kO = I.mats.U.uO.value; I.UC.uOn.value = I.kO; for (const U of [I.UA, I.UB, I.UC]) U.uT.value = clock; if (I.units) w1kRevertTick(I, dt); }
W1K.stat = () => { let draws = 0, tris = 0, far = 0; for (const I of W1K.list) { for (const m of [...I.nearG.children, ...I.beams]) { draws++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3; } for (const m of I.farG.children) far += m.geometry.index.count / 3; } return { n: W1K.list.length, draws, tris: Math.round(tris), far: Math.round(far), perInstance: W1K.list.length ? { draws: draws / W1K.list.length, tris: Math.round(tris / W1K.list.length) } : null }; };
// ---- BREAKING (the cube piece's pattern, on the game's own block system: 01 addCell / the carve of 03 explode, 09 bulletHit, melSweep). A unit is drawn by the
// tower's merged kit meshes (0 cells) until something reaches it; then its kit vertex ranges (near AND far LOD, stone + glow: whatever sits on it goes with it)
// collapse, and its volume is laid as .5 m cells of the cube's shared purple stone family ('w1cube', 05zo w1cFam: no new program, warmed in World 1's
// sandboxes), ANCHORED (ANCHSID: a blown-out panel never drags the tower down); then the game's own carve takes the hit. The tier colliders stay: what she
// stands on never goes. Nothing rebuilds itself (RESET in the sandbox rebuilds the instance). Switch: perf DEBUG W1 CORE BREAKABLE (jax.w1kbrk).
W1K.brk = (() => { try { return localStorage.getItem('jax.w1kbrk') !== '0'; } catch (e) { return true; } })(); W1K.cellsN = 0; W1K.cellMs = 0;
function w1kBlank(m, a, b, U) { if (!m || b <= a) return; const P = m.geometry.attributes.position, A = P.array; if (U) U.saved.push([m, a, A.slice(a * 3, b * 3)]); const x = A[a * 3], y = A[a * 3 + 1], z = A[a * 3 + 2]; for (let i = a; i < b; i++) { A[i * 3] = x; A[i * 3 + 1] = y; A[i * 3 + 2] = z; } P.needsUpdate = true; }
function w1kBreakUnit(I, U) { if (U.broken || typeof addCell !== 'function') return 0; const t0 = performance.now(); U.broken = true; I.brokenN++;
  U.saved = []; for (const [G, r] of [[I.nearG, U.n], [I.farG, U.f]]) { if (!r) continue; const M = G.userData.meshes; w1kBlank(M.S, r.s0, r.s1, U); w1kBlank(M.G, r.g0, r.g1, U); }
  const fam = typeof w1cFam === 'function' ? (w1cFam(), 'w1cube') : 'base', sid = nextSid++; ANCHSID.add(sid); U.sid = sid; let n = 0; const b = U.box;
  const i0 = Math.round(b.min.x / CELL), i1 = Math.round(b.max.x / CELL), j0 = Math.round(b.min.y / CELL), j1 = Math.round(b.max.y / CELL), k0 = Math.round(b.min.z / CELL), k1 = Math.round(b.max.z / CELL);
  for (let j = j0; j < Math.max(j1, j0 + 1); j++) for (let i = i0; i < Math.max(i1, i0 + 1); i++) for (let k = k0; k < Math.max(k1, k0 + 1); k++) { const K = key(i, j, k); if (!cells.has(K)) { addCell(i, j, k, 0x8a72b8, sid, fam); if (cells.has(K)) n++; } }
  try { cellsDirty(); } catch (e) {} U.cells = n; W1K.cellsN += n; const ms = performance.now() - t0; W1K.cellMs = Math.max(W1K.cellMs, ms); W1K.lastBreak = { kind: U.kind, cells: n, ms: +ms.toFixed(1) }; return n; }
function w1kBreakAt(p, R) { if (!W1K.brk) return 0; let n = 0; for (const I of W1K.list) { if (!I.units || I.bb.distanceToPoint(p) > R) continue; for (const U of I.units) if (!U.broken && U.box.distanceToPoint(p) <= R) n += w1kBreakUnit(I, U); } return n; }
const w1kNearUnit = (p, R) => { for (const I of W1K.list) { if (!I.units || I.bb.distanceToPoint(p) > R) continue; for (const U of I.units) if (U.box.distanceToPoint(p) <= R) return U; } return null; };
/* a round reaching the shell: the unit turns to cells, and the round is carried .5 m on (the panels stand .3 m inside the tier's collider face) so the carve takes it */
bulletHit = (f => function (p, dir) { try { if (W1K.brk && W1K.list.length && p) { w1kBreakAt(p, .6); if (dir && w1kNearUnit(p, .6)) arguments[0] = p.clone().addScaledVector(dir, .5); } } catch (e) {} return f.apply(this, arguments); })(bulletHit);
explode = (f => function (p, R = 2.3) { try { if (W1K.brk && W1K.list.length && p) w1kBreakAt(p, R + .5); } catch (e) {} return f.apply(this, arguments); })(explode);
/* MELEE (the cube's rule, tightened): only what her strike's limb actually sweeps -- each segment of the swing (09 melSweep -> the conMelee hook) breaks the units
   within .35 m of it, once per strike (m.hitT), and reports the hit point so the strike lands */
if (typeof conMelee === 'function') conMelee = (cm => function (a, b, m, push) { let at = null; try { if (W1K.brk && W1K.list.length) { const mid = a.clone().lerp(b, .5);
      for (const I of W1K.list) { if (!I.units || I.bb.distanceToPoint(b) > 3) continue; for (const U of I.units) { if (U.broken || m.hitT.has(U)) continue; const d = Math.min(U.box.distanceToPoint(a), U.box.distanceToPoint(mid), U.box.distanceToPoint(b)); if (d > .35) continue;
          m.hitT.set(U, m.t); if (w1kBreakUnit(I, U)) at = b.clone(); } } } } catch (e) {} const r = cm.apply(this, arguments); return r || at; })(conMelee);
/* THE REVERT (the cube's): a broken unit still UNDAMAGED (every cell it laid still there) goes back to the kit once she is W1K.revR m away -- its kit ranges return
   at once, its cells go in slices (W1K.revN a frame). A carved one stays cells (the crater is real). Cells do not pile up round a fight she has left. */
W1K.revR = 40; W1K.revN = 80;
const w1kUndamaged = U => U.broken && U.sid && !U.rev && (structs.get(U.sid) || { size: -1 }).size === U.cells;
function w1kRevertStart(I, U) { for (const [m, a, arr] of U.saved || []) { const P = m.geometry.attributes.position; P.array.set(arr, a * 3); P.needsUpdate = true; } U.saved = null;
  const sid = U.sid, keys = [...(structs.get(sid) || [])]; U.sid = null; ANCHSID.delete(sid); U.broken = false; I.brokenN--; W1K.cellsN -= U.cells || 0; W1K.reverts = (W1K.reverts || 0) + 1;
  U.rev = (function* () { let n = 0; for (const K of keys) { const c = cells.get(K); if (c) removeCell(c); if (++n % W1K.revN === 0) yield n; } try { cellsDirty(); } catch (e) {} })(); }
function w1kRevertTick(I, dt) { for (const U of I.units) if (U.rev && U.rev.next().done) U.rev = null; if ((I.revT = (I.revT || 0) - dt) > 0 || !I.brokenN) return; I.revT = .5;
  const P = player, w = GF.local ? gfW(P.pos, new THREE.Vector3()) : P.pos; for (const U of I.units) if (w1kUndamaged(U) && U.box.distanceToPoint(w) > W1K.revR) w1kRevertStart(I, U); }
function w1kSbRebuild() { const I = W1K.inst && W1K.inst.I; if (!I) return; for (const U of I.units) { if (U.rev) while (!U.rev.next().done); U.rev = null; if (U.sid) for (const K of [...(structs.get(U.sid) || [])]) { const c = cells.get(K); if (c) removeCell(c); } ANCHSID.delete(U.sid); }
  try { cellsDirty(); } catch (e) {} W1K.cellsN = 0; w1kDispose(I); W1K.inst = w1kBuild('w1sb', W1K.sbArgs); }
// ---------------------------------------------------------------- THE SANDBOX (?sb=w1core): a deck in the sky, one instance, mock neighbours, two node plates
function w1kSbBuild() { W1K.built = true; const P = player, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + W1K.padY, c = new THREE.Vector3(P.pos.x, Y, P.pos.z), S = 140, Th = 2;
  const tex = typeof GTEX !== 'undefined' && GTEX.plate ? GTEX.plate.clone() : null; if (tex) { tex.needsUpdate = true; tex.repeat.set(S / 4, S / 4); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const dm = new THREE.MeshStandardMaterial({ color: 0x8a8098, map: tex, roughness: .75, metalness: .3 }); dm.userData.noAccent = 1; const deck = new THREE.Mesh(new THREE.BoxGeometry(S, Th, S), dm); deck.position.set(c.x, Y - Th / 2, c.z); deck.receiveShadow = true; scene.add(deck);
  STATIC.push({ min: new THREE.Vector3(c.x - S / 2, Y - Th, c.z - S / 2), max: new THREE.Vector3(c.x + S / 2, Y, c.z + S / 2), m: deck, surf: 'metal' });
  const w = (x, y, z) => [c.x + x, Y + y, c.z + z];
  // the mock neighbours (NOT the piece: stand-ins for pieces 2-4 so the beams have ends): the cube (48 m), the sphere (r 40), the exit segment
  const mk = new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: .9, transparent: true, opacity: .55 }), cube = new THREE.Mesh(new THREE.BoxGeometry(48, 48, 48), mk), sph = new THREE.Mesh(new THREE.IcosahedronGeometry(40, 1), mk);
  cube.position.set(...w(-80, 119, 40)); sph.position.set(...w(40, 160, 90)); scene.add(cube, sph);
  const nf = (cc, R, box) => { const v = new THREE.Vector3(c.x, Y + 60, c.z).sub(cc); if (box) { const a = Math.abs(v.x) > Math.abs(v.z) ? new THREE.Vector3(Math.sign(v.x) * R, 0, 0) : new THREE.Vector3(0, 0, Math.sign(v.z) * R); return cc.clone().add(a); } return cc.clone().addScaledVector(v.normalize(), R); };
  const nCube = nf(cube.position, 24, true), nSph = nf(sph.position, 40, false), seg = new THREE.Vector3(...w(48, 0, 64));
  const segM = new THREE.Mesh(new THREE.BoxGeometry(6, 1.2, 3), new THREE.MeshStandardMaterial({ color: 0x4a4258, roughness: .7 })); segM.position.copy(seg).setY(Y + .6); scene.add(segM);
  W1K.sbArgs = { origin: [c.x, Y, c.z], rotY: 0, nodes: { cube: nCube.toArray(), sphere: nSph.toArray() }, exitSeg: seg.clone().setY(Y + 1.2).toArray() }; W1K.inst = w1kBuild('w1sb', W1K.sbArgs);
  // the node plates: step on one = nodeLit as the cube / sphere piece will send it (pink frame, square: no disc)
  W1K.plates = [['cube', -14, -38], ['sphere', 14, -38]].map(([id, x, z]) => { const g = new THREE.Group(); g.position.set(...w(x, 0, z)); scene.add(g);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(3.2, .18, 3.2), new THREE.MeshStandardMaterial({ color: 0x2a2434, roughness: .6 })); fr.position.y = .09; g.add(fr);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(id === 'cube' ? 2.2 : 1.6, .4, id === 'cube' ? 1.4 : 2.2), toneMapped: false })); top.position.y = .19; g.add(top); return { id, g, top }; });
  P.pos.set(...w(0, .2, -52)); P.vel.set(0, 0, 0); P.yaw = camYaw = 0; P.safe = P.pos.clone(); P.grounded = true; W1K.home = { p: P.pos.clone(), Y, hold: 3 }; W1K.deck = { c, Y, S };
  if (typeof sbReveal === 'function') sbReveal(new THREE.Vector3(c.x, Y + 40, c.z)); }
function w1kSbTick(dt) { const P = player, D = W1K.home; if (!D) return; D.hold -= dt;
  if ((D.hold > 0 && P.pos.y < D.Y - 1.5) || P.pos.y < D.Y - 30) { P.pos.copy(D.p); P.vel.set(0, 0, 0); P.yaw = 0; P.safe = D.p.clone(); P.grounded = true; if (typeof GF !== 'undefined') GF.tpTag = 'w1core deck'; }
  if (P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 2.5);
  for (const q of W1K.plates) { const on = Math.abs(P.pos.x - q.g.position.x) < 1.3 && Math.abs(P.pos.z - q.g.position.z) < 1.3 && Math.abs(P.pos.y - q.g.position.y) < .6; if (on && !q.on) w1kEmit('nodeLit', 'w1sb', q.id); q.on = on; q.top.visible = !(W1K.inst && W1K.inst.I.lit[q.id]); } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1K.sb && !W1K.built && model && !selecting) w1kSbBuild();
    if (W1K.sb && W1K.fog && scene.fog && !selecting) { scene.fog.near = Math.max(scene.fog.near, 160); scene.fog.far = Math.max(scene.fog.far, 700); }   /* World 1's space look will push the fog out: the tower has to read from the start */
    if (W1K.home && !selecting) w1kSbTick(dt); for (const I of W1K.list) w1kTick(I, dt); } catch (e) { if (!W1K.err) { W1K.err = String(e && e.message || e); console.warn('w1core', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1core = { W1K, W1KT, build: w1kBuild, list: W1K.list, stat: W1K.stat, light: id => W1K.inst && W1K.inst.light(id), reset: () => W1K.inst && W1K.inst.reset(), state: () => W1K.inst && W1K.inst.state() };
  if (!W1K.sb || typeof perfRow !== 'function') return;
  const btn = (lab, fn) => { const b = document.createElement('button'), l = () => b.textContent = typeof lab === 'function' ? lab() : lab; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('DEBUG', b); return l; };
  btn('W1 CORE: LIGHT THE CUBE NODE', () => w1kEmit('nodeLit', 'w1sb', 'cube')); btn('W1 CORE: LIGHT THE SPHERE NODE', () => w1kEmit('nodeLit', 'w1sb', 'sphere')); btn('W1 CORE: RESET (dead, door shut)', () => W1K.inst && W1K.inst.reset());
  btn(() => 'W1 CORE FOG: ' + (W1K.fog ? 'SPACE (pushed out to 700 m)' : 'GAME (the live fog)'), () => { W1K.fog = !W1K.fog; });
  btn(() => 'W1 CORE BREAKABLE: ' + (W1K.brk ? 'ON (the outer panels, corners, lips break into cells)' : 'OFF (all solid)'), () => { W1K.brk = !W1K.brk; try { localStorage.setItem('jax.w1kbrk', W1K.brk ? '1' : '0'); } catch (e) {} });
  btn('W1 CORE: REBUILD (the broken blocks back)', () => w1kSbRebuild());
  const st = btn(() => { const s = W1K.stat(); return 'W1 CORE: ' + (W1K.inst ? W1K.inst.state().toUpperCase() : '-') + ' · ' + s.draws + ' draws · ' + (s.tris / 1000).toFixed(1) + 'k tris' + (W1K.inst && W1K.inst.I.brokenN ? ' · broken ' + W1K.inst.I.brokenN + ' (' + W1K.cellsN + ' cells, worst ' + W1K.cellMs.toFixed(1) + ' ms)' : '') + (W1K.err ? ' · ERR ' + W1K.err : ''); }, () => {}); setInterval(st, 1000); }, 0);
// ---- the BEAM's warm-up: one tiny beam drawn under the loader (with the kit's warm group, 12s_w1kparts): its program exists before play
const W1KBWARM = { g: null }; if (/[?&]sb=(world1|w1[a-z0-9]*|neon01)\b/.test(location.search)) try {   /* (2445) only where World 1 draws (the budget worker: 2 programs warmed in the story city for nothing) */ const U = { uOn: { value: 0 }, uT: { value: 0 }, uLen: { value: 1 } }, m = w1kBeam(new THREE.Vector3(0, -4100, 0), new THREE.Vector3(0, -4099, 0), 0, U, Object.assign({}, W1KT, { beam: Object.assign({}, W1KT.beam, { segs: 2 }) }));
  m.frustumCulled = false; scene.add(m); W1KBWARM.g = m; setTimeout(function drop() { if (typeof WARMUP !== 'undefined' && (WARMUP.hold || selecting)) { setTimeout(drop, 2000); return; } setTimeout(() => scene.remove(m), 4000); }, 6000); } catch (e) { W1K.err = 'beam warm ' + e.message; }
