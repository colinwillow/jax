// ---------------------------------------------------------------- THE BUILDER ROBOT (his, Dec 17: "better than StarCraft / Warcraft's peon swinging an axe until the building pops
// in -- the robot ZIPS around the build site at an unrealistic, fun speed, using its two arms to grab and DROP real blocks into place; they snap and lock together, and once the
// frame is together it SOLIDIFIES"). ONE shared routine any blocky structure calls: bldJob({ pieces: [{ p, q, s }] (final world centre / turn / size), up, site, side, robot,
// draw, onLock(i), onDone() }). The KIT lands first (the pieces flicker in at their REAL size in a neat pile beside the site -- nothing ever scales, docs/DEPLOY_MOTION.md),
// then the HELPER ROBOT (05w HB, driven through HB.ext; summoned from her hand first if he is put away) runs trips: a dart to the pile, GRAB two pieces (one per claw; a big
// one with both hands), an ARC to the first piece's spot, a hover-and-PLACE beat (the claw opens, the piece SNAPS home with an overshoot + settle, a spark + clank), a hop
// to the second spot, place, a dart back. The last piece in, a SEAM-LIGHT SWEEP runs up the structure (job.sweep 0..1) and it is DONE. No robot (the AI's builds, or he
// is busy) = the pieces arc in from the pile on their own, one after another, the same snap-locks. draw: false = the caller draws the pieces (it reads job.pieces[i].cur
// p / q + .vis, job.sweep); otherwise the builder makes bevelled boxes (05zk dpBox) itself. Positions are WORLD; the robot lives in her gravity frame (gfL on the way in).
// Perf (DEBUG): BUILDER SPEED. Debug: JAX.bld.
const BLD = { small: .55, jobs: [], speed: (() => { try { return +localStorage.getItem('jax.bldspd') || 1; } catch (e) { return 1; } })(), slow: 1, err: 0, ext: null, owner: null,
  T: { dart: .2, grab: .1, place: .12, snap: .13, solo: .42, gap: .26, sweep: .6, deliver: .35 } };
const _blA = new THREE.Vector3(), _blB = new THREE.Vector3(), _blC = new THREE.Vector3(), _blD = new THREE.Vector3(), _blQ = new THREE.Quaternion();
function bldJob(o) { const up = o.up ? o.up.clone().normalize() : new THREE.Vector3(0, 1, 0), site = o.site.clone(), side = (o.side ? o.side.clone() : new THREE.Vector3(1, 0, 0)), J = { up, site, o, t: 0, st: 'deliver', sweep: 0, trips: 0, pieces: [], robot: !!o.robot, rs: null, done: false, meshes: null };
  side.addScaledVector(up, -side.dot(up)).normalize(); const t2 = new THREE.Vector3().crossVectors(up, side).normalize(); let R = 0; for (const P of o.pieces) R = Math.max(R, Math.abs(_blA.copy(P.p).sub(site).dot(side)) + P.s.x * .5);
  /* the PILE: rows along t2, stepping out along `side`, beside the site; each piece at its own height on the ground */
  const base = site.clone().addScaledVector(side, R + 1.2); let x = 0, z = 0, row = 0, rowW = 3.6, slots = [];
  const order = o.pieces.map((P, i) => i).sort((a, b) => o.pieces[a].p.clone().sub(site).dot(up) - o.pieces[b].p.clone().sub(site).dot(up));   /* bottom up */
  for (const i of order) { const P = o.pieces[i], w = Math.max(P.s.x, P.s.z), d = Math.min(P.s.x, P.s.z); if (x + w > rowW && x > 0) { x = 0; z += row + .25; row = 0; }
    const g = base.clone().addScaledVector(t2, x + w / 2 - rowW / 2).addScaledVector(side, z + d / 2); slots[i] = g.addScaledVector(up, P.s.y / 2 - Math.max(0, P.p.clone().sub(site).dot(up) - P.s.y / 2) * 0); x += w + .2; row = Math.max(row, d); }
  o.pieces.forEach((P, i) => { const pl = slots[i].clone(), gy = site.clone().sub(pl).dot(up); pl.addScaledVector(up, gy + P.s.y / 2 - (P.groundOff || 0)); J.pieces.push({ i, P, st: 'wait', vis: false, slot: pl, q0: P.q.clone(), cur: { p: pl.clone(), q: P.q.clone() }, big: Math.max(P.s.x, P.s.z) > 1.25, t: 0 }); });
  J.order = order; J.next = 0;
  /* (Dec 18) a big kit: the robot hand-carries the STRUCTURE; the small DETAIL pieces (vents, neon strips, fins, beacons: under BLD.small m) snap in on their own alongside him,
     each once every robot piece under it is set -- busy, layered, quick */
  if (o.robot) { J.det = order.filter(i => Math.max(o.pieces[i].s.x, o.pieces[i].s.y, o.pieces[i].s.z) < BLD.small); if (J.det.length && J.det.length < order.length) J.order = order.filter(i => !J.det.includes(i)); else J.det = []; J.dnext = 0; } if (o.draw !== false) bldMeshes(J); BLD.jobs.push(J); try { sfxSet('whoosh', .3, .8, .9); } catch (e) {} return J; }
