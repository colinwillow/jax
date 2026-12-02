// ---------------------------------------------------------------- THE SPIDER WALKER (his models/enemies/walker_raw.glb -> tools/spider ->
// models/enemies/spider_walker.glb: a rigid rig, body + 6 legs of hip (ball) -> knee (hinge) -> claw (hinge) -> tip, all legs on one shared mesh).
// His: "rig the leg... then make some animation, and we have a little walker guy on the ground." It takes over the WALKER BASE's spawns (05d
// walkerOut): the golem AI stays (wander, chase inside GOLEM.see, shove at GOLEM.reach -- updateGolems moves G.pos / G.yaw), and the spider's own
// PROCEDURAL GAIT replaces golemPose:
//  * the FEET plant on the ground (footRay: a ray down the body's up axis -- any surface normal comes back, so walls can come later) and STEP when they
//    stray past a stride radius from their home under the hip, in alternating TRIPODS (6 legs) / DIAGONAL PAIRS (4): one group in the air at a time,
//    an arcing lift, shorter + quicker when it SKITTERS (runs)
//  * 2-BONE IK per leg: the hip yaws the leg's plane toward the foot (the ball), the claw holds its angle to the ground, hip pitch + knee (hinges)
//    put the claw joint where it must be
//  * the BODY hovers + bobs, tilts to the plane of its feet, leans into turns; an idle TWITCH (a leg lifts and taps), a hit FLINCH (the golem's rock +
//    a drop + every foot jolts), DEATH: the legs fly off as debris, the body bursts (spiderDie, from hurtGolem)
//  * perf SPIDER LEGS 6 / 4 (default 6): 4 = legs 0-3 on the 4-leg sockets, 4 + 5 hidden, diagonal pairs
const SPIDER = { file: './models/enemies/spider_walker.glb', glb: null, scale: 1.45, legs: 6, stride: .3, strideRun: .22, stepT: .2, stepTRun: .12, lift: .16, lead: .26,
  bob: .025, hover: 1, tilt: .8, lean: .12, twitch: [2.5, 6], clawAbs: null, skitter: 3.2 };
try { const v = +localStorage.getItem('jax.spiderlegs'); if (v === 4 || v === 6) SPIDER.legs = v; } catch (e) {}
setTimeout(() => gltfLoader.load(SPIDER.file + '?v=' + BUILD, g => { /* (deferred: gltfLoader is a const of 07_player, a later part) */ SPIDER.glb = g.scene; g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.shKeep = 1; if (o.material) hitPatch(o.material); } }); spiderRest(); }));
// the REST, measured once off the file: per leg the link lengths + rest angles in the leg's plane (u = out along the hip's -X, v = up +Y)
function spiderRest() { const R = SPIDER.glb, by = n => R.getObjectByName(n), k = by('leg0_knee'), c = by('leg0_claw'), t = by('leg0_tip');
  const uv = p => [-p.x, p.y]; const [ku, kv] = uv(k.position), [cu, cv] = uv(c.position), [tu, tv] = uv(t.position);
  SPIDER.L = { a: Math.hypot(ku, kv), b: Math.hypot(cu, cv), c: Math.hypot(tu, tv), A1: Math.atan2(kv, ku), A2: Math.atan2(cv, cu), A3: Math.atan2(tv, tu), tz: t.position.z };
  // the rest feet, in body_root's frame (their homes)
  R.updateMatrixWorld(true); const br = by('body_root'), inv = new THREE.Matrix4().copy(br.matrixWorld).invert();
  SPIDER.home = {}; for (const L of [6, 4]) SPIDER.home[L] = [0, 1, 2, 3, 4, 5].slice(0, L).map(i => { const sk = by('socket' + L + '_' + i), hip = by('leg' + i + '_hip');
    const keep = hip.parent; sk.add(hip); R.updateMatrixWorld(true); const p = by('leg' + i + '_tip').getWorldPosition(new THREE.Vector3()).applyMatrix4(inv); keep.add(hip); R.updateMatrixWorld(true); return p; });
  SPIDER.lift0 = br.position.y; }
