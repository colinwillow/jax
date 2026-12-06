// ---------------------------------------------------------------- THE JET (his: "Did you ever build a jet? I'm excited to fly the jet in the city."). FIRST SLICE.
// His model: models/vehicles/jet.glb (docs/JET_MODEL_SPEC.md: Y up, nose +Z, +X = the jet's LEFT; Body + Body_far, Canopy, RudderL / R, ThrusterL / R,
// empties Seat / Eye / GunL / GunR / ExhaustL / R / WingTipL / R / NavL / NavR / Beacon; materials jet / glow / glass; ~12k tris).
// It waits parked on a clear street spot near her in the CITY (?sb=jet: right in front of her, + a SANDBOXES row). Built on the bike's pieces: the same
// HOLD gesture + prompt ring (05m bkP: the right thumb held still, G, or pad X) boards / ejects; the ride eats the sticks (jetPre in update, like bikePre)
// and poses her + drives the chase cam after it (jetPost, like bikePost).
//   FLIGHT (arcade, phone first): boarding = a short VTOL lift on the thrusters, then forward flight. LEFT STICK: x = BANK (stick left = LEFT wing down --
//   checked every frame: up . left > 0, JETV.dot), the bank turns it (a coordinated turn: yaw rate ~ g tan(bank) / v), y = pitch (pull back = climb;
//   INVERT PITCH on the perf panel); let go and it levels out. Throttle is automatic (cruise), JUMP = BOOST. RIGHT THUMB (held off-centre / F / mouse) = the
//   wing GUNS (09 fireBullet, the MG's numbers, from GunL / GunR in turn) + a rocket every second (05 fireRocket, carried at the jet's speed).
//   EJECT = the same hold: she is thrown up out of it with a full jetpack; the empty jet glides down and crashes. Hitting a block / the street hard = CRASH:
//   a blast (03 explode) + its pieces, she is thrown clear. The jet comes back to its spot after JV.respawn s.
// NOT YET (later slices): online sync of the jet, the jet taking damage, landing, the cockpit cam. Perf BIKE section: JET (every number). Debug: JAX.jet.
const JETV = { on: true, sb: /[?&]sb=jet\b/.test(location.search), err: 0, root: null, parts: {}, pts: {}, ride: false, state: 'park', hold: 0, armT: 0, keyLock: false, near: false,
  pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, bank: 0, speed: 0, boostT: 0, liftT: 0, gunT: 0, rkT: 0, gunSide: 1, deadT: 0, home: null, hol0: false,
  cp: new THREE.Vector3(), camSnap: true, dot: 0, dbgMove: null, dbgFire: false, crashes: 0, shots: 0, ejects: 0, fwd: new THREE.Vector3(), left: new THREE.Vector3(), up: new THREE.Vector3() };
const JV = { scale: 1.25, cruise: 40, boost: 64, minV: 16, accel: 1.4, bankMax: 1.1, bankRate: 3, pitchRate: 1.3, pitchMax: 1.1, level: .6, turnK: 1.6, invert: 0,
  lift: 1.2, liftH: 7, camD: 13, camH: 3.4, camK: 6, fov: 72, gunCd: .075, rkCd: 1, respawn: 6, holdT: .4, skim: 1.4, crashV: 9,
  turnLim: 1, turnMax: .7, turnIn: 2.2, bankIn: 1.8 };   /* (his 1147 note: turning was insane) turnMax = yaw-rate cap (rad/s), turnIn = how fast the yaw rate catches up (inertia), bankIn = roll-in rate */
