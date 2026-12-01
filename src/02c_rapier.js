// ---------------------------------------------------------------- RAPIER DEBRIS (build 383, his: "Rapier -- what if we tried it? ... run actual
// rigid-body collisions on things, but they still disappear like they do now, so it's not stacking up too crazy")
// PHYSICS: OWN / RAPIER on the perf panel (default OWN). OWN = 03_fx's own debris (gravity, bounce, the rubble height map). RAPIER lazy-loads
// @dimforge/rapier3d-compat (RPH.url, pinned; the WASM is inlined in the compat build) the first time it is switched on -- nobody pays the
// download otherwise -- inits ONCE and keeps one World.
// WHAT IT SIMULATES: debris only, short-lived. spawnDebris (03_fx) hands every piece >= RPH.min to rphSpawn: a dynamic body with a cuboid
// collider of the piece's size, its launch velocity + spin. debrisBox(min, max, ...) -- THE SHARED CHUNK API -- splits a broken prop / set
// piece's box into cuboid chunks (RAPIER only for now; OWN returns false and the caller keeps its own debris -- the OWN backend is the
// other worker's). The world they hit: a ground slab + FIXED cuboids made on demand from the STATIC boxes and block cells NEAR live debris
// (rphRefresh; dropped again ~1 s after no debris is near), plus each other. A blast (explode) kicks the live bodies near it (rphBlast).
// Each piece lives 4-6 s, sleeps when still, shrinks away in its last .6 s and is removed. Cap RPH.cap bodies (80 on a phone): the oldest is
// HANDED BACK to the OWN debris at its pose (no pop), so is everything when the switch goes back to OWN, a voxel chip (it falls to the cube
// along its own gravity) and anything spawned while her gravity is local. Fixed 1/60 step, at most 2 a frame, nothing when no bodies.
// DRAWN in 03_fx's debris instanced meshes (the flat-colour one + one per block family): zero extra draws, matrices written from the bodies.
// THE NUMBERS on the perf panel while debris is live: bodies / statics / step ms, and the download + init cost.
const RPH = { on: false, want: false, ready: false, loading: false, failed: '', R: null, world: null,
  url: 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.21.0/dist/rapier.mjs',
  cap: (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) ? 80 : 200, min: .15, maxChunks: 10,
  bodies: [], acc: 0, ms: 0, msPeak: 0, steps: 0, loadMs: 0, initMs: 0, kb: 0, statics: new Map(), cellCols: new Map(), dirty: false, refT: 0, btn: null };
function rphLabel() { if (!RPH.btn) return; RPH.btn.textContent = 'PHYSICS: ' + (RPH.loading ? 'RAPIER (loading...)' : RPH.failed ? 'OWN (rapier failed: ' + RPH.failed + ')' : RPH.on ? 'RAPIER' + (RPH.loadMs ? ` (${RPH.kb ? RPH.kb + ' KB, ' : ''}load ${RPH.loadMs} ms, init ${RPH.initMs} ms)` : '') : 'OWN'); }
async function rphLoad() {
  if (RPH.ready || RPH.loading) return; RPH.loading = true; RPH.failed = ''; rphLabel();
  try {
    const t0 = performance.now(); const R = await import(RPH.url); const t1 = performance.now();
    await (R.init || R.default.init)(); const t2 = performance.now();
    RPH.R = R.default && R.default.World ? R.default : R; RPH.loadMs = Math.round(t1 - t0); RPH.initMs = Math.round(t2 - t1);
    try { const e = performance.getEntriesByName(RPH.url)[0]; if (e) RPH.kb = Math.round((e.transferSize || e.encodedBodySize || 0) / 1024); } catch (e) {}
    const W = RPH.world = new RPH.R.World({ x: 0, y: -24, z: 0 }); W.timestep = 1 / 60; /* the game's own gravity (03_fx: 24) */
    W.createCollider(RPH.R.ColliderDesc.cuboid(4000, 1, 4000).setTranslation(0, -1, 0).setFriction(.9)); /* the ground (y = 0) */
    { const b = W.createRigidBody(RPH.R.RigidBodyDesc.dynamic().setTranslation(0, -50, 0)), f = W.createCollider(RPH.R.ColliderDesc.cuboid(.2, .2, .2).setTranslation(0, -50.5, 0)); W.createCollider(RPH.R.ColliderDesc.cuboid(.2, .2, .2), b);
      const tw = performance.now(); for (let i = 0; i < 3; i++) W.step(); RPH.warmMs = Math.round(performance.now() - tw); W.removeRigidBody(b); W.removeCollider(f, false); } /* the first step costs ~70 ms (WASM warm-up): paid here, at the switch, not on the first blast */
    RPH.ready = true; console.log('[rapier]', RPH.R.version ? RPH.R.version() : '', 'load', RPH.loadMs, 'ms init', RPH.initMs, 'ms warm', RPH.warmMs, 'ms', RPH.kb, 'KB');
  } catch (e) { RPH.failed = String(e && e.message || e).slice(0, 40); console.warn('[rapier] load failed', e); RPH.want = false; }
  RPH.loading = false; RPH.on = RPH.want && RPH.ready; rphLabel();
}
function rphSet(on) { RPH.want = on; try { localStorage.setItem('jax.physics', on ? 'rapier' : 'own'); } catch (e) {}
  if (on) { if (RPH.ready) RPH.on = true; else rphLoad(); } else { RPH.on = false; while (RPH.bodies.length) rphHandOff(RPH.bodies[0]); rphClearStatics(); }
  rphLabel(); }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = RPH.btn = document.createElement('button'); row.insertBefore(b, row.firstChild); rphLabel();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!RPH.loading) rphSet(!RPH.want); });
  let s = null; try { s = localStorage.getItem('jax.physics'); } catch (e) {} if (s === 'rapier') setTimeout(() => rphSet(true), 2500); /* remembered: loads after boot */ }, 0);