function bldMeshes(J) { J.meshes = J.pieces.map(k => { const m = new THREE.Mesh(typeof dpBox === 'function' ? dpBox(k.P.s.x, k.P.s.y, k.P.s.z) : new THREE.BoxGeometry(k.P.s.x, k.P.s.y, k.P.s.z), (typeof DPM !== 'undefined' ? dpKeep(DPM.shell.clone(), DPM.shell) : new THREE.MeshStandardMaterial()));   /* (dpKeep: the clone keeps the plating + self-light) */
  m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); if (typeof dpPrep === 'function') dpPrep(m); return m; }); }
function bldCancel(J) { if (!J) return; J.done = true; if (BLD.owner === J) bldRelease(); if (J.meshes) for (const m of J.meshes) scene.remove(m); const i = BLD.jobs.indexOf(J); if (i >= 0) BLD.jobs.splice(i, 1); }
/* the robot: free = out (or sitting), not on another job, not mid-sequence */
function bldRobotFree() { return typeof HB !== 'undefined' && HB.ready && HB.g && !HB.on && typeof HBS !== 'undefined' && (HBS.st === 'out' || HBS.st === 'sit') && !HB.ext && !BLD.owner; }
function bldGrab(J) { BLD.owner = J; BLD.ext = { home: new THREE.Vector3(), dy: 0, vis: true, yaw: HB.yaw }; HB.ext = BLD.ext; HB.bldPose = { L: 0, R: 0, open: 1 }; J.rs = { st: 'dart', t: 0, a: HB.g.getWorldPosition(new THREE.Vector3()), b: new THREE.Vector3(), hold: [], d: .2 };
  HBM.insp = null; try { hbSfx('whirr', .3, 1.2, 1.35); } catch (e) {} }
function bldRelease() { if (HB.ext === BLD.ext) HB.ext = null; BLD.ext = null; BLD.owner = null; HB.bldPose = null; if (HB.home && HB.g) { HB.vel = new THREE.Vector3(); } }
/* where the robot's origin must be for one claw (s: 'L' / 'R' / 'B' both) to be at world point w: his claws' offsets read live off his bones */
function bldHandOff(s, out) { const g = HB.g.getWorldPosition(_blC); if (s === 'B') { HB.bones.hand_L.getWorldPosition(_blA); HB.bones.hand_R.getWorldPosition(_blB); out.addVectors(_blA, _blB).multiplyScalar(.5).sub(g); } else HB.bones['hand_' + s].getWorldPosition(out).sub(g); return out; }
function bldToLocal(w, out) { return typeof GF !== 'undefined' && GF.kind !== 'flat' ? gfL(w, out) : out.copy(w); }
function bldSnap(J, k) { k.st = 'snap'; k.t = 0; k.from = k.cur.p.clone(); k.fromQ = k.cur.q.clone(); }
function bldLockFx(J, k) { const p = k.P.p, c = J.o.col || [2.2, 1.6, .7]; for (let q = 0; q < 6; q++) { try { spark(p.clone().addScaledVector(J.up, -k.P.s.y * .45), _blD.set(rand(-2, 2), rand(-2, 2), rand(-2, 2)).addScaledVector(J.up, 2.5), rand(.12, .25), rand(.05, .1), q, c, { drag: 4 }); } catch (e) {} }
  try { if (p.distanceTo(player.pos) < 40) { sfxSet('clang', .26, .95 + J.next * .03, 1.1 + J.next * .03); sfxSet('ui', .14, 1.8, 2); } } catch (e) {} try { if (J.o.onLock) J.o.onLock(k.i); } catch (e) {} }