try { const s = JSON.parse(localStorage.getItem('jax.jetv') || 'null'); if (s) for (const k in JV) if (typeof s[k] === 'number') JV[k] = s[k]; } catch (e) {}
function jvSave() { try { localStorage.setItem('jax.jetv', JSON.stringify(JV)); } catch (e) {} }
const _jvA = new THREE.Vector3(), _jvB = new THREE.Vector3(), _jvC = new THREE.Vector3(), _jvQ = new THREE.Quaternion();
// ---- the model
function jvLoad() { if (JETV.loading || JETV.root) return; JETV.loading = true;
  gltfLoader.load('models/vehicles/jet.glb?v=' + BUILD, g => { const J = JETV, R = new THREE.Group(), m = g.scene; m.scale.setScalar(JV.scale); R.add(m); R.name = 'jet';
    m.traverse(o => { if (o.name) J.parts[o.name] = o; if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.userData.shKeep = 1; o.frustumCulled = true;
      for (const mt of [].concat(o.material)) { const n = (mt.name || '').toLowerCase(); if (n.includes('glow')) { mt.toneMapped = false; if (mt.emissive) { mt.emissive.copy(mt.color || new THREE.Color(0x40ffff)); mt.emissiveIntensity = 2.2; } }
        if (n.includes('glass')) { mt.transparent = true; mt.opacity = .45; mt.depthWrite = false; } } });
    if (J.parts.Body_far) J.parts.Body_far.visible = false;
    for (const k of ['Seat', 'Eye', 'GunL', 'GunR', 'ExhaustL', 'ExhaustR', 'WingTipL', 'WingTipR']) if (J.parts[k]) J.pts[k] = J.parts[k];
    scene.add(R); J.root = R; J.loading = false; jvPark(true); }, undefined, e => { JETV.loading = false; JETV.err = 1; console.warn('jet model', e); }); }
// a clear spot on the street: no block in a 5 m disc from the ground to 5 m up, the floor at street level
function jvSpot(c, r0, r1) { for (let r = r0; r <= r1; r += 3) for (let a = 0; a < 6.283; a += .4) { const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, y = floorBelow(x, z, 30); if (y > 1) continue; let ok = true;
    for (let dx = -6.5; dx <= 6.5 && ok; dx += 1.3) for (let dz = -7; dz <= 7 && ok; dz += 1.4) for (const h of [.6, 1.4, 2.4, 4, 7]) if (solidAt(_jvA.set(x + dx, y + h, z + dz))) { ok = false; break; }
    if (ok) return new THREE.Vector3(x, y, z); } return null; }
function jvPark(first) { const J = JETV; if (!J.root) return; if (first || !J.home) { const P = player, s = jvSpot(P.pos, J.sb ? 9 : 14, 70); J.home = s || P.pos.clone().add(_jvA.set(0, 0, 10)); J.homeYaw = P.yaw || 0; }
  J.pos.copy(J.home); J.pos.y += 1.6 * JV.scale; J.yaw = J.homeYaw; J.pitch = 0; J.bank = 0; J.speed = 0; J.vel.set(0, 0, 0); J.state = 'park'; J.root.visible = true; jvOrient(); }
function jvOrient() { const J = JETV, o = J.root; o.position.copy(J.pos); o.rotation.order = 'YXZ'; o.rotation.set(-J.pitch, J.yaw, -J.bank); o.updateMatrixWorld(true);
  J.fwd.set(0, 0, 1).applyQuaternion(o.quaternion); J.left.set(1, 0, 0).applyQuaternion(o.quaternion); J.up.set(0, 1, 0).applyQuaternion(o.quaternion);
  J.dot = J.up.x * Math.cos(J.yaw) - J.up.z * Math.sin(J.yaw); }   /* up . (the heading's LEFT): > 0 = the left wing is down */
function jvPt(name, out) { const p = JETV.pts[name]; return p ? p.getWorldPosition(out) : out.copy(JETV.pos); }
// ---- board / eject (the bike's hold + prompt)
function jvHold(P, dt) { const J = JETV, R = pads.R, keyH = !!(keys.KeyG || LOAD.padHold); if (J.keyLock && !keyH) J.keyLock = false;
  const thumb = R.id !== null && !R.pend && R.trav < .35 && R.t0 > J.armT, held = thumb || (keyH && !J.keyLock);
  J.near = !J.ride && J.state === 'park' && !P.kd && !GF.local && P.grounded && J.pos.distanceTo(P.pos) < 6.5;
  if ((J.near || J.ride) && held) { J.hold += dt; if (J.hold >= JV.holdT) { J.hold = 0; J.armT = R.id !== null ? R.t0 : performance.now(); J.keyLock = keyH; if (J.ride) { J.ejWhy = 'hold ' + (thumb ? 'thumb' : 'key'); jvEject(P, false); } else jvBoard(P); } }
  else J.hold = Math.max(0, J.hold - dt * 4); }