const _phQ = new THREE.Quaternion(), _phP = new THREE.Vector3(), _phS = new THREE.Vector3(), _phM = new THREE.Matrix4();
// one piece -> one body. sx/sy/sz = full size (a cube when sy / sz are left out). Returns the piece record (03_fx's callers may tag it)
function rphSpawn(x, y, z, vx, vy, vz, color, sx, life, spin = 6, fam = null, sy = sx, sz = sx) {
  if (!RPH.on || !RPH.ready) return null;
  const B = RPH.bodies; if (B.length >= RPH.cap) rphHandOff(B[0]); /* the oldest goes back to the OWN debris at its pose */
  const R = RPH.R, W = RPH.world, sp = Math.min(spin, 9), fast = vx * vx + vy * vy + vz * vz > 144;
  const body = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinvel(vx, vy, vz).setAngvel({ x: rand(-sp, sp), y: rand(-sp, sp), z: rand(-sp, sp) })
    .setLinearDamping(.05).setAngularDamping(.4).setCcdEnabled(fast).setRotation({ x: 0, y: 0, z: 0, w: 1 }));
  W.createCollider(R.ColliderDesc.cuboid(Math.max(.02, sx * .48), Math.max(.02, sy * .48), Math.max(.02, sz * .48)).setDensity(1.2).setFriction(.75).setRestitution(.18), body);
  const d = { body, sx, sy, sz, color, life: clamp(life * 1.3, 4, 6), age: 0, fm: famDeb(fam), fam, rph: true, size: Math.max(sx, sy, sz) };
  B.push(d); RPH.dirty = true; return d;
}
// back to 03_fx's own debris (same pose, velocity, remaining life) and out of the world
function rphHandOff(d) {
  const i = RPH.bodies.indexOf(d); if (i >= 0) RPH.bodies.splice(i, 1); const b = d.body; if (!b) return;
  const t = b.translation(), v = b.linvel(), r = b.rotation(); const was = RPH.on; RPH.on = false;
  const o = spawnDebris(t.x, t.y, t.z, v.x, v.y, v.z, d.color, Math.cbrt(d.sx * d.sy * d.sz), Math.max(.3, d.life - d.age), 4, d.fam); RPH.on = was;
  if (o) { o.q.set(r.x, r.y, r.z, r.w); o.age = d.age; o.life = Math.max(o.age + .3, d.life); if (d.vg) o.vg = 1; }
  RPH.world.removeRigidBody(b); d.body = null;
}
function rphKill(d, i) { RPH.bodies.splice(i, 1); if (d.body) RPH.world.removeRigidBody(d.body); d.body = null; }
// THE SHARED CHUNK API: a broken box (min, max: Vector3) -> cuboid chunks flying with push (+ an outward burst). RAPIER: real bodies.
// OWN: returns false (the caller keeps its own debris -- the own-backend chunker is the other worker's to fill in here).
function debrisBox(min, max, color, push, o = {}) {
  if (GF.local) return false;
  if (!RPH.on || !RPH.ready) { /* (build 386) OWN: the light rigid chunks (09b chunkSpawn) -- a few slabs of the box, 40 live */
    chunkSpawn(min, max, [].concat(color)[0], push ? push.clone().setY(0).normalize() : null, o.n === 1 ? 1 : Math.max(2, Math.min(4, Math.round((o.n || 8) / 4))), o.shrink || .88, !!o.soft); return true; }
  const sx = max.x - min.x, sy = max.y - min.y, sz = max.z - min.z, n = o.n || RPH.maxChunks, vol = sx * sy * sz; if (!(vol > 1e-4)) return false;
  const c = Math.max(.18, Math.cbrt(vol / n)), nx = Math.max(1, Math.min(4, Math.round(sx / c))), ny = Math.max(1, Math.min(4, Math.round(sy / c))), nz = Math.max(1, Math.min(4, Math.round(sz / c)));
  const cx = (min.x + max.x) / 2, cy = (min.y + max.y) / 2, cz = (min.z + max.z) / 2, k = o.burst ?? 3, cols = [].concat(color);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let q = 0; q < nz; q++) {
    const w = sx / nx, h = sy / ny, dd = sz / nz, x = min.x + (i + .5) * w, y = min.y + (j + .5) * h, z = min.z + (q + .5) * dd;
    const ox = x - cx, oy = y - cy, oz = z - cz, L = Math.hypot(ox, oy, oz) || 1;
    rphSpawn(x, y, z, (push ? push.x : 0) * 2.2 + ox / L * k + rand(-1, 1), (push ? push.y : 0) + Math.abs(oy / L) * k + rand(2, 5.5), (push ? push.z : 0) * 2.2 + oz / L * k + rand(-1, 1),
      cols[(i + j + q) % cols.length], w * rand(.82, .94), rand(4, 6), 5, o.fam || null, h * rand(.82, .94), dd * rand(.82, .94));
  }
  return true;
}
// a blast kicks the live bodies near it (radial impulse, falling off to nothing at 2.2 R)
function rphBlast(p, R, power = 1) {
  if (!RPH.on || !RPH.bodies.length) return; const r2 = R * 2.2;
  for (const d of RPH.bodies) { const b = d.body; if (!b) continue; const t = b.translation(), dx = t.x - p.x, dy = t.y - p.y + .4, dz = t.z - p.z, L = Math.hypot(dx, dy, dz);
    if (L > r2) continue; const f = (1 - L / r2) * 9 * power * b.mass() / (L || 1); b.applyImpulse({ x: dx * f, y: Math.abs(dy) * f + 2 * b.mass(), z: dz * f }, true); }
}
// THE NEARBY WORLD: fixed cuboids from STATIC boxes + block cells near live debris, made on demand, dropped ~1 s after nothing is near
function rphClearStatics() { const W = RPH.world; if (!W) return; for (const m of [RPH.statics, RPH.cellCols]) { for (const e of m.values()) W.removeCollider(e.col, false); m.clear(); } }
function rphRefresh(now) {
  const W = RPH.world, R = RPH.R, B = RPH.bodies;
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (const d of B) { if (!d.body || (d.body.isSleeping() && d.age > .5)) continue; const t = d.body.translation(); x0 = Math.min(x0, t.x); y0 = Math.min(y0, t.y); z0 = Math.min(z0, t.z); x1 = Math.max(x1, t.x); y1 = Math.max(y1, t.y); z1 = Math.max(z1, t.z);
    /* block cells within ~1.2 m of each awake piece */
    const i0 = Math.floor((t.x - 1.2) / CELL), i1 = Math.floor((t.x + 1.2) / CELL), j0 = Math.max(0, Math.floor((t.y - 1.2) / CELL)), j1 = Math.floor((t.y + 1.2) / CELL), k0 = Math.floor((t.z - 1.2) / CELL), k1 = Math.floor((t.z + 1.2) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const K = key(i, j, k), c = cells.get(K); if (!c) continue; const e = RPH.cellCols.get(K);
      if (e && e.c === c) { e.t = now; continue; } if (e) W.removeCollider(e.col, true); if (RPH.cellCols.size > 1500) continue;
      RPH.cellCols.set(K, { c, t: now, col: W.createCollider(R.ColliderDesc.cuboid(CELL / 2, CELL / 2, CELL / 2).setTranslation((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL).setFriction(.8)) }); } }
  /* STATIC boxes overlapping the live debris' box (+2.5 m); a box no longer in STATIC (a smashed prop) loses its collider at once */
  const live = new Set(STATIC), m = 2.5;
  for (const [b, e] of RPH.statics) if (!live.has(b) || now - e.t > 1000) { W.removeCollider(e.col, true); RPH.statics.delete(b); }
  for (const [K, e] of RPH.cellCols) if (cells.get(K) !== e.c || now - e.t > 1000) { W.removeCollider(e.col, true); RPH.cellCols.delete(K); }
  if (x0 > x1) return;
  for (const b of STATIC) { if (b.max.x < x0 - m || b.min.x > x1 + m || b.max.y < y0 - m || b.min.y > y1 + m || b.max.z < z0 - m || b.min.z > z1 + m) continue;
    const e = RPH.statics.get(b); if (e) { e.t = now; continue; } const hx = (b.max.x - b.min.x) / 2, hy = (b.max.y - b.min.y) / 2, hz = (b.max.z - b.min.z) / 2; if (!(hx > 0 && hy > 0 && hz > 0)) continue;
    RPH.statics.set(b, { t: now, col: W.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(b.min.x + hx, b.min.y + hy, b.min.z + hz).setFriction(.8)) }); }
}
// the fixed step (03_fx updateDebris calls this first)
function rphStep(dt) {
  if (!RPH.ready) return; const B = RPH.bodies;
  if (!B.length) { RPH.acc = 0; if (RPH.statics.size || RPH.cellCols.size) rphClearStatics(); return; }
  const t0 = performance.now();
  for (let i = B.length - 1; i >= 0; i--) { const d = B[i]; d.age += dt; if (d.vg || GF.local) { rphHandOff(d); continue; } if (d.age > d.life) rphKill(d, i); }
  if (RPH.dirty || t0 - RPH.refT > 150) { rphRefresh(t0); RPH.refT = t0; RPH.dirty = false; }
  RPH.acc += Math.min(dt, .1); RPH.steps = 0;
  while (RPH.acc >= 1 / 60 && RPH.steps < 2) { RPH.world.step(); RPH.acc -= 1 / 60; RPH.steps++; }
  if (RPH.acc >= 1 / 60) RPH.acc = 0; /* a slow frame drops the rest, never a spiral */
  const ms = performance.now() - t0; RPH.ms += (ms - RPH.ms) * .1; RPH.msPeak = Math.max(RPH.msPeak * .995, ms);
}
// write the bodies into 03_fx's debris instanced meshes after the own pieces; returns the flat mesh's new count
function rphDraw(n) {
  for (const d of RPH.bodies) { const b = d.body; if (!b) continue; const t = b.translation(), r = b.rotation(), fade = Math.min(1, (d.life - d.age) / .6);
    _phP.set(t.x, t.y, t.z); _phQ.set(r.x, r.y, r.z, r.w); _phS.set(d.sx * fade, d.sy * fade, d.sz * fade);
    if (d.fm) { const F = d.fm, k = F.userData.n; if (k < 400) { _phS.multiplyScalar(F.userData.k); _phM.compose(_phP, _phQ, _phS); F.setMatrixAt(k, _phM); F.userData.n++; } continue; }
    if (n >= MAXDEB) continue; _phM.compose(_phP, _phQ, _phS); debMesh.setMatrixAt(n, _phM); _c.setHex(d.color); debMesh.setColorAt(n, _c); n++; }
  return n;
}
function rphPerf() { if (!RPH.ready || !RPH.on) return ''; return `<br><b>RAPIER</b> ${RPH.bodies.length}/${RPH.cap} bodies &nbsp; ${RPH.statics.size + RPH.cellCols.size} statics<br>step ${RPH.ms.toFixed(2)} ms (peak ${RPH.msPeak.toFixed(1)}) &nbsp; ${RPH.kb ? RPH.kb + ' KB ' : ''}init ${RPH.initMs} ms`; }
window.RPHDBG = { RPH, set: rphSet, pads: () => SL.pads, box: debrisBox, boom: (x, y, z, R = 2.3, pw = 1) => explode(new THREE.Vector3(x, y, z), R, pw) }; /* (debug) headless: RPHDBG.set(true); VOXDBG.boom(x, y, z) */