// the walker base's golem becomes a spider: the golem / mech body goes, a clone of the spider goes on its group
function spiderSkin(G) { if (!SPIDER.glb || !G || G.spider) return false;
  for (const ch of [...G.m.children]) G.m.remove(ch); G.mech = false; G.rig = {};
  const R = SPIDER.glb.clone(true); R.scale.setScalar(SPIDER.scale); G.m.add(R);
  const by = n => R.getObjectByName(n), S = { R, root: by('body_root'), body: by('body'), legs: [], feet: [], t: 0, twT: rand(...SPIDER.twitch), ph: rand(0, 9), lastYaw: G.yaw, lean: 0, n: 0 };
  for (let i = 0; i < 6; i++) S.legs.push({ hip: by('leg' + i + '_hip'), knee: by('leg' + i + '_knee'), claw: by('leg' + i + '_claw'), q0: [by('leg' + i + '_knee').quaternion.clone(), by('leg' + i + '_claw').quaternion.clone()] });
  G.spider = S; G.body = S.body; spiderLayout(G, SPIDER.legs); return true; }
// 6 or 4 legs: the hips on their sockets, the gait groups (6: alternate round the ring = two tripods; 4: the diagonals)
function spiderLayout(G, L) { const S = G.spider, by = n => S.R.getObjectByName(n); S.n = L;
  for (let i = 0; i < 6; i++) { const lg = S.legs[i]; if (i < L) { by('socket' + L + '_' + i).add(lg.hip); lg.hip.visible = true; } else lg.hip.visible = false; }
  const ang = i => { const p = SPIDER.home[L][i]; return Math.atan2(p.x, p.z); }, order = [...Array(L).keys()].sort((a, b) => ang(a) - ang(b));
  S.group = []; order.forEach((li, k) => { S.group[li] = k % 2; });
  S.R.updateMatrixWorld(true); S.feet = []; for (let i = 0; i < L; i++) { const w = spiderHomeWorld(G, i); S.feet.push({ p: w.clone(), from: w.clone(), to: w.clone(), t: 1, n: new THREE.Vector3(0, 1, 0) }); } }
const _spV = new THREE.Vector3(), _spU = new THREE.Vector3(), _spQ = new THREE.Quaternion(), _spQ2 = new THREE.Quaternion(), _spM = new THREE.Matrix4(), _spY = new THREE.Vector3(0, 1, 0), _spZ = new THREE.Vector3(0, 0, 1);
// a leg's home in the world: its rest foot under body_root, carried by the spider's group (position + yaw; not its bob or tilt), dropped to the ground
function spiderHomeWorld(G, i, lead) { const S = G.spider, h = SPIDER.home[S.n][i]; G.m.updateMatrixWorld(true);
  const w = h.clone().setY(0).multiplyScalar(SPIDER.scale).applyAxisAngle(_spY, G.yaw).add(G.pos); if (lead) w.add(lead);
  const r = footRay(w, _spY); return r ? r.p : w; }