/* the prompt ring (the bike's, 05m bkP): drawn after bikePost (jetPost), so the jet's FLY / EJECT shows while she is by the jet and not by / on the bike */
function jvPrompt() { const J = JETV, R = pads.R; if (typeof bkP === 'undefined') return; const bk = typeof BIKE !== 'undefined' && (BIKE.near || BIKE.ride); const show = !selecting && !bk && (J.near || (J.ride && J.hold > .03)); if (!show) { if (J.promptOn) { J.promptOn = false; bkP.style.display = 'none'; } return; }
  J.promptOn = true; if (bkP.style.display !== 'flex') bkP.style.display = 'flex'; bkP.style.left = (R.ox > 0 ? R.ox : innerWidth * .8) + 'px'; bkP.style.top = (R.oy > 0 ? R.oy : innerHeight * .72) + 'px';
  const u = clamp(J.hold / JV.holdT, 0, 1); bkPf.setAttribute('stroke-dashoffset', (402.1 * (1 - u)).toFixed(1)); const t = J.ride ? 'EJECT' : 'FLY'; if (bkPt.textContent !== t) bkPt.textContent = t; }
function jvBoard(P) { const J = JETV; if (J.ride || !J.root) return; J.ride = true; J.hol0 = HOL.on; HOL.on = true; J.state = 'lift'; J.liftT = 0; J.yr = 0; camEaseStart(camera, 'jet'); jvPt('Seat', _jvA); flipMountStart(P, _jvA);   /* (his note) she flip-jumps into the seat; the cam eases over */ J.camSnap = true; J.near = false; J.y0 = J.pos.y;
  try { sfxSet('clang', .35, .7, .8); sfxLaunch(); } catch (e) {} }
function jvEject(P, crash) { const J = JETV; if (!J.ride) return; J.ride = false; flipMountStop(); camEaseStart(camera, 'jet'); HOL.on = J.hol0; J.hold = 0; J.ejects += crash ? 0 : 1;
  jvPt('Seat', _jvA); P.pos.copy(_jvA).addScaledVector(J.up, 2.5); P.pos.y += 1.5; P.vel.copy(J.vel).multiplyScalar(crash ? .2 : .45); P.vel.y = Math.max(P.vel.y, crash ? 9 : 14); P.grounded = false; P.air = .01;
  try { JET.fuel = JET.max; } catch (e) {} camYaw = J.yaw; P.yaw = J.yaw; root.rotation.set(0, P.yaw, 0); root.quaternion.setFromEuler(root.rotation); if (model) { model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); }
  if (!crash) { J.state = 'glide'; try { sfxSet('whoosh', .5, .8, .9); } catch (e) {} } }
function jvCrash(why) { const J = JETV; if (J.state === 'dead') return; J.crashes++; const p = J.pos.clone(), rode = J.ride; J.whyLast = why;
  if (rode) jvEject(player, true); J.state = 'dead'; J.deadT = 0; J.deadAt = performance.now(); J.root.visible = false;
  { const nh = NET.noHurt; NET.noHurt = rode ? 1 : nh; try { explode(p, 4, 1.6, 1, false, 'boom'); } catch (e) {} NET.noHurt = nh; }   /* the pilot thrown clear is not also hurt by her own jet's blast */ try { netBoom(p, 4, 1.6, 'boom'); } catch (e) {}
  for (let i = 0; i < 26; i++) spawnDebris(p.x + rand(-2, 2), p.y + rand(-1, 1), p.z + rand(-2, 2), J.vel.x * .3 + rand(-9, 9), rand(4, 12), J.vel.z * .3 + rand(-9, 9), i % 3 ? 0x2a2e3a : 0x36f4ff, rand(.15, .5), rand(2, 3.5), 10);
  shake = Math.max(shake, .5); J.why = why; }