function bldTick(J, dt) { const T = BLD.T, sp = BLD.speed * BLD.slow; dt *= sp; J.t += dt;
  /* the KIT lands: the pieces flicker in at their real size in the pile */
  if (J.st === 'deliver') { const u = J.t / T.deliver; for (const k of J.pieces) k.vis = u > .15 && (u > .9 || Math.sin(J.t * 70 + k.i) > -.3); if (u >= 1) { J.st = 'build'; J.t = 0; for (const k of J.pieces) k.vis = true; } bldDraw(J); return; }
  for (const k of J.pieces) if (k.st === 'snap') { k.t += dt; const u = Math.min(1, k.t / T.snap), c1 = 2.2, e = 1 + (c1 + 1) * (u - 1) ** 3 + c1 * (u - 1) ** 2; k.cur.p.lerpVectors(k.from, k.P.p, e); k.cur.q.slerpQuaternions(k.fromQ, k.P.q, Math.min(1, u * 1.4)); if (u >= 1) { k.st = 'set'; k.cur.p.copy(k.P.p); k.cur.q.copy(k.P.q); bldLockFx(J, k); } }
  if (J.st === 'build') { const left = J.pieces.filter(k => k.st !== 'set' && k.st !== 'snap').length;
    if (!left && !J.pieces.some(k => k.st === 'snap')) { J.st = 'sweep'; J.t = 0; if (BLD.owner === J) bldRelease(); try { sfxSet('powerup', .3, 1.4, 1.5); } catch (e) {} }
    else if (J.robot) { bldRobot(J, dt); bldDetail(J, dt); } else bldSolo(J, dt); }
  if (J.st === 'sweep') { J.sweep = Math.min(1, J.t / T.sweep); if (J.sweep >= 1) { J.st = 'done'; J.done = true; try { if (J.o.onDone) J.o.onDone(J); } catch (e) {} } }
  bldDraw(J); }
/* NO ROBOT: each piece arcs in from the pile on its own, one after another */
function bldDetail(J, dt) { if (!J.det || !J.det.length) return; const T = BLD.T, up = J.up, h = k => k.P.p.clone().sub(J.site).dot(up) - k.P.s.y / 2;
  J.dgap = (J.dgap || 0) - dt; while (J.dnext < J.det.length && J.dgap <= 0) { const k = J.pieces[J.det[J.dnext]], hk = h(k);
    if (J.order.some(i => { const q = J.pieces[i]; return q.st !== 'set' && h(q) < hk - .05; })) break;   /* (waits for the structure under it) */
    k.st = 'fly'; k.t = 0; k.from = k.cur.p.clone(); J.dnext++; J.dgap = T.gap * .45; }
  for (const k of J.pieces) if (k.st === 'fly') { k.t += dt; const u = Math.min(1, k.t / T.solo), e = u * u * (3 - 2 * u), hh = Math.min(2.2, .8 + k.from.distanceTo(k.P.p) * .3); k.cur.p.lerpVectors(k.from, k.P.p, e).addScaledVector(up, Math.sin(u * Math.PI) * hh); k.cur.q.slerpQuaternions(k.q0, k.P.q, e); if (u >= 1) { k.cur.p.copy(k.P.p); k.st = 'snap'; k.t = T.snap * .5; k.from = k.P.p.clone().addScaledVector(up, .12); k.fromQ = k.P.q.clone(); } } }
