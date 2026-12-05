// ---------------------------------------------------------------- RAIL GRINDING, build-order step 1 (docs/GRINDS.md; build 955). The GRIND SANDBOX: ?sb=grind
// drops her at a little rail yard out past the hub (GRIND.C, the chunks there stay clear: grChunkSkip in 02's genChunk) -- straights, two slopes (one up,
// one down), a half-circle and an S-curve. Rails are TAGGED PIECES: { grind: 1 } (their meshes carry userData.grind = 1), sampled every 25 cm.
// Jet Set Radio rules: no balance, no fail state. In the air, coming down within GRIND.snap m (sideways) of a rail and no more than GRIND.up m above its top =
// LOCKED ON: she is pulled onto it (the offset eases out at GRIND.pull / s), keeps her speed along it (or most of her ground speed: a side-on landing still
// rides) + GRIND.boost, at least GRIND.minV. Riding: speed stays (no friction), the SLOPE adds / takes GRAV x its grade x GRIND.slope. A jump TAP = the game's own
// ground jump (she is "grounded" on the rail): she leaves with her rail speed, and the double jump still works. Off the END = a LAUNCH along the rail's
// direction (+ GRIND.launch m/s up). The same rail can't re-catch her for GRIND.cd s. Every number is a perf switch (PLAYER & MOVES, saved as jax.grind).
// Step 2 (sparks / sound / camera) waits for his feedback.
const GRKEYS = ['snap', 'up', 'boost', 'slope', 'minV', 'maxV', 'launch', 'pull', 'cd'];
const GRIND = { on: /[?&]sb=grind\b/.test(location.search), built: false, rails: [], C: [215, 0], half: 46,
  snap: 1.6, up: .7, boost: 2, slope: 1, minV: 7, maxV: 26, launch: 2.5, pull: 16, cd: .35, rr: .06, cdT: 0, lastR: null };
try { const o = JSON.parse(localStorage.getItem('jax.grind') || 'null'); if (o) for (const k of GRKEYS) if (typeof o[k] === 'number') GRIND[k] = o[k]; } catch (e) {}
function grSave() { const o = {}; for (const k of GRKEYS) o[k] = GRIND[k]; try { localStorage.setItem('jax.grind', JSON.stringify(o)); } catch (e) {} }
/* literals only (no GRIND read): 02's chunks can generate before this part runs */
function grChunkSkip(cx, cz) { if (!/[?&]sb=grind\b/.test(location.search)) return false; const s = 16, h = 46;
  return cx * 32 + s > 215 - h && cx * 32 - s < 215 + h && cz * 32 + s > -h && cz * 32 - s < h; }
const _grA = new THREE.Vector3(), _grB = new THREE.Vector3(), _grT = new THREE.Vector3(), _grBox = new THREE.Box3(), _grN = { s: 0, d: 0, y: 0 };
function grInR(x, z) { const G = GRIND; return Math.abs(x - G.C[0]) < G.half && Math.abs(z - G.C[1]) < G.half; }
function grMine(o) { for (let q = o; q; q = q.parent) { if (q.userData && (q.userData.grind || q.userData.grz)) return true; if (q === root) return true; } return false; }
// the yard stays clear: blocks, STATIC pieces and stray meshes inside it go (05m's bkClear, on this rect); re-swept at 2 s and 6 s for late chunks
function grClear(meshes) { const G = GRIND; let n = 0;
  const rm = []; for (const c of cells.values()) if (grInR((c.i + .5) * CELL, (c.k + .5) * CELL)) rm.push(c); for (const c of rm) removeCell(c); n += rm.length; if (rm.length) cellsDirty();
  for (let i = STATIC.length - 1; i >= 0; i--) { const b = STATIC[i]; if (!grInR((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2)) continue; STATIC.splice(i, 1); if (b.m) b.m.visible = false; n++; }
  if (meshes) { const Gs = new Set(golems.map(g => g.m)), hide = [];
    scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || !o.geometry || o.frustumCulled === false) return; if (grMine(o)) return;
      for (let q = o.parent; q; q = q.parent) if (Gs.has(q)) return;
      const ms = [].concat(o.material); if (ms.some(m => m && m.transparent)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _grBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      const x0 = G.C[0] - G.half, x1 = G.C[0] + G.half, z0 = G.C[1] - G.half, z1 = G.C[1] + G.half;
      if (_grBox.min.x > x0 - 1 && _grBox.max.x < x1 + 1 && _grBox.min.z > z0 - 1 && _grBox.max.z < z1 + 1 && _grBox.max.y < 60 && _grBox.max.y - _grBox.min.y > .3) hide.push(o); });
    for (const o of hide) { o.visible = false; n++; } }
  return n; }
function grFloor() { const G = GRIND, cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#8f93a0'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { const v = 110 + Math.random() * 70 | 0; x.fillStyle = `rgba(${v},${v},${v + 8},.35)`; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
  x.strokeStyle = 'rgba(48,52,70,.7)'; x.lineWidth = 3; x.strokeRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(G.half / 2, G.half / 2); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(G.half * 2, G.half * 2), new THREE.MeshStandardMaterial({ map: t, roughness: .85, metalness: .05, polygonOffset: true, polygonOffsetFactor: -1 }));
  m.rotation.x = -Math.PI / 2; m.position.set(G.C[0], .012, G.C[1]); m.receiveShadow = true; m.userData.grz = 1; return m; }