// ---- flight
/* the yaw rate the bank asks for, capped (JET TURN) and eased in (JET TURN INERTIA): the turn builds and lets go instead of snapping. JET TURN LIMIT off = the 1147 instant, uncapped turn */
function jvTurn(want, dt) { const J = JETV; if (!JV.turnLim) { J.yr = want; J.yaw += want * dt; return; }
  want = clamp(want, -JV.turnMax, JV.turnMax); J.yr = (J.yr || 0) + (want - (J.yr || 0)) * Math.min(1, JV.turnIn * dt); J.yaw += J.yr * dt; }
function jvFly(dt, mx, my, boost) { const J = JETV, pil = J.ride;
  if (J.state === 'lift') { if (!flipMountActive()) J.liftT += dt;   /* the jet waits on the pad till she lands in the seat */
    const u = clamp(J.liftT / JV.lift, 0, 1); J.pos.y = J.y0 + JV.liftH * (u * u * (3 - 2 * u)); J.speed = JV.minV * u; J.pitch = .08 * u;
    J.bank += (clamp(-mx, -1, 1) * JV.bankMax * .4 - J.bank) * Math.min(1, (JV.turnLim ? JV.bankIn : JV.bankRate) * dt); jvTurn(1.2 * Math.tan(J.bank), dt);
    if (J.parts.ThrusterL) J.parts.ThrusterL.rotation.x = J.parts.ThrusterR.rotation.x = -1.2 * (1 - u); if (u >= 1) J.state = 'fly'; }
  else { if (pil) { const pin = (JV.invert ? 1 : -1) * my; J.bank += (clamp(-mx, -1, 1) * JV.bankMax - J.bank) * Math.min(1, (JV.turnLim ? JV.bankIn : JV.bankRate) * dt);   /* stick left (mx < 0) -> bank > 0 = LEFT wing down */
      J.pitch += pin * JV.pitchRate * dt; if (Math.abs(my) < .12) J.pitch -= J.pitch * Math.min(1, JV.level * dt); J.pitch = clamp(J.pitch, -JV.pitchMax, JV.pitchMax);
      if (boost && J.boostT <= 0) { J.boostT = 1.6; try { sfxLaunch(); } catch (e) {} } }
    else { J.bank -= J.bank * Math.min(1, dt); J.pitch = Math.max(-.45, J.pitch - .25 * dt); }   /* nobody in it: it rolls level and noses down */
    J.boostT -= dt; const tgt = J.boostT > 0 ? JV.boost : JV.cruise; J.speed += (tgt - J.speed) * Math.min(1, JV.accel * dt) - 9.8 * Math.sin(J.pitch) * .5 * dt; J.speed = Math.max(JV.minV, J.speed);
    jvTurn(JV.turnK * 9.8 * Math.tan(J.bank) / Math.max(10, J.speed), dt); }   /* a coordinated turn: the bank turns it (left bank -> yaw grows = toward its left) */
  jvOrient(); J.vel.copy(J.fwd).multiplyScalar(J.speed); const n = Math.max(1, Math.ceil(J.speed * dt / 1.5));
  for (let s = 0; s < n; s++) { J.pos.addScaledVector(J.vel, dt / n); if (J.state === 'lift') J.pos.y = Math.max(J.pos.y, J.y0);
    J.root.position.copy(J.pos); J.root.updateMatrixWorld(true);
    if (!(J.state === 'lift' && J.liftT < JV.lift * .6)) for (const p of [jvNose(_jvA), jvPt('WingTipL', _jvB), jvPt('WingTipR', _jvC)]) if (solidAt(p) && p.y > .3) { jvCrash('block'); return; }   /* (the first part of the lift: it rises clear of whatever it was parked by) */
    const g = floorBelow(J.pos.x, J.pos.z, J.pos.y + 2), lo = g + JV.skim; if (J.state !== 'lift' && J.pos.y < lo) { if (J.vel.y < -JV.crashV || J.pitch < -.3) { jvCrash('ground'); return; } J.pos.y = lo; J.pitch = Math.max(J.pitch, .02); } }
  J.pos.y = Math.min(J.pos.y, 170); jvOrient();
  if (J.parts.RudderL) J.parts.RudderL.rotation.y = J.parts.RudderR.rotation.y = -J.bank * .35;
  if (Math.random() < .8) for (const k of ['ExhaustL', 'ExhaustR']) { jvPt(k, _jvA); puff(_jvA.clone(), J.fwd.clone().multiplyScalar(-4), .12, .25, J.boostT > 0 ? .9 : .5, 0xbff4ff, J.boostT > 0 ? 0xff3aa0 : 0x3a8cff, true, 1, 2); } }