function bldSolo(J, dt) { const T = BLD.T; J.st2 = (J.st2 || 0) + dt; while (J.next < J.order.length && J.st2 >= J.next * T.gap) { const k = J.pieces[J.order[J.next++]]; k.st = 'fly'; k.t = 0; k.from = k.cur.p.clone(); }
  for (const k of J.pieces) if (k.st === 'fly') { k.t += dt; const u = Math.min(1, k.t / T.solo), e = u * u * (3 - 2 * u), h = Math.min(2.2, .8 + k.from.distanceTo(k.P.p) * .3); k.cur.p.lerpVectors(k.from, k.P.p, e).addScaledVector(J.up, Math.sin(u * Math.PI) * h + (1 - u) * 0); k.cur.q.slerpQuaternions(k.q0, k.P.q, e); if (u >= 1) { k.cur.p.copy(k.P.p); k.st = 'snap'; k.t = T.snap * .5; k.from = k.P.p.clone().addScaledVector(J.up, .12); k.fromQ = k.P.q.clone(); } } }
/* THE ROBOT'S TRIPS */
function bldRobot(J, dt) { const T = BLD.T; if (BLD.owner !== J) { if (bldRobotFree()) bldGrab(J); else { if (typeof HBS !== 'undefined' && HBS.st === 'stowed' && !J.called && typeof hbDeploy === 'function') { J.called = 1; try { hbDeploy(false); } catch (e) {} }   /* put away: he comes out of her hand first */
    J.wait = (J.wait || 0) + dt; if (J.wait > 6) { J.robot = false; } return; } }   /* (never stuck: no robot after 6 s = the solo build) */
  const R = J.rs, X = BLD.ext, P = HB.bldPose; R.t += dt; const u = Math.min(1, R.t / R.d), e = u * u * (3 - 2 * u), go = w => { R.a.copy(R.pos || HB.g.getWorldPosition(_blD)); R.b.copy(w); R.t = 0; R.d = Math.max(.14, Math.min(.42, R.a.distanceTo(R.b) / 13)); };
  const hang = (k, s) => { bldHandOff(s, _blA); HB.g.getWorldPosition(_blB).add(_blA); k.cur.p.copy(_blB).addScaledVector(J.up, -(k.P.s.y / 2 + .04)); };   /* a held piece hangs from its claw */
  const spot = (k, s, out) => { bldHandOff(s, _blA); return out.copy(k.P.p).addScaledVector(J.up, k.P.s.y / 2 + .04 + .16).sub(_blA); };   /* the robot origin that puts the claw over the piece's spot (+ a hover gap) */
  if (!R.pos) R.pos = HB.g.getWorldPosition(new THREE.Vector3());
  if (R.st === 'dart') { if (!R.go) { R.go = 1; const nx = J.pieces[J.order[J.next]]; if (!nx) return; const s = nx.big ? 'B' : 'L'; go(spot({ P: { p: nx.slot, s: nx.P.s } }, s, _blC).addScaledVector(J.up, -.16)); R.d = Math.max(R.d, T.dart); }
    R.pos.lerpVectors(R.a, R.b, e).addScaledVector(J.up, Math.sin(u * Math.PI) * Math.min(1, R.a.distanceTo(R.b) * .2)); P.open = 1; P.L = P.R = .35;
    if (u >= 1) { R.st = 'grab'; R.t = 0; R.d = T.grab; R.go = 0; R.hold = []; const a = J.pieces[J.order[J.next]]; if (a) { R.hold.push([a, a.big ? 'B' : 'L']); J.next++; if (!a.big) { const b = J.pieces[J.order[J.next]]; if (b && !b.big) { R.hold.push([b, 'R']); J.next++; } } } for (const [k] of R.hold) k.st = 'held'; try { hbSfx('click', .3, 1.3, 1.4); } catch (er) {} } }
  else if (R.st === 'grab') { P.open = 1 - e; P.L = P.R = .35 + .65 * e; for (const [k, s] of R.hold) { hang(k, s); k.cur.q.slerpQuaternions(k.q0, k.P.q, e * .5); } if (u >= 1) { R.st = 'carry'; R.t = 0; R.go = 0; } }
  else if (R.st === 'carry') { if (!R.go) { R.go = 1; const [k, s] = R.hold[0]; go(spot(k, s, _blC)); } R.pos.lerpVectors(R.a, R.b, e).addScaledVector(J.up, Math.sin(u * Math.PI) * Math.min(1.6, .5 + R.a.distanceTo(R.b) * .25)); P.open = 0;
    for (const [k, s] of R.hold) { hang(k, s); k.cur.q.slerp(k.P.q, Math.min(1, dt * 12)); } if (u >= 1) { R.st = 'place'; R.t = 0; R.d = T.place; } }
  else if (R.st === 'place') { if (!R.cur) R.cur = R.hold[0]; const [k, s] = R.cur; R.pos.copy(R.b).addScaledVector(J.up, -.16 * Math.sin(Math.min(1, u * 1.6) * Math.PI * .5)); for (const [kk, ss] of R.hold) hang(kk, ss);   /* he dips, the claw opens, it snaps home */
    if (u >= .55 && k.st === 'held' && R.hold[0] === R.cur) { if (s === 'L' || s === 'B') P.L = 0; if (s === 'R' || s === 'B') P.R = 0; P.openS = s; bldSnap(J, k); R.hold.shift(); try { hbSfx('click', .32, 1.6, 1.7); } catch (er) {} }
    if (u >= 1) { R.t = 0; R.cur = null; if (R.hold.length) { R.st = 'carry'; R.go = 0; } else { R.st = 'dart'; R.go = 0; J.trips++; if (J.next >= J.order.length) { R.st = 'idle'; } } } }
  else if (R.st === 'idle') { R.pos.lerp(_blC.copy(J.site).addScaledVector(J.up, 2.4), Math.min(1, dt * 6)); P.open = 1; P.L = P.R = 0; }
  /* drive him (in her frame) + face the work */
  bldToLocal(R.pos, X.home); const tgt = R.hold.length ? R.hold[0][0].P.p : J.site; bldToLocal(tgt, _blA); _blA.sub(X.home); if (_blA.x * _blA.x + _blA.z * _blA.z > 1e-4) X.yaw = Math.atan2(_blA.x, _blA.z); }