// THE FOOT RAY: from above the point down the body's up axis; returns the hit + the surface normal. Today the ground (groundUnder, normal up);
// any other normal can come back here later (his wall-walking) and the planting / IK already work in that frame.
function footRay(p, up) { const y = groundUnder(p.x, p.z, p.y + 1.2); if (!isFinite(y) || y < p.y - 3) return null; return { p: new THREE.Vector3(p.x, y, p.z), n: up.clone() }; }
function spiderTick(G, sp, dt) { const S = G.spider; if (!S) return; S.t += dt; const L = S.n, run = Math.min(1, sp / SPIDER.skitter);
  // ---- the steps: a foot too far from its home steps there (plus a lead along the velocity), its group at a time
  const stride = SPIDER.stride + (SPIDER.strideRun - SPIDER.stride) * run, T = SPIDER.stepT + (SPIDER.stepTRun - SPIDER.stepT) * run;
  const lead = _spU.set(G.vel.x, 0, G.vel.z).multiplyScalar(SPIDER.lead * T * 2.2);
  const airing = [0, 0]; for (let i = 0; i < L; i++) if (S.feet[i].t < 1) airing[S.group[i]]++;
  let worst = -1, wd = 0, sumAway = 0;
  for (let i = 0; i < L; i++) { const F = S.feet[i]; if (F.t < 1) continue; const d = F.p.distanceTo(spiderHomeWorld(G, i)); sumAway += d; if (d > stride * SPIDER.scale && d > wd) { wd = d; worst = i; } }
  if (worst >= 0) { const g = S.group[worst]; if (!airing[1 - g]) for (let i = 0; i < L; i++) if (S.group[i] === g && S.feet[i].t >= 1) { const F = S.feet[i]; F.from.copy(F.p); F.to.copy(spiderHomeWorld(G, i, lead)); F.t = 0; F.T = T * rand(.9, 1.1); } }
  // the idle TWITCH: now and then, standing, one leg lifts and taps
  S.twT -= dt; if (sp < .2 && S.twT <= 0) { S.twT = rand(...SPIDER.twitch); const i = Math.floor(Math.random() * L), F = S.feet[i]; if (F.t >= 1) { F.from.copy(F.p); F.to.copy(spiderHomeWorld(G, i)).add(new THREE.Vector3(rand(-.05, .05), 0, rand(-.05, .05))); F.t = 0; F.T = .32; F.tw = 1; } }
  for (let i = 0; i < L; i++) { const F = S.feet[i]; if (F.t >= 1) continue; F.t = Math.min(1, F.t + dt / F.T); const e = F.t * F.t * (3 - 2 * F.t);
    F.p.lerpVectors(F.from, F.to, e); F.p.y += Math.sin(Math.PI * F.t) * SPIDER.lift * SPIDER.scale * (F.tw ? 1.4 : 1 - .35 * run); if (F.t >= 1) { F.tw = 0; } }
  // ---- the body: hover + bob, tilt to its feet, lean into turns, the flinch drop
  let dyaw = G.yaw - S.lastYaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); S.lastYaw = G.yaw; S.lean = damp(S.lean, -dyaw / Math.max(dt, 1e-3) * SPIDER.lean * (.3 + run), 6, dt);
  let fy = 0, px = 0, pz = 0; const inv = _spM.copy(G.m.matrixWorld).invert();
  for (let i = 0; i < L; i++) { const f = S.feet[i].p.clone().applyMatrix4(inv); fy += f.y; const h = SPIDER.home[L][i]; px += f.y * h.z; pz += f.y * h.x; }
  fy /= L; const fl = G.flinch || 0;
  S.root.position.y = SPIDER.lift0 + fy / SPIDER.scale + Math.sin(S.t * (5 + sp * 3)) * SPIDER.bob * (.4 + run) - fl * .08;
  const pitch = Math.atan(px / L * SPIDER.tilt * 4) , roll = -Math.atan(pz / L * SPIDER.tilt * 4);
  S.root.rotation.set(Math.max(-.5, Math.min(.5, -pitch)) + run * .08, 0, Math.max(-.5, Math.min(.5, roll)) + S.lean);
  // ---- the IK: per leg, the foot into its socket's frame
  S.R.updateMatrixWorld(true);
  for (let i = 0; i < L; i++) { const lg = S.legs[i], sk = lg.hip.parent; _spV.copy(S.feet[i].p); sk.worldToLocal(_spV);
    const yaw = Math.atan2(_spV.z, -_spV.x), u0 = Math.hypot(_spV.x, _spV.z), v0 = _spV.y, K = SPIDER.L;
    // the claw holds its rest angle to the ground (pointing down-out); its joint is then fixed: solve hip + knee to it
    const A3 = K.A3, cu = u0 - K.c * Math.cos(A3), cv = v0 - K.c * Math.sin(A3);
    let d = Math.hypot(cu, cv); const dmax = K.a + K.b - 1e-3, dmin = Math.abs(K.a - K.b) + 1e-3; const dd = Math.max(dmin, Math.min(dmax, d));
    const g = Math.atan2(cv, cu), beta = Math.acos(Math.max(-1, Math.min(1, (K.a * K.a + dd * dd - K.b * K.b) / (2 * K.a * dd))));
    const A1 = g + beta, ku = K.a * Math.cos(A1), kv = K.a * Math.sin(A1), A2 = Math.atan2(cv * dd / d - kv, cu * dd / d - ku);
    // angles in the (u, v) plane -> rotations: +Z by phi turns -X by -phi in (u, v)
    lg.hip.quaternion.setFromAxisAngle(_spY, yaw).multiply(_spQ.setFromAxisAngle(_spZ, -(A1 - K.A1)));
    lg.knee.quaternion.copy(lg.q0[0]).multiply(_spQ.setFromAxisAngle(_spZ, -((A2 - A1) - (K.A2 - K.A1))));
    lg.claw.quaternion.copy(lg.q0[1]).multiply(_spQ2.setFromAxisAngle(_spZ, -((A3 - A2) - (K.A3 - K.A2)))); } }