function jvNose(o) { return o.copy(JETV.pos).addScaledVector(JETV.fwd, 3.9 * JV.scale); }
function jvGuns(dt, fire) { const J = JETV; J.gunT -= dt; J.rkT -= dt; if (!fire || J.state !== 'fly') return;
  if (J.gunT <= 0) { J.gunT = JV.gunCd; J.gunSide = -J.gunSide; const from = jvPt(J.gunSide > 0 ? 'GunL' : 'GunR', new THREE.Vector3()).addScaledVector(J.fwd, .6), aim = J.pos.clone().addScaledVector(J.fwd, 60), dir = aim.sub(from).normalize();
    try { fireBullet(from, dir, GUNS.mg); J.shots++; } catch (e) {} }
  if (J.rkT <= 0) { J.rkT = JV.rkCd; const from = jvPt(J.gunSide > 0 ? 'GunR' : 'GunL', new THREE.Vector3()).addScaledVector(J.fwd, 1); try { fireRocket(from, J.fwd.clone(), .6, true); const R = rockets[rockets.length - 1]; if (R) R.v.addScaledVector(J.fwd, J.speed); } catch (e) {} } }
// ---- the hooks (10 update / the frame loop)
function jetPre(P, dt) { const J = JETV; if (selecting || !J.on) return; if (!J.root) { jvLoad(); return; }
  if (J.state === 'dead') { if (performance.now() - (J.deadAt || 0) > JV.respawn * 1000) jvPark(false); jvHold(P, dt); return; }
  if (J.ride && ((P.hp ?? 1) <= 0 || GF.local)) { J.ejWhy = (P.hp ?? 1) <= 0 ? 'hp' : 'gf'; jvEject(P, true); }   /* (P.readyT is the READY... GO! count, not a death: it never ejects) */
  let mx = 0, my = 0, boost = false, fire = false;
  if (J.ride) { const R = pads.R, m = R.id !== null ? Math.hypot(R.x, R.y) : 0; mx = input.move.x; my = input.move.y; boost = !!input.jump; fire = m > .35 || !!keys.KeyF || !!(mouse.active && mouse.down) || J.dbgFire;
    if (J.dbgMove) { mx = J.dbgMove[0]; my = J.dbgMove[1]; }
    input.move.set(0, 0); input.jump = input.roll = input.swing = input.slide = input.slam = input.aiming = input.firing = input.fist = input.downShot = input.tpsAim = false; input.turn = 0; input.rollQ = 0; input.swingQ = 0; P.jumpBuf = 0; }
  jvHold(P, dt);
  if (J.state === 'lift' || J.state === 'fly' || J.state === 'glide') { jvFly(dt, mx, my, boost); if (J.ride) jvGuns(dt, fire); }
  if (J.ride && J.state !== 'dead') { jvPt('Seat', _jvA); P.pos.copy(_jvA); P.pos.y -= .9; P.vel.set(0, 0, 0); P.yaw = J.yaw; P.grounded = true; P.air = 0; P.jumps = 0; P.rollT = 0; P.slideT = 0; camYaw = J.yaw; } }