// the yard (local to GRIND.C; [x, top-of-rail y, z] control points, a centripetal Catmull-Rom through them)
function grLayout() { const arc = [], S = [];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; arc.push([14 + 9 * Math.cos(a), 1.3, 9 * Math.sin(a)]); }   /* a HALF-CIRCLE, 9 m radius, flat at 1.3 m */
  return [
    [[-8, 1, -14], [-8, 1, 14]],                                    /* a long low STRAIGHT */
    [[-2, 1, -14], [-2, 3.6, 14]],                                  /* a SLOPE UP: slows her, then launches off the high end */
    [[4, 4, -14], [4, 1.2, 14]],                                    /* a SLOPE DOWN: speeds her up (double jump onto the top) */
    arc,
    [[-16, 1.2, -16], [-21, 1.5, -8], [-15, 2, 0], [-21, 2.5, 8], [-16, 2.8, 16]],   /* an S-CURVE, climbing gently */
    [[-30, 1.6, -10], [-30, 1.6, 10]]                               /* a lone straight off to the side: launch from the S-curve's end */
  ]; }
function grRail(ctrl, mats) { const G = GRIND, [cx, cz] = G.C, rr = G.rr;
  const curve = new THREE.CatmullRomCurve3(ctrl.map(([x, y, z]) => new THREE.Vector3(cx + x, y, cz + z)), false, 'centripetal');
  const len = curve.getLength(), n = Math.max(2, Math.ceil(len / .25)), pts = curve.getSpacedPoints(n);
  const R = { grind: 1, pts, len, n, seg: len / n };
  const tube = new THREE.TubeGeometry(curve, n, rr, 8, false); tube.translate(0, -rr, 0);   /* the points are the TOP of the rail (her feet) */
  const m = new THREE.Mesh(tube, mats.rail); m.castShadow = true; m.userData.grind = 1; m.userData.rail = R; R.mesh = m;
  const posts = [], np = Math.max(2, Math.round(len / 4.5) + 1);
  for (let i = 0; i < np; i++) { const p = curve.getPointAt(Math.min(.97, Math.max(.03, i / (np - 1)))), h = p.y - 2 * rr; if (h < .1) continue;
    const g = new THREE.CylinderGeometry(.045, .06, h, 6); g.translate(p.x, h / 2, p.z); posts.push(g); }
  if (posts.length) { const pm = new THREE.Mesh(mergeGeometries(posts), mats.post); for (const g of posts) g.dispose(); pm.castShadow = true; pm.userData.grz = 1; R.posts = pm; }
  return R; }
function grBuild() { const G = GRIND; G.built = true; G.builtAt = performance.now(); G.swept = 0;
  grClear(true); scene.add(grFloor());
  const mats = { rail: new THREE.MeshStandardMaterial({ color: 0xd8f4ff, metalness: .8, roughness: .25, emissive: 0x18c8ff, emissiveIntensity: .55 }),
    post: new THREE.MeshStandardMaterial({ color: 0x3a3550, roughness: .7, metalness: .3 }) };
  for (const c of grLayout()) { const R = grRail(c, mats); G.rails.push(R); scene.add(R.mesh); if (R.posts) scene.add(R.posts); }
  const P = player, [cx, cz] = G.C; P.pos.set(cx, 0, cz - 24); P.vel.set(0, 0, 0); P.grind = null; camYaw = P.yaw = 0; }   /* facing +z: the yard ahead */
// the point + unit tangent (toward +s) at arc length s
function grAt(R, s, p, t) { const k = Math.max(0, Math.min(R.n - 1e-6, s / R.seg)), i = Math.floor(k), f = k - i, a = R.pts[i], b = R.pts[i + 1];
  p.lerpVectors(a, b, f); if (t) t.subVectors(b, a).normalize(); return p; }
// nearest point SIDEWAYS (x / z): its arc length, distance and rail-top height
function grNear(R, x, z, o) { let best = 1e9; const P = R.pts;
  for (let i = 0; i < R.n; i++) { const a = P[i], b = P[i + 1], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1e-9;
    const f = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / l2)), px = a.x + ex * f - x, pz = a.z + ez * f - z, d = px * px + pz * pz;
    if (d < best) { best = d; o.s = (i + f) * R.seg; o.y = a.y + (b.y - a.y) * f; } }
  o.d = Math.sqrt(best); return o; }