/* the builder's own meshes (draw !== false): real-size bevelled boxes at their current spots; the sweep brightens a band running up */
function bldDraw(J) { if (!J.meshes) return; J.pieces.forEach((k, i) => { const m = J.meshes[i]; m.visible = k.vis;   /* (the finished structure stays: the caller removes it, bldCancel) */ m.position.copy(k.cur.p); m.quaternion.copy(k.cur.q);
    const h = k.P.p.clone().sub(J.site).dot(J.up), H = J.o.h || 3, band = J.st === 'sweep' ? Math.max(0, 1 - Math.abs(h / H - J.sweep) * 5) : 0; if (m.material.emissive) m.material.emissive.setRGB(.6 * band, 1.6 * band, 2 * band); }); }
/* sweep brightness for a caller that draws its own pieces: 0..1 for a piece at height frac f */
function bldSweepK(J, f) { return J && J.st === 'sweep' ? Math.max(0, 1 - Math.abs(f - J.sweep) * 5) : 0; }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (!selecting && BLD.jobs.length && !BLD.hold) { for (const J of BLD.jobs.slice()) { bldTick(J, dt); if (J.done && !J.meshes) BLD.jobs.splice(BLD.jobs.indexOf(J), 1); } } } catch (e) { if (!BLD.err++) console.warn('builder', e); } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.bld = { BLD, job: o => bldJob(o), cancel: J => bldCancel(J), tick: (J, dt) => { bldTick(J, dt); if (J.done && !J.meshes) BLD.jobs.splice(BLD.jobs.indexOf(J), 1); } };
  if (typeof perfStep === 'function') perfStep('BUILDER SPEED (the robot builder, x)', () => BLD.speed, v => { BLD.speed = +(+v).toFixed(2); try { localStorage.setItem('jax.bldspd', BLD.speed); } catch (e) {} }, .1, .3, 3, v => 'x' + (+v).toFixed(1), 'DEBUG'); }, 0);