function jetPost(cam, P, dt) { const J = JETV; if (!J.root || selecting || !J.on) return; if (J.state === 'dead' && performance.now() - (J.deadAt || 0) > JV.respawn * 1000) jvPark(false); jvPrompt();
  if (J.parts.Body_far && J.parts.Body) { const far = J.pos.distanceTo(cam.position) > 70; J.parts.Body.visible = !far; J.parts.Body_far.visible = far; }
  if (!J.ride) { camEaseApply(cam, dt, 'jet'); return; }
  jvPt('Seat', _jvA); if (!flipMountTick(P, dt, _jvA, J.root.quaternion)) { root.position.copy(_jvA); root.quaternion.copy(J.root.quaternion); if (model) { model.position.set(0, -.75, 0); model.rotation.set(0, 0, 0); } }
  if (DBG.camHook) return; const k = 1 - Math.exp(-JV.camK * dt), want = _jvB.copy(J.pos).addScaledVector(J.fwd, -JV.camD).add(_jvC.set(0, JV.camH, 0));
  if (J.camSnap) { J.cp.copy(want); J.camSnap = false; } else J.cp.lerp(want, k); cam.position.copy(J.cp);
  cam.up.set(0, 1, 0).lerp(J.up, .35).normalize(); cam.lookAt(_jvA.copy(J.pos).addScaledVector(J.fwd, 22)); cam.up.set(0, 1, 0);
  const f = JV.fov + (J.boostT > 0 ? 10 : 0); if (Math.abs(cam.fov - f) > .1) { cam.fov += (f - cam.fov) * Math.min(1, 4 * dt); cam.updateProjectionMatrix(); } camEaseApply(cam, dt, 'jet'); }
// ---- perf (BIKE section: vehicles)
setTimeout(() => { if (typeof perfRow !== 'function') return; const tog = (lbl, get, set) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ': ' + (get() ? 'ON' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(!get()); lb(); jvSave(); }); perfRow('BIKE', b); };
  tog('JET (parked near her in the city)', () => JETV.on, v => { JETV.on = v; if (!v && JETV.root) { if (JETV.ride) jvEject(player, false); JETV.root.visible = false; } else if (v && JETV.root) jvPark(true); });
  tog('JET INVERT PITCH (push = climb)', () => !!JV.invert, v => JV.invert = v ? 1 : 0);
  tog('JET TURN LIMIT (off = the old instant turn)', () => !!JV.turnLim, v => JV.turnLim = v ? 1 : 0);
  if (typeof perfStep === 'function') for (const [l, k, st, lo, hi] of [['JET CRUISE', 'cruise', 2, 20, 80], ['JET BOOST', 'boost', 2, 30, 110], ['JET TURN (max turn rate)', 'turnMax', .05, .15, 2], ['JET TURN INERTIA (higher = snappier)', 'turnIn', .2, .4, 8], ['JET ROLL-IN', 'bankIn', .1, .4, 4], ['JET BANK->TURN', 'turnK', .1, .4, 4], ['JET BANK MAX', 'bankMax', .05, .3, 1.5], ['JET PITCH RATE', 'pitchRate', .1, .3, 3], ['JET CAM DIST', 'camD', .5, 6, 24], ['JET CAM HEIGHT', 'camH', .2, 1, 8]])
    perfStep(l, () => JV[k], v => { JV[k] = v; jvSave(); }, st, lo, hi, v => (+v).toFixed(2), 'BIKE');
  const b = document.createElement('button'); b.textContent = 'JET: BACK TO ITS SPOT'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (JETV.ride) jvEject(player, false); jvPark(true); }); perfRow('BIKE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.jet = { JETV, JV, board: () => jvBoard(player), eject: () => jvEject(player, false), park: () => jvPark(true), move: (x, y) => { JETV.dbgMove = x == null ? null : [x, y]; }, fire: on => { JETV.dbgFire = !!on; } }; }, 0);