function grCatch(P, dt) { const G = GRIND; if (P.grounded || P.kd || P.wr || P.slam || P.vel.y > 2) return false;
  const nx = P.pos.x + P.vel.x * dt, nz = P.pos.z + P.vel.z * dt; let pick = null, ps = 0, pd = 1e9;
  for (const R of G.rails) { if (R === G.lastR && G.cdT > 0) continue; grNear(R, nx, nz, _grN); if (_grN.d > G.snap || _grN.d >= pd) continue;
    const dyNow = P.pos.y - _grN.y, dyNext = dyNow + P.vel.y * dt; if (dyNow < -.5 || dyNext > G.up) continue;   /* coming DOWN onto it (or a touch under its top) */
    pick = R; ps = _grN.s; pd = _grN.d; }
  if (!pick) return false;
  grAt(pick, ps, _grA, _grT); const along = P.vel.dot(_grT), hs = Math.hypot(P.vel.x, P.vel.z);
  let dir = along >= 0 ? 1 : -1; if (Math.abs(along) < .5) dir = Math.sin(P.yaw) * _grT.x + Math.cos(P.yaw) * _grT.z >= 0 ? 1 : -1;
  const v = Math.min(G.maxV, Math.max(G.minV, Math.abs(along), .85 * hs) + G.boost);
  P.grind = { R: pick, s: ps, dir, v, ox: P.pos.x - _grA.x, oy: P.pos.y - _grA.y, oz: P.pos.z - _grA.z, vy: 0 };
  P.aflip = null; P.flipT = 9; P.jumpT = 9; P.evadeT = 0; P.lastVy = 0; P.dropPeak = 0;   /* no hard landing / fall roll off the catch */
  return true; }
// (10 update, before her moves) true = she is on a rail this frame: it set her position, velocity, facing; the axis moves are skipped
function grTick(P, dt) { const G = GRIND; if (!G.on || selecting) return false;
  if (!G.built) grBuild();
  if (G.swept === 0 && performance.now() - G.builtAt > 2000) { G.swept = 1; grClear(true); } else if (G.swept === 1 && performance.now() - G.builtAt > 6000) { G.swept = 2; grClear(false); }
  G.cdT = Math.max(0, G.cdT - dt);
  let g = P.grind;
  if (g && (P.kd || P.wr || (typeof BIKE !== 'undefined' && BIKE.ride))) { P.grind = g = null; }
  if (g && P.vel.y > g.vy + 4) {   /* the JUMP TAP (10's ground jump just set her vy): off with the rail's speed */
    const R = g.R; grAt(R, g.s, _grA, _grT); P.vel.x = _grT.x * g.dir * g.v; P.vel.z = _grT.z * g.dir * g.v; P.vel.y += Math.max(0, g.vy);
    P.grind = null; G.lastR = R; G.cdT = G.cd; return false; }
  if (!g) { if (!grCatch(P, dt)) return false; g = P.grind; }
  const R = g.R; grAt(R, g.s, _grA, _grT);
  g.v = Math.min(G.maxV, Math.max(G.minV, g.v - GRAV * _grT.y * g.dir * G.slope * dt));   /* the SLOPE: downhill speeds her, uphill slows her (never under minV: no stalls) */
  g.s += g.dir * g.v * dt;
  if (g.s <= 0 || g.s >= R.len) {   /* off the END: a LAUNCH along the rail */
    const s = g.s <= 0 ? 0 : R.len; grAt(R, s, _grA, _grT);
    P.pos.set(_grA.x + g.ox, _grA.y + g.oy, _grA.z + g.oz); P.vel.copy(_grT).multiplyScalar(g.dir * g.v); P.vel.y += G.launch;
    P.grind = null; G.lastR = R; G.cdT = G.cd; P.grounded = false; return false; }
  grAt(R, g.s, _grA, _grT); const e = Math.exp(-G.pull * dt); g.ox *= e; g.oy *= e; g.oz *= e;   /* the lock-on PULL: her offset eases onto the rail */
  P.pos.set(_grA.x + g.ox, _grA.y + g.oy, _grA.z + g.oz);
  P.vel.copy(_grT).multiplyScalar(g.dir * g.v); g.vy = P.vel.y;
  P.yaw = Math.atan2(_grT.x * g.dir, _grT.z * g.dir); P.grounded = true; P.slideT = 0; P.rollT = 0; P.dropPeak = 0;
  return true; }
if (GRIND.on) setTimeout(() => {
  const st = (l, k, step, lo, hi, f) => perfStep(l, () => GRIND[k], x => { GRIND[k] = x; grSave(); }, step, lo, hi, f);
  const ms = x => x.toFixed(1) + ' m/s', m = x => x.toFixed(2) + ' m';
  st('GRIND SNAP RADIUS', 'snap', .1, .3, 4, m); st('GRIND SNAP HEIGHT', 'up', .1, .1, 2.5, m); st('GRIND CATCH BOOST', 'boost', .5, 0, 10, ms);
  st('GRIND SLOPE EFFECT', 'slope', .1, 0, 3, x => 'x' + x.toFixed(1)); st('GRIND MIN SPEED', 'minV', .5, 1, 20, ms); st('GRIND MAX SPEED', 'maxV', 1, 8, 50, ms);
  st('GRIND END LAUNCH UP', 'launch', .5, 0, 12, ms); st('GRIND PULL-IN', 'pull', 1, 2, 60, x => x.toFixed(0) + '/s'); st('GRIND RE-CATCH DELAY', 'cd', .05, 0, 1.5, x => x.toFixed(2) + ' s'); }, 0);