// DEATH: the legs fly off as debris (each part its own piece, flung out from the body), the body bursts
function spiderDie(G, push) { const S = G.spider; G.m.updateMatrixWorld(true); const c = G.pos.clone().setY(G.pos.y + .5 * SPIDER.scale);
  const fling = (m, k) => { if (!m || !m.visible) return; const o = new THREE.Mesh(m.geometry, m.material); m.getWorldPosition(o.position); m.getWorldQuaternion(o.quaternion); m.getWorldScale(o.scale); o.castShadow = true; scene.add(o);
    const dd = o.position.clone().sub(c); dd.y = Math.max(dd.y, 0) + .5; dd.normalize(); robotBits.push({ o, v: dd.multiplyScalar(rand(5, 9) * k).add(new THREE.Vector3(push.x * 3, rand(4, 8), push.z * 3)), w: new THREE.Vector3(rand(-9, 9), rand(-7, 7), rand(-9, 9)), t: 0, die: rand(2.5, 4), mode: 'sink' }); };
  for (let i = 0; i < S.n; i++) { const lg = S.legs[i]; fling(lg.hip, 1); fling(lg.knee, 1.1); fling(lg.claw, 1.2); }
  fling(S.body, .35);
  explode(c, 2.2, 1, .3, false, 'boom', 'robot'); for (let q = 0; q < 14; q++) spark(c, new THREE.Vector3(rand(-4, 4), rand(1, 6), rand(-4, 4)), rand(.3, .5), rand(.3, .5), 8 + (q % 4), [2.4, .6, 1.8], { drag: 2.5 });
  scene.remove(G.m); }
// the perf switch: SPIDER LEGS 6 / 4
function spiderLegsSet(n) { SPIDER.legs = n; try { localStorage.setItem('jax.spiderlegs', n); } catch (e) {} for (const G of golems) if (G.spider && G.alive) spiderLayout(G, n); if (spiderLegsSet.lbl) spiderLegsSet.lbl(); }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (row) { const b = document.createElement('button'); spiderLegsSet.lbl = () => b.textContent = 'SPIDER LEGS ' + SPIDER.legs; spiderLegsSet.lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); spiderLegsSet(SPIDER.legs === 6 ? 4 : 6); sfxSet('ui', .5, 1.1, 1.2); }); row.appendChild(b); }
  if (window.JAX) window.JAX.spider = { SPIDER, spawn: (x, z) => { const G = addGolem(x, z, 0); if (G) { spiderSkin(G); G.hiveHome = null; } return G; }, legs: spiderLegsSet, kill: (G, k = 99) => hurtGolem(G, k, new THREE.Vector3(1, 0, .3)) }; });
